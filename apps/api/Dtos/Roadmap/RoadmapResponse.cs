namespace CareerPath.Api.Dtos.Roadmap;

public class RoadmapRoleResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string? SectorCode { get; set; }
    public string? Description { get; set; }
    /// <summary>Kullanıcının kendi onayladığı beceri listesi; aynı adlı hazır meslekten ayırt edilir.</summary>
    public bool Personal { get; set; }
}

public class RoadmapSkillResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    /// <summary>Kişinin onayladığı ilk ad; plan kaydedilirken veritabanı bu adı ister.</summary>
    [System.Text.Json.Serialization.JsonIgnore] public string? ApprovedName { get; set; }
    public string Category { get; set; } = string.Empty;
    public string? CategoryEn { get; set; }
    /// <summary>Katalogdaki becerinin kimliği; kişiye özel meslekte katalogda karşılığı yoksa boştur.</summary>
    public Guid? CatalogSkillId { get; set; }
    public bool Required { get; set; }
    public bool Selected { get; set; }
    public bool SuggestedFromCv { get; set; }
}

public class RoadmapResponse
{
    public string? TargetTitle { get; set; }
    public List<RoadmapRoleResponse> Roles { get; set; } = new();
    public Guid? RoleId { get; set; }
    public bool IsCustomRole { get; set; }
    public List<RoadmapSkillResponse> Skills { get; set; } = new();
}
