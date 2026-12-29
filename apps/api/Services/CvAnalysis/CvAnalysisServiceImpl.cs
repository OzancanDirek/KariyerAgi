using CareerPath.Api.Dtos.CvAnalysis;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Infrastructure.Pdf;
using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Repositories.Cv;
using CareerPath.Api.Repositories.CvAnalysis;
using CareerPath.Api.Security;
using CareerPath.Api.Validation;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace CareerPath.Api.Services.CvAnalysis;

public class CvAnalysisServiceImpl : ICvAnalysisService
{
    private const string Bucket = "cv-dosyalari";
    private readonly CvRepository cvRepository;
    private readonly CvAnalysisRepository analysisRepository;
    private readonly CurrentUserContextProvider currentUser;
    private readonly SupabasePrivateStorageClient storage;
    private readonly GeminiCvAnalyzer analyzer;
    private readonly GeminiTranslator translator;

    public CvAnalysisServiceImpl(CvRepository cvRepository, CvAnalysisRepository analysisRepository, CurrentUserContextProvider currentUser, SupabasePrivateStorageClient storage, GeminiCvAnalyzer analyzer, GeminiTranslator translator)
    {
        this.cvRepository = cvRepository;
        this.analysisRepository = analysisRepository;
        this.currentUser = currentUser;
        this.storage = storage;
        this.analyzer = analyzer;
        this.translator = translator;
    }

    public async Task<CvAnalysisResponse?> GetLatestAnalysisAsync(Guid cvFileId, string? language = null)
    {
        var identity = await currentUser.ResolveAsync();
        await GetOwnedCvAsync(identity.UserId, cvFileId, identity.AccessToken, currentUser.CancellationToken);
        var latest = await analysisRepository.GetLatestAsync(identity.UserId, cvFileId, identity.AccessToken, currentUser.CancellationToken);
        return latest is null ? null : await LocalizeAsync(latest, AiLanguage.Normalize(language), identity.AccessToken);
    }

    private async Task<CvAnalysisResponse> LocalizeAsync(CvAnalysisResponse analysis, string language, string token)
    {
        if (analysis.ContentLanguage != language)
        {
            JsonNode? text = analysis.Translations is { ValueKind: JsonValueKind.Object } cached && cached.TryGetProperty(language, out var existing)
                ? JsonNode.Parse(existing.GetRawText()) : null;
            if (text is null)
            {
                try
                {
                    var source = new JsonObject
                    {
                        ["summary"] = analysis.Summary,
                        ["educationSummary"] = analysis.EducationSummary,
                        ["experienceSummary"] = analysis.ExperienceSummary,
                        ["skills"] = new JsonArray(analysis.Skills.Select(item => (JsonNode?)item).ToArray()),
                        ["strengths"] = new JsonArray(analysis.Strengths.Select(item => (JsonNode?)item).ToArray()),
                        ["suggestions"] = new JsonArray(analysis.Suggestions.Select(item => (JsonNode?)item).ToArray())
                    };
                    text = await translator.TranslateAsync(source, language, currentUser.CancellationToken);
                    await analysisRepository.SaveTranslationAsync(analysis.Id, language, text, token, currentUser.CancellationToken);
                }
                catch (ApiException)
                {
                    text = null; // best effort: keep the original text
                }
            }
            if (text is JsonObject translated)
            {
                analysis.Summary = translated["summary"]?.GetValue<string>() ?? analysis.Summary;
                analysis.EducationSummary = translated["educationSummary"]?.GetValue<string>() ?? analysis.EducationSummary;
                analysis.ExperienceSummary = translated["experienceSummary"]?.GetValue<string>() ?? analysis.ExperienceSummary;
                analysis.Skills = Strings(translated["skills"]) ?? analysis.Skills;
                analysis.Strengths = Strings(translated["strengths"]) ?? analysis.Strengths;
                analysis.Suggestions = Strings(translated["suggestions"]) ?? analysis.Suggestions;
                analysis.ContentLanguage = language;
            }
        }
        analysis.Translations = null;
        return analysis;
    }

    private static List<string>? Strings(JsonNode? node) =>
        node is JsonArray array ? array.Select(item => item?.GetValue<string>() ?? string.Empty).ToList() : null;

    public async Task<CvAnalysisQuotaResponse> GetAnalysisQuotaAsync()
    {
        var identity = await currentUser.ResolveAsync();
        return await analysisRepository.GetQuotaAsync(identity.AccessToken, currentUser.CancellationToken);
    }

    public async Task<CvAnalysisResponse> AnalyzeCvAsync(Guid cvFileId, bool acknowledged, string? language)
    {
        if (!acknowledged)
        {
            throw new ApiException(ErrorCodes.CvAnalysisConsentRequired);
        }
        var normalizedLanguage = AiLanguage.Normalize(language);
        var acknowledgedAt = DateTimeOffset.UtcNow;
        var identity = await currentUser.ResolveAsync();
        var cv = await GetOwnedCvAsync(identity.UserId, cvFileId, identity.AccessToken, currentUser.CancellationToken);
        var (bytes, _) = await storage.DownloadAsync(Bucket, cv.StoragePath, identity.AccessToken, currentUser.CancellationToken);
        // Denetim eklenmeden önce yüklenmiş belgeler: hak harcanmadan ve Gemini'ye gönderilmeden durdurulur.
        if (CvDocumentCheck.Classify(bytes) == CvDocumentKind.NotCv)
        {
            throw new ApiException(ErrorCodes.CvNotRecognized);
        }
        analyzer.EnsureConfigured();
        var quotaRequestId = await analysisRepository.ReserveAnalysisAsync(identity.AccessToken, currentUser.CancellationToken);
        if (quotaRequestId is null)
        {
            throw new ApiException(ErrorCodes.CvDailyLimitReached);
        }
        CvAnalysisResult result;
        try
        {
            result = await analyzer.AnalyzeAsync(bytes, cv.ContentType, normalizedLanguage, currentUser.CancellationToken);
        }
        catch (Exception)
        {
            // Belge CV çıkmadıysa veya servis yanıt vermediyse günlük hak harcanmış sayılmaz.
            try { await analysisRepository.ReleaseAnalysisAsync(quotaRequestId.Value, CancellationToken.None); }
            catch (ApiException) { /* Ayrılan hak on dakika sonra kendiliğinden düşer. */ }
            throw;
        }
        var created = await analysisRepository.CreateAsync(identity.UserId, cvFileId, quotaRequestId.Value, GeminiCvAnalyzer.Model, result, acknowledgedAt, normalizedLanguage, identity.AccessToken, currentUser.CancellationToken);
        if (created is null)
        {
            throw new ApiException(ErrorCodes.CvAnalysisFailed);
        }
        return created;
    }

    private async Task<CareerPath.Api.Entities.CvFile> GetOwnedCvAsync(Guid candidateId, Guid cvFileId, string token, CancellationToken cancellationToken)
    {
        var cv = await cvRepository.GetAsync(candidateId, cvFileId, token, cancellationToken);
        if (cv is null)
        {
            throw new ApiException(ErrorCodes.CvNotFound);
        }
        return cv;
    }
}
