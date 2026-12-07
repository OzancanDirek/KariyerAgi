using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace CareerPath.Api.Services.Quiz;

public sealed class QuizBankStore(IWebHostEnvironment environment)
{
    private static readonly Regex SafeId = new("^[a-z0-9][a-z0-9-]{1,63}$", RegexOptions.Compiled);
    private string BuiltIn => Path.Combine(environment.ContentRootPath, "Content", "quiz");
    private string Managed => Environment.GetEnvironmentVariable("CAREERPATH_QUIZ_DIR")
        ?? Path.Combine(environment.ContentRootPath, "Content", "quiz-managed");

    public IEnumerable<string> Ids() => Directory.EnumerateFiles(BuiltIn, "*.json").Concat(
        Directory.Exists(Managed) ? Directory.EnumerateFiles(Managed, "*.json") : [])
        .Select(Path.GetFileNameWithoutExtension).Where(id => id is not null && SafeId.IsMatch(id)).Select(id => id!)
        .Distinct(StringComparer.Ordinal).Order(StringComparer.Ordinal);

    public JsonObject? Read(string id)
    {
        if (!SafeId.IsMatch(id)) return null;
        var managed = Path.Combine(Managed, id + ".json");
        var path = File.Exists(managed) ? managed : Path.Combine(BuiltIn, id + ".json");
        return File.Exists(path) ? JsonNode.Parse(File.ReadAllText(path))?.AsObject() : null;
    }

    public JsonDocument? ReadDocument(string id)
    {
        var bank = Read(id);
        return bank is null ? null : JsonDocument.Parse(bank.ToJsonString());
    }

    public void Save(string id, JsonObject bank)
    {
        Directory.CreateDirectory(Managed);
        bank["id"] = id;
        var path = Path.Combine(Managed, id + ".json");
        var temporary = Path.Combine(Managed, $".{id}.{Guid.NewGuid():N}.tmp");
        try
        {
            File.WriteAllText(temporary, bank.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));
            File.Move(temporary, path, true);
        }
        finally { if (File.Exists(temporary)) File.Delete(temporary); }
    }

    public static bool ValidId(string id) => SafeId.IsMatch(id);
}
