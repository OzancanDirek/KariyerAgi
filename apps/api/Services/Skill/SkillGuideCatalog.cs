using System.Text.Json;
using CareerPath.Api.Dtos.LearningResource;

namespace CareerPath.Api.Services.Skill;

/// <summary>
/// Katalogdaki her becerinin iki dilli öğrenme rehberi (Content/skills/skill_guides.json): üç konu ve bir uygulama çalışması.
/// Katalogda olmayan beceriye genel rehber verilir; böylece hiçbir beceri sayfası boş kalmaz.
/// </summary>
public sealed class SkillGuideCatalog
{
    private static readonly SkillGuide General = new()
    {
        Topics =
        [
            new() { Tr = "Temel kavramlar", En = "Core concepts" },
            new() { Tr = "Kullanılan araç ve yöntemler", En = "Tools and methods" },
            new() { Tr = "İş hayatından örnekler", En = "Workplace examples" }
        ],
        Exercise = new()
        {
            Tr = "Bu beceriyi isteyen üç iş ilanı bul, ortak beklentileri yaz ve birini küçük bir çalışmayla dene.",
            En = "Find three job listings that ask for this skill, note what they have in common and try one of them in a small exercise."
        }
    };

    private readonly Dictionary<string, SkillGuide> guides;

    public SkillGuideCatalog(IWebHostEnvironment environment) : this(File.ReadAllText(Path.Combine(environment.ContentRootPath, "Content", "skills", "skill_guides.json")))
    {
    }

    public SkillGuideCatalog(string json)
    {
        guides = JsonSerializer.Deserialize<Dictionary<string, SkillGuide>>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web))!
            .ToDictionary(item => SkillTextMatcher.Fold(item.Key), item => item.Value);
    }

    public bool Has(string? skillName) => guides.ContainsKey(SkillTextMatcher.Fold(skillName));

    public SkillGuide For(string? skillName) => guides.GetValueOrDefault(SkillTextMatcher.Fold(skillName)) ?? General;

    /// <summary>Güvenilir öğrenme sitelerinde hazır aramalar. Sonuçları Pathora seçmez; ekranda böyle belirtilir.</summary>
    public static List<SkillSearchLink> Searches(string name, string? english)
    {
        var other = string.IsNullOrWhiteSpace(english) ? name : english;
        return
        [
            new("BTK Akademi", "tr", "https://www.google.com/search?q=" + Uri.EscapeDataString($"site:btkakademi.gov.tr {name}")),
            new("YouTube", "tr", VideoSearch($"{name} eğitimi")),
            new("YouTube", "en", VideoSearch($"{other} tutorial")),
            new("Coursera", "en", "https://www.coursera.org/search?query=" + Uri.EscapeDataString(other)),
            new("Class Central", "en", "https://www.classcentral.com/search?q=" + Uri.EscapeDataString(other))
        ];
    }

    public static string VideoSearch(string text) => "https://www.youtube.com/results?search_query=" + Uri.EscapeDataString(text);
}

public sealed class SkillGuide
{
    public List<BilingualText> Topics { get; set; } = [];
    public BilingualText Exercise { get; set; } = new();
}

public sealed class BilingualText
{
    public string Tr { get; set; } = string.Empty;
    public string En { get; set; } = string.Empty;

    public string In(string language) => language == "en" ? En : Tr;
}
