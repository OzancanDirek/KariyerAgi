using System.Text.Json;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Supabase;

namespace CareerPath.Api.Repositories.Interview;

public sealed class InterviewQuotaRepository(SupabaseRestClient client)
{
    public async Task<Guid> ReserveAsync(string token, CancellationToken cancellationToken)
    {
        using var response = await client.SendAsync(HttpMethod.Post, "rpc/mulakat_hakki_ayir", new { }, token, cancellationToken);
        var root = response.RootElement;
        var result = root.GetProperty("result").GetString();
        return result switch
        {
            "ok" => root.GetProperty("id").GetGuid(),
            "busy" => throw new ApiException(ErrorCodes.InterviewBusy),
            "daily_limit" => throw new ApiException(ErrorCodes.InterviewDailyLimit),
            _ => throw new ApiException(ErrorCodes.InterviewFailed)
        };
    }

    public async Task FinishAsync(Guid reservationId, string token)
    {
        using var response = await client.SendAsync(HttpMethod.Post, "rpc/mulakat_hakki_bitir",
            new { p_id = reservationId }, token, CancellationToken.None);
    }
}
