using System.Net.Http.Json;
using System.Text.Json;

namespace CareerPath.Api.Infrastructure.Gemini;

public sealed class GeminiWritingAssistant(HttpClient client, IConfiguration configuration)
{
    public async Task<string> GenerateAsync(string instruction, object input, CancellationToken cancellationToken)
    {
        var key = configuration["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(key)) throw new InvalidOperationException("Gemini API key is not configured.");
        var body = new
        {
            systemInstruction = new { parts = new[] { new { text = instruction } } },
            contents = new[] { new { role = "user", parts = new[] { new { text = JsonSerializer.Serialize(input) } } } },
            generationConfig = new { responseMimeType = "application/json" }
        };
        using var request = new HttpRequestMessage(HttpMethod.Post,
            $"https://generativelanguage.googleapis.com/v1beta/models/{GeminiCvAnalyzer.Model}:generateContent");
        request.Headers.Add("x-goog-api-key", key);
        request.Content = JsonContent.Create(body);
        using var response = await client.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
        using var document = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
        var raw = document.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
        using var output = JsonDocument.Parse(raw ?? "");
        var value = output.RootElement.GetProperty("text").GetString()?.Trim();
        if (string.IsNullOrWhiteSpace(value)) throw new InvalidOperationException("Empty writing response.");
        return value;
    }
}
