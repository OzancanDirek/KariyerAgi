using System.Text.Json;
using System.Text.Json.Nodes;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Infrastructure.Gemini;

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
