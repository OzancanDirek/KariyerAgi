using System.Text.Json;
using System.Text.Json.Serialization;
using CareerPath.Api.Dtos.Recruitment;
using Microsoft.Extensions.Caching.Memory;

namespace CareerPath.Api.Services.InternationalJob;

/// <summary>Arbeitnow'un herkese açık ilan akışını çeker, süzer ve önbellekte tutar.</summary>
public sealed class InternationalJobFeed(HttpClient http, IMemoryCache cache, ILogger<InternationalJobFeed> logger)
{
    private const string Endpoint = "https://www.arbeitnow.com/api/job-board-api";
    private const int Pages = 2;
    private const string CacheKey = "international-jobs";
    private static readonly TimeSpan Fresh = TimeSpan.FromMinutes(30);
    private static readonly SemaphoreSlim Gate = new(1, 1);
    private static IReadOnlyList<InternationalJobResponse>? lastGood;

    public async Task<IReadOnlyList<InternationalJobResponse>> GetAsync(CancellationToken cancel)
    {
        if (cache.TryGetValue(CacheKey, out IReadOnlyList<InternationalJobResponse>? cached) && cached is not null) return cached;
        await Gate.WaitAsync(cancel);
        try
        {
            if (cache.TryGetValue(CacheKey, out cached) && cached is not null) return cached;
            try
            {
                var jobs = await FetchAsync(cancel);
                lastGood = jobs;
                cache.Set(CacheKey, jobs, Fresh);
                return jobs;
            }
            catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException or JsonException)
            {
                logger.LogWarning(exception, "Arbeitnow ilan akışı alınamadı.");
                if (lastGood is not null)
                {
                    cache.Set(CacheKey, lastGood, TimeSpan.FromMinutes(5));
                    return lastGood;
                }
                return [];
            }
        }
        finally { Gate.Release(); }
    }

    private async Task<IReadOnlyList<InternationalJobResponse>> FetchAsync(CancellationToken cancel)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancel);
        timeout.CancelAfter(TimeSpan.FromSeconds(10));
        var pages = await Task.WhenAll(Enumerable.Range(1, Pages)
            .Select(page => http.GetFromJsonAsync<ArbeitnowFeed>($"{Endpoint}?page={page}", timeout.Token)));
        return pages.SelectMany(feed => feed?.Data ?? [])
            .Select(Map).OfType<InternationalJobResponse>()
            .DistinctBy(job => job.Id)
            .OrderByDescending(job => job.PostedAt)
            .ToList();
    }

    internal static InternationalJobResponse? Map(ArbeitnowJob job)
    {
        if (string.IsNullOrWhiteSpace(job.Title) || !Uri.TryCreate(job.Url, UriKind.Absolute, out var url) || url.Scheme != Uri.UriSchemeHttps) return null;
        var description = InternationalJobFilter.ToPlainText(job.Description);
        if (!InternationalJobFilter.IsEligible(job.Title, description)) return null;
        var types = string.Join(' ', job.JobTypes ?? []).ToLowerInvariant();
        var employment = types.Contains("intern") || job.Title.Contains("intern", StringComparison.OrdinalIgnoreCase) ? "staj"
            : types.Contains("part") ? "yari_zamanli"
            : types.Contains("contract") || types.Contains("freelance") ? "sozlesmeli" : "tam_zamanli";
        if (description.Length > 4000) description = description[..4000].TrimEnd() + "…";
        return new InternationalJobResponse(
            $"arbeitnow:{job.Slug}", job.Title.Trim(), (job.CompanyName ?? string.Empty).Trim(),
            string.IsNullOrWhiteSpace(job.Location) ? null : job.Location.Trim(),
            job.Remote ? "uzaktan" : "ofis", employment, description, job.Tags ?? [],
            job.CreatedAt > 0 ? DateTimeOffset.FromUnixTimeSeconds(job.CreatedAt) : null,
            url.ToString(), InternationalJobFilter.IsEntryLevel(job.Title), "Arbeitnow", "https://www.arbeitnow.com");
    }

    internal sealed class ArbeitnowFeed { [JsonPropertyName("data")] public List<ArbeitnowJob>? Data { get; set; } }

    internal sealed class ArbeitnowJob
    {
        [JsonPropertyName("slug")] public string Slug { get; set; } = string.Empty;
        [JsonPropertyName("company_name")] public string? CompanyName { get; set; }
        [JsonPropertyName("title")] public string Title { get; set; } = string.Empty;
        [JsonPropertyName("description")] public string? Description { get; set; }
        [JsonPropertyName("remote")] public bool Remote { get; set; }
        [JsonPropertyName("url")] public string? Url { get; set; }
        [JsonPropertyName("tags")] public List<string>? Tags { get; set; }
        [JsonPropertyName("job_types")] public List<string>? JobTypes { get; set; }
        [JsonPropertyName("location")] public string? Location { get; set; }
        [JsonPropertyName("created_at")] public long CreatedAt { get; set; }
    }
}
