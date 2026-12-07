using System.Text.Json;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Repositories.Roadmap;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Security;
using CareerPath.Api.Services.Quiz;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/quiz/attempts")]
public sealed class QuizAttemptsController(
    QuizBankStore quizStore,
    CurrentUserContextProvider currentUser,
    SupabaseRestClient client,
    SkillRepository skills,
    IRoadmapService roadmaps,
    RoadmapTaskRepository tasks,
    CustomRoadmapTaskRepository customTasks) : ControllerBase
{
    public sealed record Answer(string QuestionId, int Option);
    public sealed record AttemptRequest(Guid? SkillId, string? BankId, string? Type, string? SectionId,
        Guid? RoleId, int? Week, List<Answer>? Answers);

    [HttpGet("me")]
    public async Task<IActionResult> Mine()
    {
        var identity = await currentUser.ResolveAsync();
        using var result = await client.SendAsync(HttpMethod.Get,
            "dogrulanmis_quiz_sonuclari?select=id,beceri_id,banka_kodu,sinav_turu,bolum_kodu,meslek_id,hafta,dogru_sayisi,soru_sayisi,gecti_mi,olusturma_tarihi&order=olusturma_tarihi.desc&limit=200",
            null, identity.AccessToken, HttpContext.RequestAborted);
        using var legacy = await client.SendAsync(HttpMethod.Get,
            "mobil_quiz_sonuclari?select=id,sinav_kodu,sinav_turu,dogru_sayisi,soru_sayisi,cozulme_tarihi&order=cozulme_tarihi.desc&limit=200",
            null, identity.AccessToken, HttpContext.RequestAborted);
        var current = result.RootElement.EnumerateArray().Select(item => new
        {
            id = item.GetProperty("id").GetGuid(),
            beceri_id = item.GetProperty("beceri_id").ValueKind == JsonValueKind.Null ? (Guid?)null : item.GetProperty("beceri_id").GetGuid(),
            banka_kodu = item.GetProperty("banka_kodu").GetString(),
            sinav_turu = item.GetProperty("sinav_turu").GetString(),
            bolum_kodu = item.GetProperty("bolum_kodu").GetString(),
            dogru_sayisi = item.GetProperty("dogru_sayisi").GetInt32(),
            soru_sayisi = item.GetProperty("soru_sayisi").GetInt32(),
            gecti_mi = item.GetProperty("gecti_mi").GetBoolean(),
            olusturma_tarihi = item.GetProperty("olusturma_tarihi").GetDateTimeOffset(),
            dogrulandi_mi = true,
        });
        var older = legacy.RootElement.EnumerateArray().Select(item => new
        {
            id = item.GetProperty("id").GetGuid(),
            beceri_id = (Guid?)null,
            banka_kodu = item.GetProperty("sinav_kodu").GetString(),
            sinav_turu = (string?)("legacy_" + item.GetProperty("sinav_turu").GetString()),
            bolum_kodu = (string?)null,
            dogru_sayisi = item.GetProperty("dogru_sayisi").GetInt32(),
            soru_sayisi = item.GetProperty("soru_sayisi").GetInt32(),
            gecti_mi = false,
            olusturma_tarihi = item.GetProperty("cozulme_tarihi").GetDateTimeOffset(),
            dogrulandi_mi = false,
        });
        return Ok(current.Concat(older).OrderByDescending(item => item.olusturma_tarihi).ToArray());
    }

    [HttpPost]
    public async Task<IActionResult> Submit(AttemptRequest request)
    {
        if (request.Type is not ("tutorial" or "skill_gate" or "weekly") ||
            request.Answers is null || request.Answers.Count != (request.Type == "skill_gate" ? 8 : 5) ||
            request.Answers.Select(a => a.QuestionId).Distinct(StringComparer.Ordinal).Count() != request.Answers.Count ||
            request.Answers.Any(a => a.Option is < 0 or > 3) ||
            request.Type == "weekly" && (request.RoleId is null || request.Week is < 1 or > 52))
            throw new ApiException(ErrorCodes.Validation);

        var identity = await currentUser.ResolveAsync();
        var catalog = await skills.GetCatalogAsync(identity.AccessToken, HttpContext.RequestAborted);
        var selected = request.SkillId is null ? null : catalog.FirstOrDefault(s => s.Id == request.SkillId);
        if (request.SkillId is not null && selected is null) throw new ApiException(ErrorCodes.SkillNotFound);

        var ids = quizStore.Ids().Where(id => quizStore.Read(id)?["published"]?.GetValue<bool>() != false).ToArray();
        var bankId = selected is null ? request.BankId : ids.FirstOrDefault(id =>
        {
            using var item = quizStore.ReadDocument(id)!;
            return string.Equals(item.RootElement.GetProperty("skillName").GetString(), selected.Name, StringComparison.OrdinalIgnoreCase);
        });
        if (bankId is null || !ids.Contains(bankId, StringComparer.Ordinal) ||
            request.Type == "skill_gate" && selected is null)
            throw new ApiException(ErrorCodes.Validation);

        if (request.Type == "weekly")
        {
            var map = await roadmaps.GetRoadmapAsync(request.RoleId!.Value);
            if (map.Roles.All(role => role.Id != request.RoleId.Value))
                throw new ApiException(ErrorCodes.Validation);
            var weekTasks = map.IsCustomRole
                ? await customTasks.ListAsync(identity.UserId, request.RoleId.Value, identity.AccessToken, HttpContext.RequestAborted)
                : await tasks.ListAsync(identity.UserId, request.RoleId.Value, identity.AccessToken, HttpContext.RequestAborted);
            var currentWeek = weekTasks.Where(task => task.Week == request.Week).ToList();
            if (currentWeek.Count == 0 || currentWeek.Any(task => !task.Completed) ||
                !currentWeek.Any(task => map.Skills.Any(skill => skill.Id == task.SkillId &&
                    string.Equals(BankForSkill(skill.Name), bankId, StringComparison.Ordinal))))
                throw new ApiException(ErrorCodes.Validation);
        }

        using var bank = quizStore.ReadDocument(bankId)!;
        var sections = bank.RootElement.GetProperty("sections").EnumerateArray().ToArray();
        if (request.Type == "tutorial" && !sections.Any(s => s.GetProperty("id").GetString() == request.SectionId))
            throw new ApiException(ErrorCodes.Validation);

        var questions = sections
            .Where(s => request.Type != "tutorial" || s.GetProperty("id").GetString() == request.SectionId)
            .SelectMany(s => s.GetProperty("questions").EnumerateArray())
            .ToDictionary(q => q.GetProperty("id").GetString()!, StringComparer.Ordinal);
        if (request.Answers.Any(a => !questions.ContainsKey(a.QuestionId)))
            throw new ApiException(ErrorCodes.Validation);

        var correct = request.Answers.Count(a => questions[a.QuestionId].GetProperty("answer").GetInt32() == a.Option);
        var passed = correct >= (int)Math.Ceiling(request.Answers.Count * 0.7);
        using var saved = await client.SendServerRequestAsync(HttpMethod.Post,
            "dogrulanmis_quiz_sonuclari?select=id,olusturma_tarihi",
            new { kullanici_id = identity.UserId, beceri_id = selected?.Id, banka_kodu = bankId, sinav_turu = request.Type,
                bolum_kodu = request.SectionId, meslek_id = request.RoleId, hafta = request.Week,
                dogru_sayisi = correct, soru_sayisi = request.Answers.Count, gecti_mi = passed }, HttpContext.RequestAborted);
        return Ok(new { id = saved.RootElement[0].GetProperty("id").GetGuid(), correct,
            total = request.Answers.Count, passed });
    }

    private string? BankForSkill(string name)
    {
        foreach (var id in quizStore.Ids())
        {
            if (quizStore.Read(id)?["published"]?.GetValue<bool>() == false) continue;
            using var bank = quizStore.ReadDocument(id)!;
            if (string.Equals(bank.RootElement.GetProperty("skillName").GetString(), name, StringComparison.OrdinalIgnoreCase)) return id;
        }
        return null;
    }
}
