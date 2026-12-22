using System.Text.Json.Serialization;

namespace CareerPath.Api.Dtos.Recruitment;

/// <summary>Gönderilmeyen (null) alan değişmez.</summary>
public sealed class JobPreparationRequest
{
    public bool? Skill { get; set; }
    public string? Learned { get; set; }
    public bool? Cv { get; set; }
    public bool? Practice { get; set; }
    public bool? Applied { get; set; }
}

public sealed record JobPreparationResponse(string JobId, bool Skill, string? Learned, bool Cv, bool Practice, bool Applied, DateTimeOffset? UpdatedAt);

public sealed class JobPreparationRow
{
    [JsonPropertyName("ilan_kimligi")] public string JobId { get; set; } = string.Empty;
    [JsonPropertyName("beceri_tamam")] public bool Skill { get; set; }
    [JsonPropertyName("ogrenilen_beceri")] public string? Learned { get; set; }
    [JsonPropertyName("cv_hazir")] public bool Cv { get; set; }
    [JsonPropertyName("prova_yapildi")] public bool Practice { get; set; }
    [JsonPropertyName("basvuruldu")] public bool Applied { get; set; }
    [JsonPropertyName("guncelleme_tarihi")] public DateTimeOffset UpdatedAt { get; set; }

    public JobPreparationResponse ToResponse() => new(JobId, Skill, Learned, Cv, Practice, Applied, UpdatedAt);
}
