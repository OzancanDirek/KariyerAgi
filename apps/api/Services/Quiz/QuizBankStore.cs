using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using CareerPath.Api.Services.Skill;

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

    /// <summary>Bir bankanın soruları okunmadan bilinmesi yeterli olan bilgileri.</summary>
    /// <param name="Published">Yönetici yayınladı: beceri ekleme şartı ve haftalık testte kullanılır.</param>
    /// <param name="Practice">Yapay zekâ hazırladı, yönetici onayı bekliyor: yalnız alıştırma olarak çözülür.</param>
    public sealed record BankInfo(string Id, string? SkillName, JsonNode? Title, int Sections, bool Published, bool Practice);

    private readonly ConcurrentDictionary<string, (DateTime Written, BankInfo Info)> cache = new(StringComparer.Ordinal);

    /// <summary>Bütün bankaların özeti; dosya değişmediyse yeniden okunmaz.</summary>
    public IReadOnlyList<BankInfo> List() => Ids().Select(Info).OfType<BankInfo>().ToList();

    public BankInfo? PublishedFor(string? skillName) => List().FirstOrDefault(bank => bank.Published && SkillTextMatcher.Same(bank.SkillName, skillName));

    private BankInfo? Info(string id)
    {
        var managed = Path.Combine(Managed, id + ".json");
        var path = File.Exists(managed) ? managed : Path.Combine(BuiltIn, id + ".json");
        var written = File.GetLastWriteTimeUtc(path);
        if (cache.TryGetValue(path, out var cached) && cached.Written == written) return cached.Info;
        if (Read(id) is not { } bank) return null;
        var published = bank["published"]?.GetValue<bool>() != false;
        var info = new BankInfo(id, bank["skillName"]?.GetValue<string>(), bank["title"]?.DeepClone(),
            bank["sections"] is JsonArray sections ? sections.Count : 0, published,
            !published && bank["practice"]?.GetValue<bool>() == true);
        cache[path] = (written, info);
        return info;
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
