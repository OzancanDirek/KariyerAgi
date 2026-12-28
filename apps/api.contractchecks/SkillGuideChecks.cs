using System.Text.Json;
using CareerPath.Api.Dtos.CustomCareer;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Repositories.CustomCareer;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Services.Skill;

/// <summary>Her becerinin öğrenme rehberi var, her mesleğe hazır plan çıkıyor, eski taslaklardaki adlar katalogla eşleşiyor.</summary>
public static class SkillGuideChecks
{
    public static void Run()
    {
        var content = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../api/Content"));
        var guides = new SkillGuideCatalog(File.ReadAllText(Path.Combine(content, "skills", "skill_guides.json")));
        var englishJson = File.ReadAllText(Path.Combine(content, "skills", "skill_names_en.json"));
        var english = JsonSerializer.Deserialize<Dictionary<string, string>>(englishJson)!;
        foreach (var name in english.Keys)
        {
            if (!guides.Has(name)) Fail($"Rehberi olmayan beceri: {name}");
            var guide = guides.For(name);
            if (guide.Topics.Count != 3 || guide.Topics.Append(guide.Exercise).Any(text => string.IsNullOrWhiteSpace(text.Tr) || string.IsNullOrWhiteSpace(text.En))) Fail($"Rehber eksik: {name}");
        }
        if (guides.For("Katalogda olmayan beceri").Topics.Count != 3) Fail("Genel rehber boş.");
        foreach (var link in SkillGuideCatalog.Searches("C# & .NET", null))
            if (!Uri.TryCreate(link.Url, UriKind.Absolute, out var uri) || uri.Scheme != "https" || link.Url.Contains('#') || link.Url.Contains(' ')) Fail($"Arama bağlantısı bozuk: {link.Url}");

        var plans = ReadyRoadmapPlans.FromDirectory(Path.Combine(content, "readyplans"));
        using var roles = JsonDocument.Parse(File.ReadAllText(Path.Combine(content, "roles", "roles.json")));
        var count = 0;
        foreach (var role in roles.RootElement.GetProperty("roles").EnumerateArray())
        {
            var name = role.GetProperty("tr").GetString()!;
            var skills = role.GetProperty("rec").EnumerateArray().Select(item => Skill(item.GetString()!, false)).Concat(role.GetProperty("core").EnumerateArray().Select(item => Skill(item.GetString()!, true))).ToList();
            foreach (var language in new[] { "tr", "en" })
            {
                var plan = ReadyRoadmapPlans.Complete(plans.Find(name), skills, guides, language);
                if (plan.Count != Math.Min(skills.Count, ReadyRoadmapPlans.MaxWeeks * ReadyRoadmapPlans.MaxTasksPerWeek) && plan.Max(task => task.Week) < ReadyRoadmapPlans.MaxWeeks) Fail($"{name}: planda eksik beceri var.");
                if (plan.Count is 0 or > 32 || plan.Max(task => task.Week) > ReadyRoadmapPlans.MaxWeeks || plan.GroupBy(task => task.Week).Any(week => week.Count() > ReadyRoadmapPlans.MaxTasksPerWeek)) Fail($"{name}: hafta dağılımı hatalı.");
                if (plan.Any(task => task.Title.Length is < 5 or > 100 || task.Description.Length > 400 || task.Steps.Any(step => step.Length > 220))) Fail($"{name}: metin sınırı aşıldı.");
                if (language == "en" && plan.Any(task => task.Title.Contains(": temelini"))) Fail($"{name}: İngilizce planda Türkçe metin var.");
            }
            count++;
        }

        // İngilizce kalmış eski bir taslak, katalogdaki Türkçe beceriye bağlanır; kimlik ve onaylanan ad değişmez.
        var row = new SkillRepository.SkillRow { Id = Guid.NewGuid(), Name = "Maden planlama", EnglishName = "Mine planning" };
        var old = new CustomCareerSkill { Name = "Mine Planning", Reason = "r", Exercise = "e" };
        var career = new CustomCareerRow { Id = Guid.NewGuid(), Title = "Maden Mühendisi", ConfirmedSkills = [old, new CustomCareerSkill { Name = "Çok özel bir iş" }] };
        var result = CustomRoadmapSkills.ToRoadmapSkills(career, new HashSet<Guid> { row.Id }, new HashSet<string>(), new SkillNameCatalog(englishJson, "{}"), [row], []);
        if (result[0].Name != "Maden planlama" || result[0].NameEn != "Mine planning" || result[0].CatalogSkillId != row.Id || !result[0].Selected
            || result[0].ApprovedName != "Mine Planning" || result[0].Id != CustomRoadmapSkills.SkillId(career.Id, old)) Fail("Eski taslaktaki beceri katalogla eşleşmedi.");
        if (result[1].CatalogSkillId is not null || result[1].Name != "Çok özel bir iş") Fail("Katalog dışı beceri değişti.");
        Console.WriteLine($"Öğrenme rehberleri doğrulandı: {english.Count} beceri, {count} mesleğe hazır plan, eski taslak eşleştirmesi.");
    }

    private static RoadmapSkillResponse Skill(string name, bool required) => new() { Id = Guid.NewGuid(), Name = name, NameEn = "En " + name, Required = required };
    private static void Fail(string message) => throw new InvalidOperationException(message);
}
