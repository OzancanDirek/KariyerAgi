using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.CareerProfile;
using CareerPath.Api.Repositories.CustomCareer;
using CareerPath.Api.Repositories.Roadmap;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Security;
using CareerPath.Api.Services.Skill;
using CareerPath.Api.Validation;

namespace CareerPath.Api.Services.Roadmap;

public class RoadmapServiceImpl : IRoadmapService
{
    private readonly RoadmapRepository repository;
    private readonly CareerProfileRepository profiles;
    private readonly CustomCareerRepository customCareers;
    private readonly ISkillService skills;
    private readonly CurrentUserContextProvider currentUser;
    private readonly SkillRepository skillCatalog;
    private readonly SkillNameCatalog names;

    public RoadmapServiceImpl(RoadmapRepository repository, CareerProfileRepository profiles, CustomCareerRepository customCareers, ISkillService skills, CurrentUserContextProvider currentUser, SkillRepository catalog, SkillNameCatalog names)
    {
        skillCatalog = catalog;
        this.names = names;
        this.repository = repository;
        this.profiles = profiles;
        this.customCareers = customCareers;
        this.skills = skills;
        this.currentUser = currentUser;
    }

    public async Task<RoadmapResponse> GetRoadmapAsync(Guid? roleId)
    {
        var identity = await currentUser.ResolveAsync();
        var rolesTask = repository.GetRolesAsync(identity.AccessToken, currentUser.CancellationToken);
        var profileTask = profiles.GetByIdAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        var customTask = customCareers.GetConfirmedAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        await Task.WhenAll(rolesTask, profileTask, customTask);

        var roles = await rolesTask;
        var profile = await profileTask;
        var customCareersForUser = await customTask;
        var custom = roleId.HasValue
            ? customCareersForUser.FirstOrDefault(item => item.Id == roleId.Value)
            : FindRole(roles, profile?.TargetTitle) is null ? customCareersForUser.FirstOrDefault(item => CustomRoadmapSkills.Matches(item, profile?.TargetTitle)) : null;
        var response = new RoadmapResponse
        {
            TargetTitle = profile?.TargetTitle,
            Roles = roles.Select(role => new RoadmapRoleResponse { Id = role.Id, Name = role.Name, NameEn = role.NameEn, SectorCode = role.SectorCode, Description = role.Description }).ToList()
        };

        // Meslek sonradan hazır listeye girdiyse hazır liste açılır; kişinin kendi listesi de seçilebilir kalır.
        var listedNames = new HashSet<string>(StringComparer.Ordinal);
        foreach (var personalCareer in customCareersForUser)
        {
            var name = personalCareer.Title.Trim();
            if (listedNames.Add(CustomCareerValidator.ComparisonKey(name)))
            {
                response.Roles.Add(new RoadmapRoleResponse { Id = personalCareer.Id, Name = name, Description = "Onayladığın mesleğe özel beceriler", Personal = true });
            }
        }

        if (custom is not null)
        {
            var mapForCustomTask = skills.GetSkillMapAsync();
            var catalogTask = skillCatalog.GetCatalogAsync(identity.AccessToken, currentUser.CancellationToken);
            var aliasTask = skillCatalog.GetAliasesAsync(identity.AccessToken, currentUser.CancellationToken);
            await Task.WhenAll(mapForCustomTask, catalogTask, aliasTask);
            var customSkillMap = await mapForCustomTask;
            response.RoleId = custom.Id;
            response.IsCustomRole = true;
            response.Skills = CustomRoadmapSkills.ToRoadmapSkills(custom,
                customSkillMap.Skills.Where(skill => skill.Selected).Select(skill => skill.Id).ToHashSet(),
                customSkillMap.Skills.Where(skill => skill.Selected).Select(skill => skill.Name.Trim()).ToHashSet(StringComparer.OrdinalIgnoreCase),
                names, await catalogTask, await aliasTask);
            return response;
        }

        if (roles.Count == 0)
        {
            return response;
        }

        var targetTitle = profile?.TargetTitle?.Trim();
        var role = roleId.HasValue
            ? roles.FirstOrDefault(item => item.Id == roleId.Value)
            : FindRole(roles, targetTitle);
        if (roleId.HasValue && role is null)
        {
            throw new ApiException(ErrorCodes.Validation);
        }

        if (role is null)
        {
            return response;
        }

        response.RoleId = role.Id;
        var requirementsTask = repository.GetRequirementsAsync(role.Id, identity.AccessToken, currentUser.CancellationToken);
        var mapTask = skills.GetSkillMapAsync();
        await Task.WhenAll(requirementsTask, mapTask);

        var map = await mapTask;
        var catalog = map.Skills.ToDictionary(skill => skill.Id);
        var categories = map.Categories.ToDictionary(category => category.Id);
        foreach (var requirement in await requirementsTask)
        {
            if (!catalog.TryGetValue(requirement.SkillId, out var skill))
            {
                continue;
            }

            var category = skill.CategoryId.HasValue && categories.TryGetValue(skill.CategoryId.Value, out var found) ? found : null;
            response.Skills.Add(new RoadmapSkillResponse
            {
                Id = skill.Id,
                Name = skill.Name,
                NameEn = skill.NameEn,
                Category = category?.Name ?? "Diğer",
                CategoryEn = category is null ? "Other" : category.NameEn,
                CatalogSkillId = skill.Id,
                Required = requirement.Required,
                Selected = skill.Selected,
                SuggestedFromCv = skill.SuggestedFromCv
            });
        }

        return response;
    }

    // Günlük dilde kullanılan adlar katalogdaki karşılığını açar. Yalnız anlamı birebir aynı olanlar yazılır.
    private static readonly Dictionary<string, string> CommonNames = new(StringComparer.Ordinal)
    {
        ["muhasebeci"] = "Muhasebe Uzmanı", ["on muhasebe elemani"] = "Muhasebe Uzmanı", ["ik uzmani"] = "İnsan Kaynakları Uzmanı",
        ["insan kaynaklari"] = "İnsan Kaynakları Uzmanı", ["human resources specialist"] = "İnsan Kaynakları Uzmanı", ["pazarlamaci"] = "Pazarlama Uzmanı",
        ["satis danismani"] = "Satış Temsilcisi", ["grafiker"] = "Grafik Tasarımcı", ["test uzmani"] = "Yazılım Test Mühendisi", ["legal assistant"] = "Avukat Asistanı",
        ["hukuk asistani"] = "Avukat Asistanı", ["avukat yardimcisi"] = "Avukat Asistanı", ["insaat muhendisligi"] = "İnşaat Mühendisi", ["maden muhendisligi"] = "Maden Mühendisi",
        ["resepsiyonist"] = "Otel Resepsiyonisti", ["ascilik"] = "Aşçı", ["chef"] = "Aşçı", ["psikolojik danisman"] = "Rehber Öğretmen"
    };

    private static RoadmapRole? FindRole(IReadOnlyList<RoadmapRole> roles, string? title)
    {
        var wanted = NormalizeRoleName(title);
        if (wanted.Length == 0) return null;
        return roles.FirstOrDefault(item => string.Equals(item.Name, title!.Trim(), StringComparison.OrdinalIgnoreCase))
            ?? roles.FirstOrDefault(item => NormalizeRoleName(item.Name) == wanted)
            ?? roles.FirstOrDefault(item => NormalizeRoleName(item.NameEn) == wanted)
            ?? roles.FirstOrDefault(item => NormalizeRoleName(item.Name) == NormalizeRoleName(title!.Replace("Developer", "Geliştirici", StringComparison.OrdinalIgnoreCase)))
            ?? (CommonNames.TryGetValue(wanted, out var common) ? roles.FirstOrDefault(item => item.Name == common) : null);
    }

    // "Full Stack Developer" ile "full_stack developer", "insan kaynakları uzmanı" ile "İnsan Kaynakları Uzmanı" aynı rol sayılır.
    private static string NormalizeRoleName(string? value) =>
        string.Join(' ', SkillTextMatcher.Ascii(value).Replace('-', ' ').Replace('_', ' ').Split(' ', StringSplitOptions.RemoveEmptyEntries));
}
