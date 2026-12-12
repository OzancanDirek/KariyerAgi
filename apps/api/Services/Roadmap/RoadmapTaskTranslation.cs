using System.Text.Json;
using System.Text.Json.Nodes;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Gemini;

namespace CareerPath.Api.Services.Roadmap;

/// <summary>
/// Plans are generated once in the user's language. When the app language differs, the text is translated
/// once, cached inside the task's detail JSON (detay.translations.{lang}) and reused afterwards.
/// </summary>
public static class RoadmapTaskTranslation
{
    public static async Task<List<RoadmapTaskResponse>> LocalizeAsync(List<RoadmapTaskResponse> tasks, string language, GeminiTranslator translator, Func<RoadmapTaskResponse, JsonObject, Task> saveDetail, CancellationToken cancellationToken)
    {
        var details = tasks.ToDictionary(task => task.Id, task => ReadDetail(task));
        var pending = tasks.Where(task => SourceLanguage(details[task.Id]) != language && details[task.Id]["translations"]?[language] is null).ToList();
        if (pending.Count > 0)
        {
            try
            {
                var payload = new JsonObject();
                foreach (var task in pending)
                {
                    payload[task.Id.ToString("D")] = Pack(task, details[task.Id]);
                }
                var translated = (JsonObject)await translator.TranslateAsync(payload, language, cancellationToken);
                foreach (var task in pending)
                {
                    var item = translated[task.Id.ToString("D")]!.DeepClone();
                    var detail = details[task.Id];
                    var translations = detail["translations"] as JsonObject ?? new JsonObject();
                    translations[language] = item;
                    detail["translations"] = translations;
                    await saveDetail(task, detail);
                }
            }
            catch (ApiException)
            {
                // Translation is best effort: fall back to the original text instead of failing the page.
            }
            catch (InvalidCastException)
            {
            }
        }

        foreach (var task in tasks)
        {
            var detail = details[task.Id];
            if (SourceLanguage(detail) != language && detail["translations"]?[language] is JsonObject text)
            {
                task.Title = text["title"]?.GetValue<string>() is { Length: > 0 } title ? title : task.Title;
                task.Description = text["description"]?.GetValue<string>() is { Length: > 0 } description ? description : task.Description;
                detail["why"] = text["why"]?.DeepClone() ?? detail["why"]?.DeepClone();
                detail["steps"] = text["steps"]?.DeepClone() ?? detail["steps"]?.DeepClone();
                detail["expectedOutput"] = text["expectedOutput"]?.DeepClone() ?? detail["expectedOutput"]?.DeepClone();
            }
            detail.Remove("translations");
            task.Detail = JsonSerializer.SerializeToElement(detail);
        }
        return tasks;
    }

    private static JsonObject ReadDetail(RoadmapTaskResponse task) =>
        task.Detail is { ValueKind: JsonValueKind.Object } element ? (JsonObject)JsonNode.Parse(element.GetRawText())! : new JsonObject();

    private static string SourceLanguage(JsonObject detail) => detail["lang"]?.GetValue<string>() == "en" ? "en" : "tr";

    private static JsonObject Pack(RoadmapTaskResponse task, JsonObject detail) => new()
    {
        ["title"] = task.Title,
        ["description"] = task.Description,
        ["why"] = detail["why"]?.GetValue<string>() ?? string.Empty,
        ["steps"] = detail["steps"]?.DeepClone() ?? new JsonArray(),
        ["expectedOutput"] = detail["expectedOutput"]?.GetValue<string>() ?? string.Empty
    };
}
