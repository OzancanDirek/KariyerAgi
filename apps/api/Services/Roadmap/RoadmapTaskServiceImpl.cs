using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Repositories.CareerProfile;
using CareerPath.Api.Repositories.Roadmap;
using CareerPath.Api.Security;
using CareerPath.Api.Mappers;
using CareerPath.Api.Validation;
using CareerPath.Api.Infrastructure.Supabase;
using System.Text.Json;
using CareerPath.Api.Services.Quiz;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.Roadmap;

public class RoadmapTaskServiceImpl : IRoadmapTaskService
{
    private readonly RoadmapTaskRepository tasks;
    private readonly CustomRoadmapTaskRepository customTasks;
    private readonly CareerProfileRepository profiles;
    private readonly IRoadmapService roadmap;
    private readonly GeminiRoadmapPlanner planner;
    private readonly CurrentUserContextProvider currentUser;
    private readonly SupabaseRestClient client;
    private readonly QuizBankStore quizStore;
    private readonly GeminiTranslator translator;
    private readonly ReadyRoadmapPlans readyPlans;
    private readonly SkillGuideCatalog guides;

    public RoadmapTaskServiceImpl(RoadmapTaskRepository tasks, CustomRoadmapTaskRepository customTasks, CareerProfileRepository profiles, IRoadmapService roadmap, GeminiRoadmapPlanner planner, CurrentUserContextProvider currentUser, SupabaseRestClient client, QuizBankStore quizStore, GeminiTranslator translator, ReadyRoadmapPlans readyPlans, SkillGuideCatalog guides)
    {
        this.guides = guides;
        this.tasks = tasks;
        this.customTasks = customTasks;
        this.profiles = profiles;
        this.roadmap = roadmap;
        this.planner = planner;
        this.currentUser = currentUser;
        this.client = client;
        this.quizStore = quizStore;
        this.translator = translator;
        this.readyPlans = readyPlans;
    }

    public async Task<List<RoadmapTaskResponse>> GetTasksAsync(Guid roleId, string? language = null)
    {
        var identity = await currentUser.ResolveAsync();
        var map = await roadmap.GetRoadmapAsync(roleId);
        var rows = map.IsCustomRole
            ? await customTasks.ListAsync(identity.UserId, roleId, identity.AccessToken, currentUser.CancellationToken)
            : await tasks.ListAsync(identity.UserId, roleId, identity.AccessToken, currentUser.CancellationToken);
        var responses = RoadmapTaskMapper.ToResponses(rows, map.Skills);
        return await RoadmapTaskTranslation.LocalizeAsync(responses, AiLanguage.Normalize(language), translator, (task, detail) => map.IsCustomRole
            ? customTasks.SetDetailAsync(identity.UserId, roleId, task.Id, detail, identity.AccessToken, currentUser.CancellationToken)
            : tasks.SetDetailAsync(identity.UserId, roleId, task.Id, detail, identity.AccessToken, currentUser.CancellationToken), currentUser.CancellationToken);
    }

    public async Task<List<RoadmapTaskResponse>> CreatePlanAsync(Guid roleId, CreateRoadmapPlanRequest request)
    {
        if (request.Weeks is < 2 or > 8 || request.WeeklyHours is < 1 or > 20)
        {
            throw new ApiException(ErrorCodes.Validation);
        }

        var identity = await currentUser.ResolveAsync();
        var map = await roadmap.GetRoadmapAsync(roleId);
        var role = map.Roles.First(item => item.Id == roleId);
        var missing = map.Skills.Where(skill => !skill.Selected).ToList();
        if (missing.Count == 0)
        {
            throw new ApiException(ErrorCodes.Validation);
        }

        var profile = await profiles.GetByIdAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        var language = AiLanguage.Normalize(request.Language);
        var planned = RoadmapScheduler.SelectSkills(missing, request.Weeks, request.WeeklyHours);
        var known = map.Skills.Where(skill => skill.Selected).Select(skill => skill.Name).ToList();
        var generated = await planner.GenerateAsync(role.Name, role.Description, profile?.ExperienceLevel, known, planned, request.Weeks, request.WeeklyHours, language, currentUser.CancellationToken);
        ValidatePlan(generated, planned, request.Weeks, request.WeeklyHours);
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3)); // Türkiye saati: Pazartesi gecesi önceki haftaya düşmez
        var firstMonday = today.AddDays(-((int)today.DayOfWeek + 6) % 7);
        if (map.IsCustomRole)
        {
            await customTasks.ReplacePlanAsync(roleId, generated.Tasks, map.Skills.ToDictionary(skill => skill.Id, skill => skill.ApprovedName ?? skill.Name), firstMonday, language, identity.AccessToken, currentUser.CancellationToken);
        }
        else
        {
            await tasks.ReplacePlanAsync(roleId, generated.Tasks, firstMonday, language, identity.AccessToken, currentUser.CancellationToken);
        }

        var rows = map.IsCustomRole
            ? await customTasks.ListAsync(identity.UserId, roleId, identity.AccessToken, currentUser.CancellationToken)
            : await tasks.ListAsync(identity.UserId, roleId, identity.AccessToken, currentUser.CancellationToken);
        return RoadmapTaskMapper.ToResponses(rows, map.Skills);
    }

    public async Task<ReadyPlanOfferResponse> GetReadyPlanAsync(Guid roleId)
    {
        var map = await roadmap.GetRoadmapAsync(roleId);
        var picked = PickReadyPlan(map, roleId, "tr");
        return new ReadyPlanOfferResponse
        {
            Available = picked.Count > 0,
            TaskCount = picked.Count,
            Weeks = picked.Count == 0 ? 0 : picked.Max(task => task.Week),
            TotalHours = picked.Sum(task => task.EstimatedHours)
        };
    }

    public async Task<List<RoadmapTaskResponse>> CreateReadyPlanAsync(Guid roleId, string? requestedLanguage)
    {
        var identity = await currentUser.ResolveAsync();
        var map = await roadmap.GetRoadmapAsync(roleId);
        var language = AiLanguage.Normalize(requestedLanguage);
        var picked = PickReadyPlan(map, roleId, language);
        if (picked.Count == 0)
        {
            throw new ApiException(ErrorCodes.Validation);
        }
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(3)); // Türkiye saati: Pazartesi gecesi önceki haftaya düşmez
        var firstMonday = today.AddDays(-((int)today.DayOfWeek + 6) % 7);
        if (map.IsCustomRole)
        {
            await customTasks.ReplacePlanAsync(roleId, picked, map.Skills.ToDictionary(skill => skill.Id, skill => skill.ApprovedName ?? skill.Name), firstMonday, language, identity.AccessToken, currentUser.CancellationToken);
        }
        else
        {
            await tasks.ReplacePlanAsync(roleId, picked, firstMonday, language, identity.AccessToken, currentUser.CancellationToken);
        }
        return await GetTasksAsync(roleId, language);
    }

    private List<GeneratedRoadmapTask> PickReadyPlan(RoadmapResponse map, Guid roleId, string language)
    {
        var role = map.Roles.FirstOrDefault(item => item.Id == roleId);
        var missing = map.Skills.Where(skill => !skill.Selected).ToList();
        return ReadyRoadmapPlans.Complete(role is null ? null : readyPlans.Find(role.Name), missing, guides, language);
    }

    public async Task SetCompletedAsync(Guid roleId, Guid taskId, bool completed)
    {
        var identity = await currentUser.ResolveAsync();
        var map = await roadmap.GetRoadmapAsync(roleId);
        if (completed)
        {
            var rows = map.IsCustomRole
                ? await customTasks.ListAsync(identity.UserId, roleId, identity.AccessToken, currentUser.CancellationToken)
                : await tasks.ListAsync(identity.UserId, roleId, identity.AccessToken, currentUser.CancellationToken);
            var target = rows.FirstOrDefault(item => item.Id == taskId);
            if (target is null) throw new ApiException(ErrorCodes.Validation);
            if (target.Week > 1)
            {
                var previous = rows.Where(item => item.Week == target.Week - 1).ToList();
                if (previous.Any(item => !item.Completed)) throw new ApiException(ErrorCodes.RoadmapPreviousWeekIncomplete);
                if (previous.Count > 0 && previous.Any(item => map.Skills.Any(skill => skill.Id == item.SkillId && HasQuizBank(skill.Name))))
                {
                    using var result = await client.SendAsync(HttpMethod.Get,
                        $"dogrulanmis_quiz_sonuclari?meslek_id=eq.{roleId:D}&hafta=eq.{target.Week - 1}&sinav_turu=eq.weekly&gecti_mi=eq.true&select=id&limit=1",
                        null, identity.AccessToken, currentUser.CancellationToken);
                    if (result.RootElement.GetArrayLength() == 0) throw new ApiException(ErrorCodes.RoadmapWeeklyQuizRequired);
                }
            }
        }
        var updated = map.IsCustomRole
            ? await customTasks.SetCompletedAsync(identity.UserId, roleId, taskId, completed, identity.AccessToken, currentUser.CancellationToken)
            : await tasks.SetCompletedAsync(identity.UserId, roleId, taskId, completed, identity.AccessToken, currentUser.CancellationToken);
        if (!updated)
        {
            throw new ApiException(ErrorCodes.Validation);
        }
    }

    private bool HasQuizBank(string name) =>
        quizStore.List().Any(bank => bank.Published && string.Equals(bank.SkillName, name, StringComparison.OrdinalIgnoreCase));

    public async Task DeleteTaskAsync(Guid roleId, Guid taskId)
    {
        var identity = await currentUser.ResolveAsync();
        var map = await roadmap.GetRoadmapAsync(roleId);
        var deleted = map.IsCustomRole
            ? await customTasks.DeleteAsync(identity.UserId, roleId, taskId, identity.AccessToken, currentUser.CancellationToken)
            : await tasks.DeleteAsync(identity.UserId, roleId, taskId, identity.AccessToken, currentUser.CancellationToken);
        if (!deleted)
        {
            throw new ApiException(ErrorCodes.Validation);
        }
    }

    public static void ValidatePlan(GeneratedRoadmapPlan plan, IReadOnlyList<RoadmapSkillResponse> missing, int weeks, int weeklyHours)
    {
        var ids = missing.Select(skill => skill.Id).ToHashSet();
        if (plan.Tasks is null || plan.Tasks.Count < missing.Count || plan.Tasks.Count > Math.Min(32, weeks * 2) ||
            plan.Tasks.Any(task => !ids.Contains(task.SkillId) || task.Week < 1 || task.Week > weeks ||
                (task.Title?.Trim().Length ?? 0) is < 10 or > 100 || (task.Description?.Trim().Length ?? 0) is < 30 or > 400 ||
                task.Steps is null || task.Steps.Count > 5 || task.Steps.Any(step => string.IsNullOrWhiteSpace(step) || step.Length > 200) ||
                task.Why?.Length > 400 || task.ExpectedOutput?.Length > 400 || task.Resources is null || task.Resources.Count > 5 ||
                task.Resources.Any(resource => resource.Title.Length > 100 || resource.Url.Length > 500 || resource.Type.Length > 30) ||
                task.QuizSkillId is not null && task.QuizSkillId != task.SkillId ||
                task.EstimatedHours < 1 || task.EstimatedHours > weeklyHours ||
                task.Type is not ("arastirma" or "pratik" or "proje") || task.Priority is not ("yuksek" or "orta" or "dusuk")) ||
            plan.Tasks.GroupBy(task => task.Week).Any(group => group.Count() > 2 || group.Sum(task => task.EstimatedHours) > weeklyHours) ||
            ids.Any(id => plan.Tasks.All(task => task.SkillId != id)))
        {
            throw new ApiException(ErrorCodes.RoadmapPlanInvalid);
        }

        foreach (var task in plan.Tasks)
        {
            task.Title = task.Title.Trim();
            task.Description = task.Description.Trim();
            task.Resources = task.Resources.Where(resource => Uri.TryCreate(resource.Url, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps).ToList();
        }
    }

}
