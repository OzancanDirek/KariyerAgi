using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Validation;

namespace CareerPath.Api.Infrastructure.Gemini;

/// <summary>
/// Translates already generated content (roadmap tasks, CV analysis) into the other app language.
/// Much cheaper and faster than regenerating; results are cached by the callers.
/// </summary>
public class GeminiTranslator
{
    private readonly HttpClient client;
    private readonly IConfiguration configuration;
    private readonly ILogger<GeminiTranslator> logger;

    public GeminiTranslator(HttpClient client, IConfiguration configuration, ILogger<GeminiTranslator> logger)
    {
        this.client = client;
        this.configuration = configuration;
        this.logger = logger;
    }

    /// <summary>Translates every string value of <paramref name="payload"/> into <paramref name="target"/>, keeping the structure intact.</summary>
    public async Task<JsonNode> TranslateAsync(JsonNode payload, string target, CancellationToken cancellationToken)
    {
        var key = configuration["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(key))
        {
            throw new ApiException(ErrorCodes.ContentTranslationFailed);
        }

        var prompt = $"Translate every human-readable string value in the JSON below into {AiLanguage.Name(target)}. Return JSON with exactly the same structure, keys and array lengths. Do not translate keys. Leave URLs, UUIDs, numbers, booleans, empty strings and proper nouns (product, company, tool, framework names) unchanged. Keep a professional, natural tone and do not add or remove information.\n";
        var body = new
        {
            systemInstruction = AiLanguage.SystemPart(target),
            contents = new[] { new { parts = new[] { new { text = prompt + payload.ToJsonString() } } } },
            generationConfig = new { thinkingConfig = AiLanguage.Thinking(configuration), responseMimeType = "application/json" }
        };
        using var request = new HttpRequestMessage(HttpMethod.Post, $"https://generativelanguage.googleapis.com/v1beta/models/{GeminiCvAnalyzer.Model}:generateContent");
        request.Headers.Add("x-goog-api-key", key);
        request.Content = JsonContent.Create(body);
        try
        {
            using var response = await client.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var error = await response.Content.ReadAsStringAsync(cancellationToken);
                logger.LogWarning("Çeviri isteği başarısız: HTTP {Status} {Body}", (int)response.StatusCode, error[..Math.Min(error.Length, 500)]);
                throw new ApiException(ErrorCodes.ContentTranslationFailed);
            }
            using var result = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
            var raw = result.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
            var translated = JsonNode.Parse(raw ?? "");
            if (translated is null || !SameShape(payload, translated))
            {
                logger.LogWarning("Çeviri yanıtının yapısı beklenenle uyuşmuyor: {Body}", (raw ?? "")[..Math.Min((raw ?? "").Length, 500)]);
                throw new ApiException(ErrorCodes.ContentTranslationFailed);
            }
            return translated;
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException or KeyNotFoundException or IndexOutOfRangeException or InvalidOperationException
            || exception is OperationCanceledException && !cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning(exception, "Çeviri sırasında hata oluştu");
            throw new ApiException(ErrorCodes.ContentTranslationFailed);
        }
    }

    /// <summary>Guards against a model reply that dropped or reordered fields.</summary>
    public static bool SameShape(JsonNode source, JsonNode translated)
    {
        switch (source)
        {
            case JsonObject sourceObject:
                return translated is JsonObject translatedObject && sourceObject.Count == translatedObject.Count &&
                    sourceObject.All(pair => translatedObject.TryGetPropertyValue(pair.Key, out var value) && (pair.Value is null ? value is null : value is not null && SameShape(pair.Value, value)));
            case JsonArray sourceArray:
                return translated is JsonArray translatedArray && sourceArray.Count == translatedArray.Count &&
                    sourceArray.Select((item, index) => item is null ? translatedArray[index] is null : translatedArray[index] is not null && SameShape(item, translatedArray[index]!)).All(ok => ok);
            default:
                return translated is JsonValue;
        }
    }
}
