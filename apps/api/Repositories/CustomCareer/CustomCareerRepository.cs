using System.Text.Json.Serialization;
using CareerPath.Api.Dtos.CustomCareer;
using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Exceptions;

namespace CareerPath.Api.Repositories.CustomCareer;

public class CustomCareerRepository
{
    private const string Columns = "id,meslek_adi,durum,oneriler,onaylananlar";
    private static readonly IReadOnlyDictionary<string, ErrorDefinition> CreateErrors =
        new Dictionary<string, ErrorDefinition> { ["Bu meslek zaten kayıtlı."] = ErrorCodes.CustomCareerAlreadyExists };
    private readonly SupabaseRestClient client;

    public CustomCareerRepository(SupabaseRestClient client)
    {
        this.client = client;
    }

    /// <summary>Bugün (Türkiye saatiyle) oluşturulan taslaklar; başarısız olanlar ayrıca döner.</summary>
    public async Task<(int Ready, int Failed)> CountTodayAsync(Guid candidateId, string token, CancellationToken cancellationToken)
    {
        var today = DateTime.SpecifyKind(DateTime.UtcNow.AddHours(3).Date, DateTimeKind.Unspecified).AddHours(-3).ToString("yyyy-MM-ddTHH:mm:ss");
        using var result = await client.SendAsync(HttpMethod.Get, $"aday_ozel_meslek_taslaklari?aday_id=eq.{candidateId:D}&olusturma_tarihi=gte.{today}Z&select=id,durum", null, token, cancellationToken);
        var failed = result.RootElement.EnumerateArray().Count(row => row.GetProperty("durum").GetString() == "failed");
        return (result.RootElement.GetArrayLength() - failed, failed);
    }

    public async Task<CustomCareerRow?> GetLatestAsync(Guid candidateId, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"aday_ozel_meslek_taslaklari?aday_id=eq.{candidateId:D}&durum=in.(draft,confirmed)&select={Columns}&order=olusturma_tarihi.desc&limit=1", null, token, cancellationToken);
        return SupabaseResponseReader.ReadSingle<CustomCareerRow>(result.RootElement);
    }

    public async Task<List<CustomCareerRow>> GetConfirmedAsync(Guid candidateId, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"aday_ozel_meslek_taslaklari?aday_id=eq.{candidateId:D}&durum=eq.confirmed&select={Columns}&order=olusturma_tarihi.desc", null, token, cancellationToken);
        return SupabaseResponseReader.ReadList<CustomCareerRow>(result.RootElement);
    }

    public async Task<List<CustomCareerRow>> GetActiveAsync(Guid candidateId, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"aday_ozel_meslek_taslaklari?aday_id=eq.{candidateId:D}&durum=in.(processing,draft,confirmed)&select={Columns}", null, token, cancellationToken);
        return SupabaseResponseReader.ReadList<CustomCareerRow>(result.RootElement);
    }

    public async Task<CustomCareerRow?> GetAsync(Guid candidateId, Guid id, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"aday_ozel_meslek_taslaklari?aday_id=eq.{candidateId:D}&id=eq.{id:D}&select={Columns}", null, token, cancellationToken);
        return SupabaseResponseReader.ReadSingle<CustomCareerRow>(result.RootElement);
    }

    public async Task<CustomCareerRow?> CreateAsync(Guid candidateId, string title, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Post, $"aday_ozel_meslek_taslaklari?select={Columns}", new { aday_id = candidateId, meslek_adi = title }, token, cancellationToken, databaseErrors: CreateErrors);
        return SupabaseResponseReader.ReadSingle<CustomCareerRow>(result.RootElement);
    }

    public async Task<CustomCareerRow?> UpdateAsync(Guid candidateId, Guid id, CustomCareerUpdateValues values, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Patch, $"aday_ozel_meslek_taslaklari?aday_id=eq.{candidateId:D}&id=eq.{id:D}&select={Columns}", values, token, cancellationToken);
        return SupabaseResponseReader.ReadSingle<CustomCareerRow>(result.RootElement);
    }
}

public class CustomCareerRow
{
    [JsonPropertyName("id")] public Guid Id { get; set; }
    [JsonPropertyName("meslek_adi")] public string Title { get; set; } = string.Empty;
    [JsonPropertyName("durum")] public string Status { get; set; } = string.Empty;
    [JsonPropertyName("oneriler")] public List<CustomCareerSkill> SuggestedSkills { get; set; } = new();
    [JsonPropertyName("onaylananlar")] public List<CustomCareerSkill> ConfirmedSkills { get; set; } = new();
}
