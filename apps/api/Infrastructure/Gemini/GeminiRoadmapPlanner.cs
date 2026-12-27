using CareerPath.Api.Infrastructure.Gemini.Prompts;
using System.Net.Http.Json;
using System.Text.Json;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Validation;

namespace CareerPath.Api.Infrastructure.Gemini;

public class GeminiRoadmapPlanner
{
    private readonly HttpClient client;
    private readonly IConfiguration configuration;
    private readonly ILogger<GeminiRoadmapPlanner> logger;

    // İki deneme birlikte 90 saniyenin altında kalır; web sunucusu ve mobil istemci bağlantıyı daha önce kesmez.
    private const int Attempts = 2;
    private static readonly TimeSpan AttemptTimeout = TimeSpan.FromSeconds(40);

    public GeminiRoadmapPlanner(HttpClient client, IConfiguration configuration, ILogger<GeminiRoadmapPlanner> logger)
    {
        this.client = client;
        this.configuration = configuration;
        this.logger = logger;
    }

    /// <summary>Seçilen her beceri için görev içeren, haftalara dağıtılmış plan döner.</summary>
    public async Task<GeneratedRoadmapPlan> GenerateAsync(string roleName, string? roleDescription, string? experienceLevel, IReadOnlyList<string> knownSkills, IReadOnlyList<RoadmapSkillResponse> skills, int weeks, int weeklyHours, string language, CancellationToken cancellationToken)
    {
        var key = configuration["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(key))
        {
            throw new ApiException(ErrorCodes.RoadmapPlannerNotConfigured);
        }

        var body = CreateBody(roleName, roleDescription, experienceLevel, knownSkills, skills, weeks, weeklyHours, language);
        var error = ErrorCodes.RoadmapPlannerFailed;
        for (var attempt = 1; attempt <= Attempts; attempt++)
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(AttemptTimeout);
            try
            {
                var plan = RoadmapScheduler.Build(await RequestAsync(key, body, skills, timeout.Token), skills, weeks, weeklyHours);
                if (plan is not null) return plan;
                error = ErrorCodes.RoadmapPlanInvalid;
                logger.LogWarning("Yol haritası yanıtı eksik beceri içeriyor. Deneme: {Attempt}", attempt);
            }
            catch (Exception exception) when (exception is HttpRequestException or IOException or JsonException or KeyNotFoundException or IndexOutOfRangeException or InvalidOperationException
                || exception is OperationCanceledException && !cancellationToken.IsCancellationRequested)
            {
                error = ErrorCodes.RoadmapPlannerFailed;
                logger.LogWarning("Yol haritası isteği başarısız. Deneme: {Attempt}, neden: {Reason}, durum: {Status}", attempt, exception.GetType().Name, (exception as HttpRequestException)?.StatusCode);
            }
        }
        throw new ApiException(error);
    }

    private async Task<GeneratedRoadmapPlan> RequestAsync(string key, object body, IReadOnlyList<RoadmapSkillResponse> skills, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, $"https://generativelanguage.googleapis.com/v1beta/models/{GeminiCvAnalyzer.Model}:generateContent");
        request.Headers.Add("x-goog-api-key", key);
        request.Content = JsonContent.Create(body);
        using var response = await client.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
        using var result = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
        var raw = result.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
        var draft = JsonSerializer.Deserialize<PlanDraft>(raw ?? "", new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        return new GeneratedRoadmapPlan
        {
            Tasks = (draft?.Tasks ?? []).Select(task => new GeneratedRoadmapTask
            {
                SkillId = SkillFor(task.SkillId, skills),
                Title = task.Title ?? string.Empty,
                Description = task.Description ?? string.Empty,
                Type = task.Type ?? string.Empty,
                Priority = task.Priority ?? string.Empty,
                EstimatedHours = task.EstimatedHours,
                Steps = task.Steps ?? [],
                Why = task.Why,
                ExpectedOutput = task.ExpectedOutput
            }).ToList()
        };
    }

    // Modele uzun UUID yerine S1, S2... kodları verilir.
    private static Guid SkillFor(string? code, IReadOnlyList<RoadmapSkillResponse> skills) =>
        code?.Trim() is { Length: > 1 } value && (value[0] is 'S' or 's') && int.TryParse(value[1..], out var number) && number >= 1 && number <= skills.Count
            ? skills[number - 1].Id
            : Guid.Empty;

    private object CreateBody(string roleName, string? roleDescription, string? experienceLevel, IReadOnlyList<string> knownSkills, IReadOnlyList<RoadmapSkillResponse> skills, int weeks, int weeklyHours, string language)
    {
        var missing = skills.Select((skill, index) => new { skillId = $"S{index + 1}", name = skill.Name, required = skill.Required, cvHint = skill.SuggestedFromCv });
        var taskCount = RoadmapScheduler.TaskCount(skills.Count, weeks, weeklyHours);
        var input = JsonSerializer.Serialize(new { targetRole = roleName, roleDescription, experienceLevel, selectedSkills = knownSkills, missingSkills = missing, taskCount, maxTaskHours = taskCount > weeks ? Math.Max(1, weeklyHours / 2) : weeklyHours });
        return new
        {
            contents = new[] { new { parts = new[] { new { text = RoadmapPrompt.Text + AiLanguage.Instruction(language) + input } } } },
            systemInstruction = AiLanguage.SystemPart(language),
            generationConfig = new
            {
                // Varsayılan düşünme düzeyinde yanıt 100 saniyeyi aşabiliyordu.
                thinkingConfig = AiLanguage.Thinking(configuration) ?? new { thinkingLevel = "low" },
                responseMimeType = "application/json",
                responseSchema = new
                {
                    type = "OBJECT",
                    properties = new
                    {
                        tasks = new
                        {
                            type = "ARRAY",
                            items = new
                            {
                                type = "OBJECT",
                                properties = new
                                {
                                    skillId = new { type = "STRING" },
                                    title = new { type = "STRING" },
                                    description = new { type = "STRING" },
                                    type = new { type = "STRING", @enum = new[] { "arastirma", "pratik", "proje" } },
                                    priority = new { type = "STRING", @enum = new[] { "yuksek", "orta", "dusuk" } },
                                    estimatedHours = new { type = "INTEGER" },
                                    steps = new { type = "ARRAY", items = new { type = "STRING" } },
                                    why = new { type = "STRING" },
                                    expectedOutput = new { type = "STRING" }
                                },
                                required = new[] { "skillId", "title", "description", "type", "priority", "estimatedHours", "steps", "why", "expectedOutput" }
                            }
                        }
                    },
                    required = new[] { "tasks" }
                }
            }
        };
    }

    private sealed class PlanDraft
    {
        public List<TaskDraft>? Tasks { get; set; }
    }

    private sealed class TaskDraft
    {
        public string? SkillId { get; set; }
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? Type { get; set; }
        public string? Priority { get; set; }
        public int EstimatedHours { get; set; }
        public List<string>? Steps { get; set; }
        public string? Why { get; set; }
        public string? ExpectedOutput { get; set; }
    }
}
