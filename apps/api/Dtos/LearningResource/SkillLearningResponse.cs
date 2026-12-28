using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Dtos.LearningResource;

/// <summary>Tek bir beceriyi öğrenmek için gereken her şey. Web ve mobil aynı yanıtı kullanır.</summary>
public class SkillLearningResponse
{
    /// <summary>Katalogdaki kimlik; beceri katalogda yoksa boştur.</summary>
    public Guid? SkillId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public List<SkillTopicResponse> Topics { get; set; } = [];
    public BilingualText Exercise { get; set; } = new();
    /// <summary>Yönetici tarafından eklenen, incelenmiş bağlantılar.</summary>
    public List<LearningResourceResponse> Resources { get; set; } = [];
    /// <summary>Bilinen öğrenme sitelerinde hazır aramalar; sonuçlar incelenmez.</summary>
    public List<SkillSearchLink> Searches { get; set; } = [];
}

public class SkillTopicResponse
{
    public string Tr { get; set; } = string.Empty;
    public string En { get; set; } = string.Empty;
    public string VideoUrlTr { get; set; } = string.Empty;
    public string VideoUrlEn { get; set; } = string.Empty;
}

public sealed record SkillSearchLink(string Provider, string Language, string Url);
