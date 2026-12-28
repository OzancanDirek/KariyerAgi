using System.Text.Json;
using System.Text.Json.Nodes;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.Roadmap;

/// <summary>
/// Hand-written, bilingual starter plans for popular roles (Content/readyplans/*.json).
/// They are not personalized: tasks are picked by the skills the user is still missing and packed into weeks.
/// Because both languages are stored, no AI call or translation is needed.
/// </summary>
public sealed class ReadyRoadmapPlans
{
    public const int MaxWeeklyHours = 6;
    public const int MaxTasksPerWeek = 2;
    public const int MaxWeeks = 8;
    private readonly Dictionary<string, ReadyPlanDefinition> plans;

    public ReadyRoadmapPlans(IWebHostEnvironment environment) : this(Path.Combine(environment.ContentRootPath, "Content", "readyplans"), true)
    {
    }

    private ReadyRoadmapPlans(string directory, bool _)
    {
        plans = new(StringComparer.OrdinalIgnoreCase);
        if (!Directory.Exists(directory)) return;
        foreach (var file in Directory.EnumerateFiles(directory, "*.json"))
        {
            var plan = JsonSerializer.Deserialize<ReadyPlanDefinition>(File.ReadAllText(file), new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            if (plan is not null && !string.IsNullOrWhiteSpace(plan.Role)) plans[plan.Role.Trim()] = plan;
        }
    }

    public static ReadyRoadmapPlans FromDirectory(string directory) => new(directory, true);

    public IEnumerable<ReadyPlanDefinition> All => plans.Values;

    public ReadyPlanDefinition? Find(string roleName) => plans.GetValueOrDefault(roleName.Trim());

    /// <summary>Picks the plan tasks that cover the user's missing skills and packs them into weeks.</summary>
    public static List<GeneratedRoadmapTask> Build(ReadyPlanDefinition plan, IReadOnlyList<RoadmapSkillResponse> missing, string language)
    {
        var other = language == "en" ? "tr" : "en";
        var result = new List<GeneratedRoadmapTask>();
        var week = 1;
        var weekTasks = 0;
        var weekHours = 0;
        foreach (var item in plan.Tasks)
        {
            var skill = missing.FirstOrDefault(candidate => string.Equals(candidate.Name, item.Skill, StringComparison.OrdinalIgnoreCase));
            if (skill is null) continue;
            if (weekTasks >= MaxTasksPerWeek || weekHours + item.Hours > MaxWeeklyHours && weekTasks > 0)
            {
                week++;
                weekTasks = 0;
                weekHours = 0;
            }
            var text = language == "en" ? item.En : item.Tr;
            var translated = other == "en" ? item.En : item.Tr;
            result.Add(new GeneratedRoadmapTask
            {
                SkillId = skill.Id,
                Week = week,
                Title = text.Title,
                Description = text.Description,
                Type = item.Type,
                Priority = item.Priority,
                EstimatedHours = item.Hours,
                Steps = text.Steps.ToList(),
                Why = text.Why,
                ExpectedOutput = text.ExpectedOutput,
                Source = "ready",
                Translations = new JsonObject
                {
                    [other] = new JsonObject
                    {
                        ["title"] = translated.Title,
                        ["description"] = translated.Description,
                        ["why"] = translated.Why,
                        ["steps"] = new JsonArray(translated.Steps.Select(step => (JsonNode?)step).ToArray()),
                        ["expectedOutput"] = translated.ExpectedOutput
                    }
                }
            });
            weekTasks++;
            weekHours += item.Hours;
        }
        return result;
    }

    /// <summary>
    /// Bütün mesleklere hazır plan: elle yazılmış görevler önce gelir, görevi olmayan eksik beceriler öğrenme rehberinden tamamlanır.
    /// Yapay zekâ çağrısı gerekmez; temel beceriler ilk haftalara yerleşir.
    /// </summary>
    public static List<GeneratedRoadmapTask> Complete(ReadyPlanDefinition? plan, IReadOnlyList<RoadmapSkillResponse> missing, SkillGuideCatalog guides, string language)
    {
        var tasks = (plan?.Tasks ?? []).Where(task => missing.Any(skill => string.Equals(skill.Name, task.Skill, StringComparison.OrdinalIgnoreCase))).ToList();
        var covered = tasks.Select(task => task.Skill).ToHashSet(StringComparer.OrdinalIgnoreCase);
        tasks.AddRange(missing.Where(skill => !covered.Contains(skill.Name)).OrderByDescending(skill => skill.Required).Select(skill => FromGuide(skill, guides.For(skill.Name))));
        return Build(new ReadyPlanDefinition { Role = plan?.Role ?? string.Empty, Tasks = tasks.Take(MaxWeeks * MaxTasksPerWeek).ToList() }, missing, language)
            .Where(task => task.Week <= MaxWeeks).ToList();
    }

    private static ReadyPlanTask FromGuide(RoadmapSkillResponse skill, SkillGuide guide)
    {
        ReadyPlanText Text(string language, string title, string study, string source, string practise, string test, string why, string output) => new()
        {
            Title = title,
            Description = guide.Exercise.In(language),
            Steps = [$"{study}: {string.Join(", ", guide.Topics.Select(topic => topic.In(language)))}", source, $"{practise}: {guide.Exercise.In(language)}", test],
            Why = why,
            ExpectedOutput = output
        };

        return new ReadyPlanTask
        {
            Skill = skill.Name,
            Type = "pratik",
            Priority = skill.Required ? "yuksek" : "orta",
            Hours = 3,
            Tr = Text("tr", $"{skill.Name}: temelini öğren ve uygula", "Şu konuları çalış", "Beceri sayfasından bir kaynak seç ve bitir", "Uygula",
                "Beceri sayfasında kendini test et", skill.Required ? "Bu meslek için temel becerilerden biri." : "Bu beceri seni diğer adaylardan öne çıkarır.",
                "Tamamladığın küçük çalışma ve öğrendiklerinin kısa özeti."),
            En = Text("en", $"{skill.NameEn ?? skill.Name}: learn the basics and practise", "Study these topics", "Choose one resource on the skill page and finish it", "Practise",
                "Test yourself on the skill page", skill.Required ? "One of the essential skills for this job." : "This skill helps you stand out from other candidates.",
                "Your finished exercise and a short summary of what you learned.")
        };
    }
}

public sealed class ReadyPlanDefinition
{
    public string Role { get; set; } = string.Empty;
    public List<ReadyPlanTask> Tasks { get; set; } = [];
}

public sealed class ReadyPlanTask
{
    public string Skill { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public int Hours { get; set; }
    public ReadyPlanText Tr { get; set; } = new();
    public ReadyPlanText En { get; set; } = new();
}

public sealed class ReadyPlanText
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<string> Steps { get; set; } = [];
    public string Why { get; set; } = string.Empty;
    public string ExpectedOutput { get; set; } = string.Empty;
}

public class ReadyPlanOfferResponse
{
    public bool Available { get; set; }
    public int TaskCount { get; set; }
    public int Weeks { get; set; }
    public int TotalHours { get; set; }
}
