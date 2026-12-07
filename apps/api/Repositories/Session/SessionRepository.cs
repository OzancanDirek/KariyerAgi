using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Dtos;
using CareerPath.Api.Security;
using CareerPath.Api.Repositories.Profile;
using CareerPath.Api.Repositories.AccountClosure;
using CareerPath.Api.Exceptions;

namespace CareerPath.Api.Repositories.Session;

public class SessionRepository
{
    private readonly SupabaseAuthClient client;
    private readonly SupabaseRestClient restClient;
    private readonly ProfileRepository profiles;
    private readonly AccountClosureRepository accountClosure;

    public SessionRepository(SupabaseAuthClient client, SupabaseRestClient restClient, ProfileRepository profiles, AccountClosureRepository accountClosure)
    {
        this.client = client;
        this.restClient = restClient;
        this.profiles = profiles;
        this.accountClosure = accountClosure;
    }

    public async Task<AuthSession> RefreshAsync(string refreshToken, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Post, "token?grant_type=refresh_token", new { refresh_token = refreshToken }, null, cancellationToken);
        var session = SupabaseSessionMapper.ReadSession(result.RootElement);
        if (!await accountClosure.IsOpenAsync(session.AccessToken, cancellationToken))
        {
            throw new ApiException(ErrorCodes.AccountClosed);
        }
        return session;
    }

    public async Task<AuthUser> GetUserAsync(string accessToken, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, "user", null, accessToken, cancellationToken);
        var user = SupabaseSessionMapper.ReadUser(result.RootElement);
        if (!await accountClosure.IsOpenAsync(accessToken, cancellationToken))
        {
            throw new ApiException(ErrorCodes.AccountClosed);
        }
        using var roles = await restClient.SendAsync(HttpMethod.Get, $"kullanici_roller?kullanici_id=eq.{user.Id}&select=roller(kod)", null, accessToken, cancellationToken);
        var assignments = System.Text.Json.JsonSerializer.Deserialize<List<UserRoleRow>>(roles.RootElement.GetRawText());
        user.Role = assignments?.Select(item => item.Role?.Code)
            .OrderBy(code => code switch { "yonetici" => 0, "isveren" => 1, "aday" => 2, _ => 3 })
            .FirstOrDefault();
        if (Guid.TryParse(user.Id, out var userId))
        {
            var profile = await profiles.GetByIdAsync(userId, accessToken, cancellationToken);
            user.FirstName = profile?.FirstName;
            user.LastName = profile?.LastName;
        }
        return user;
    }

    private class UserRoleRow
    {
        [System.Text.Json.Serialization.JsonPropertyName("roller")] public RoleRow? Role { get; set; }
    }

    private class RoleRow
    {
        [System.Text.Json.Serialization.JsonPropertyName("kod")] public string? Code { get; set; }
    }
}
