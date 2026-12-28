namespace CareerPath.Api.Dtos.CvAnalysis;

public class CvAnalysisContent
{
    /// <summary>Taranmış belgelerde metin denetimi yapılamaz; belgenin CV olup olmadığını model söyler.</summary>
    public bool? IsCv { get; set; }
    public string Summary { get; set; } = string.Empty;
    public List<string> Skills { get; set; } = [];
    public string EducationSummary { get; set; } = string.Empty;
    public string ExperienceSummary { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = [];
    public List<string> Suggestions { get; set; } = [];
    public CvContentEvidence? ContentEvidence { get; set; }
    /// <summary>Modelin ham yanıtı; biçimi bozuk olsa da analiz geçersiz sayılmaz. Temiz hali <see cref="Details"/>.</summary>
    public System.Text.Json.JsonElement? SuggestionDetails { get; set; }
    [System.Text.Json.Serialization.JsonIgnore] public List<CvSuggestionDetail> Details { get; set; } = [];
}

/// <summary>Bir önerinin isteğe bağlı ayrıntısı. "oneriler" listesiyle aynı sıradadır.</summary>
public sealed class CvSuggestionDetail
{
    [System.Text.Json.Serialization.JsonPropertyName("bolum")] public string? Section { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("mevcut_cumle")] public string? Current { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("onerilen_cumle")] public string? Suggested { get; set; }
}

public class CvContentEvidence
{
    public bool HasMeasurableImpact { get; set; }
    public bool HasProjectDetails { get; set; }
    public bool HasActionOrientedDescriptions { get; set; }
}
