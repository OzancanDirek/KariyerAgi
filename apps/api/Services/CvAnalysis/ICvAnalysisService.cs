using CareerPath.Api.Dtos.CvAnalysis;

namespace CareerPath.Api.Services.CvAnalysis;

public interface ICvAnalysisService
{
    Task<CvAnalysisResponse?> GetLatestAnalysisAsync(Guid cvFileId, string? language = null);
    Task<CvAnalysisQuotaResponse> GetAnalysisQuotaAsync();
    Task<CvAnalysisResponse> AnalyzeCvAsync(Guid cvFileId, bool acknowledged, string? language);
}
