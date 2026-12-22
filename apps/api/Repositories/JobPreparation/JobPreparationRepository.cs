using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Supabase;

namespace CareerPath.Api.Repositories.JobPreparation;

public sealed class JobPreparationRepository(SupabaseRestClient client)
{
    private const string Columns = "ilan_kimligi,beceri_tamam,ogrenilen_beceri,cv_hazir,prova_yapildi,basvuruldu,guncelleme_tarihi";

    public async Task<List<JobPreparationRow>> ListAsync(Guid userId, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"ilan_hazirliklari?kullanici_id=eq.{userId:D}&select={Columns}&order=guncelleme_tarihi.desc&limit=500", null, token, cancellationToken);
        return SupabaseResponseReader.ReadList<JobPreparationRow>(result.RootElement);
    }

    public async Task<JobPreparationRow?> GetAsync(Guid userId, string jobId, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"ilan_hazirliklari?kullanici_id=eq.{userId:D}&ilan_kimligi=eq.{Uri.EscapeDataString(jobId)}&select={Columns}", null, token, cancellationToken);
        return SupabaseResponseReader.ReadList<JobPreparationRow>(result.RootElement).FirstOrDefault();
    }

    public async Task<JobPreparationRow> SaveAsync(string jobId, JobPreparationRequest request, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Post, "rpc/ilan_hazirligi_kaydet",
            new { p_ilan = jobId, p_beceri = request.Skill, p_ogrenilen = request.Learned, p_cv = request.Cv, p_prova = request.Practice, p_basvuruldu = request.Applied },
            token, cancellationToken);
        return SupabaseResponseReader.ReadList<JobPreparationRow>(result.RootElement).FirstOrDefault()
            ?? throw new ApiException(ErrorCodes.ProfileServiceFailed);
    }
}
