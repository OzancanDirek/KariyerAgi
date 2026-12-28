using System.Text.Json;
using System.Text.RegularExpressions;
using CareerPath.Api.Services.Skill;

/// <summary>Beceri kataloğu: her becerinin ve kategorinin İngilizcesi var, tekrar yok, meslekler yalnız var olan becerileri ister.</summary>
public static class CatalogChecks
{
    public static void Run()
    {
        var root = Directory.GetCurrentDirectory();
        while (!Directory.Exists(Path.Combine(root, "apps", "api", "Content")) && Path.GetDirectoryName(root) is { } parent) root = parent;
        var content = Path.Combine(root, "apps", "api", "Content");
        var english = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(Path.Combine(content, "skills", "skill_names_en.json")))!;
        var categories = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(Path.Combine(content, "skills", "category_names_en.json")))!;
        if (english.Any(item => string.IsNullOrWhiteSpace(item.Value))) Fail("İngilizcesi boş beceri var.");
        var duplicate = english.Keys.GroupBy(SkillTextMatcher.Ascii).FirstOrDefault(group => group.Count() > 1);
        if (duplicate is not null) Fail($"Tekrarlı beceri adı: {string.Join(" / ", duplicate)}");

        var seed = File.ReadAllText(Path.Combine(root, "tools", "catalog_data", "skill_translations.csv")).Split('\n').Skip(1).Where(line => line.Contains(','))
            .Select(line => line.Split(',')).Select(cells => (Category: cells[1], Name: cells[2])).ToList();
        var extension = Regex.Match(File.ReadAllText(Path.Combine(root, "sql", "migrations", "20261229_catalog_extension.sql")), @"with yeni_beceri\(kategori_kodu, ad, ad_en\) as \(values\n(.*?)\n\)\n", RegexOptions.Singleline).Groups[1].Value;
        seed.AddRange(Regex.Matches(extension, @"\('([^']+)', '((?:[^']|'')+)',").Select(match => (match.Groups[1].Value, match.Groups[2].Value.Replace("''", "'"))));
        if (seed.Count < 300) Fail($"Katalog beklenenden küçük: {seed.Count}");
        foreach (var (category, name) in seed)
        {
            if (!english.ContainsKey(name)) Fail($"İngilizcesi eksik beceri: {name}");
            if (!categories.ContainsKey(category)) Fail($"İngilizcesi eksik kategori: {category}");
        }

        var known = seed.Select(item => item.Name).ToHashSet(StringComparer.Ordinal);
        using var roles = JsonDocument.Parse(File.ReadAllText(Path.Combine(content, "roles", "roles.json")));
        var groups = roles.RootElement.GetProperty("groups").EnumerateArray().Select(group => group.GetProperty("id").GetString()).ToHashSet();
        foreach (var role in roles.RootElement.GetProperty("roles").EnumerateArray())
        {
            var name = role.GetProperty("tr").GetString();
            var core = role.GetProperty("core").EnumerateArray().Select(item => item.GetString()!).ToList();
            var all = core.Concat(role.GetProperty("rec").EnumerateArray().Select(item => item.GetString()!)).ToList();
            if (string.IsNullOrWhiteSpace(role.GetProperty("en").GetString()) || !groups.Contains(role.GetProperty("group").GetString())) Fail($"Mesleğin İngilizcesi veya alanı eksik: {name}");
            if (core.Count < 2 || all.Count < 6) Fail($"Mesleğin becerileri yetersiz: {name}");
            if (all.Distinct(StringComparer.Ordinal).Count() != all.Count) Fail($"Meslekte tekrarlı beceri: {name}");
            if (all.FirstOrDefault(skill => !known.Contains(skill)) is { } missing) Fail($"{name}: katalogda olmayan beceri {missing}");
        }
        Console.WriteLine($"Katalog doğrulandı: {seed.Count} beceri, {roles.RootElement.GetProperty("roles").GetArrayLength()} meslek, İngilizce adlar tam.");
    }

    private static void Fail(string message) => throw new InvalidOperationException(message);
}
