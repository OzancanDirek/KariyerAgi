using System.Text.Json;
using CareerPath.Api.Repositories.Skill;

namespace CareerPath.Api.Services.Skill;

/// <summary>Bir becerinin bilinen bütün adları: katalog adı, İngilizce adı, veritabanı ve içerik dosyasındaki eş anlamlılar.</summary>
public sealed class SkillNameCatalog
{
    private readonly Dictionary<string, string[]> english;
    private readonly Dictionary<string, string[]> aliases;
    private readonly Dictionary<string, string> categories;

    public SkillNameCatalog(IWebHostEnvironment environment) : this(
        File.ReadAllText(Path.Combine(environment.ContentRootPath, "Content", "skills", "skill_names_en.json")),
        File.ReadAllText(Path.Combine(environment.ContentRootPath, "Content", "skills", "skill_aliases.json")),
        File.ReadAllText(Path.Combine(environment.ContentRootPath, "Content", "skills", "category_names_en.json")))
    {
    }

    public SkillNameCatalog(string englishJson, string aliasJson, string categoryJson = "{}")
    {
        categories = JsonSerializer.Deserialize<Dictionary<string, string>>(categoryJson)!;
        english = JsonSerializer.Deserialize<Dictionary<string, string>>(englishJson)!
            .GroupBy(item => SkillTextMatcher.Fold(item.Key)).ToDictionary(group => group.Key, group => group.Select(item => item.Value).ToArray());
        aliases = JsonSerializer.Deserialize<Dictionary<string, string[]>>(aliasJson)!
            .GroupBy(item => SkillTextMatcher.Fold(item.Key)).ToDictionary(group => group.Key, group => group.SelectMany(item => item.Value).ToArray());
    }

    /// <summary>Becerinin İngilizce adı: önce veritabanı, yoksa içerik dosyası.</summary>
    public string? English(string? name, string? databaseEnglish = null) =>
        string.IsNullOrWhiteSpace(databaseEnglish) ? english.GetValueOrDefault(SkillTextMatcher.Fold(name))?.FirstOrDefault() : databaseEnglish.Trim();

    public string? CategoryEnglish(string? code) => code is null ? null : categories.GetValueOrDefault(code);

    /// <summary>Aramaya hazır (sadeleştirilmiş, tekrarsız) adlar.</summary>
    public string[] Terms(string? name, string? englishName = null, IEnumerable<string>? databaseAliases = null)
    {
        var key = SkillTextMatcher.Fold(name);
        return new[] { name, englishName }
            .Concat(english.GetValueOrDefault(key) ?? [])
            .Concat(aliases.GetValueOrDefault(key) ?? [])
            .Concat(databaseAliases ?? [])
            .Select(SkillTextMatcher.Fold).Where(term => term.Length > 0).Distinct(StringComparer.Ordinal).ToArray();
    }

    /// <summary>Yazılan ad katalogdaki bir becerinin başka bir adıysa o beceriyi döndürür.</summary>
    public SkillRepository.SkillRow? Find(string? written, IEnumerable<SkillRepository.SkillRow> skills, IEnumerable<SkillRepository.SkillAliasRow> databaseAliases)
    {
        var key = SkillTextMatcher.Fold(written);
        if (key.Length == 0) return null;
        var byId = databaseAliases.ToLookup(row => row.SkillId, row => row.Name);
        var list = skills.ToList();
        // Önce asıl adlar: bir becerinin eş anlamlısı başka bir becerinin adı olabilir.
        return list.FirstOrDefault(row => SkillTextMatcher.Fold(row.Name) == key)
            ?? list.FirstOrDefault(row => Terms(row.Name, row.EnglishName, byId[row.Id]).Contains(key, StringComparer.Ordinal));
    }
}
