namespace CareerPath.Api.Infrastructure.Gemini;

public class GeneratedRoadmapPlan
{
    public List<GeneratedRoadmapTask> Tasks { get; set; } = new();
}

public class GeneratedRoadmapTask
{
    public Guid SkillId { get; set; }
    public int Week { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public int EstimatedHours { get; set; }
    public string Priority { get; set; } = string.Empty;
    public List<string> Steps { get; set; } = new();
    public string? Why { get; set; }
    public string? ExpectedOutput { get; set; }
    public List<GeneratedRoadmapResource> Resources { get; set; } = new();
    public Guid? QuizSkillId { get; set; }
    public string? Source { get; set; }
    public System.Text.Json.Nodes.JsonObject? Translations { get; set; }
}

public class GeneratedRoadmapResource
{
    public string Title { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
}
