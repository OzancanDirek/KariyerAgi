using System.Security.Cryptography;
using System.Text;
using CareerPath.Api.Dtos.CustomCareer;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Enums;
using CareerPath.Api.Repositories.CustomCareer;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.Roadmap;

public static class CustomRoadmapSkills
{
    public static bool Matches(CustomCareerRow? career, string? title)
    {
        return career is not null && CustomCareerStatusExtensions.TryFromDatabaseCode(career.Status, out var status)
            && status == CustomCareerStatus.Confirmed &&
            string.Equals(career.Title.Trim(), title?.Trim(), StringComparison.OrdinalIgnoreCase);
    }

    public static Guid SkillId(Guid careerId, CustomCareerSkill skill)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes($"{careerId:D}:{skill.Name.Trim().ToUpperInvariant()}"));
        return new Guid(hash.AsSpan(0, 16));
    }

    /// <summary>
    /// Onaylanan becerileri katalogla eşleştirir. Eski taslaklarda ad İngilizce kalmış veya beceri sonradan kataloğa
    /// girmiş olabilir; eşleşince iki dildeki ad ve kaynaklar kendiliğinden gelir.
    /// </summary>
    public static List<RoadmapSkillResponse> ToRoadmapSkills(CustomCareerRow career, IReadOnlySet<Guid> savedSkillIds, IReadOnlySet<string> savedSkillNames,
        SkillNameCatalog names, IReadOnlyList<SkillRepository.SkillRow> catalog, IReadOnlyList<SkillRepository.SkillAliasRow> aliases)
    {
        return career.ConfirmedSkills.Select(skill => (Skill: skill, Known: Find(skill, names, catalog, aliases))).Select(item => new RoadmapSkillResponse
        {
            // Kimlik ilk addan üretilir: eşleşme değişse de eski plan görevleri beceriye bağlı kalır.
            Id = SkillId(career.Id, item.Skill),
            Name = item.Known?.Name ?? item.Skill.Name,
            ApprovedName = item.Skill.Name,
            NameEn = item.Known is null ? null : names.English(item.Known.Name, item.Known.EnglishName),
            Category = "Mesleğine özel",
            CategoryEn = "Specific to your profession",
            CatalogSkillId = item.Known?.Id,
            Required = true,
            Selected = item.Known is not null && savedSkillIds.Contains(item.Known.Id)
                || savedSkillNames.Contains(item.Skill.Name.Trim()),
            SuggestedFromCv = false
        }).ToList();
    }

    public static SkillRepository.SkillRow? Find(CustomCareerSkill skill, SkillNameCatalog names, IReadOnlyList<SkillRepository.SkillRow> catalog, IReadOnlyList<SkillRepository.SkillAliasRow> aliases) =>
        catalog.FirstOrDefault(row => row.Id == skill.CatalogSkillId) ?? names.Find(skill.Name, catalog, aliases);
}
