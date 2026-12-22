using CareerPath.Api.Enums;
using CareerPath.Api.Infrastructure.Supabase;

namespace CareerPath.Api.Repositories.Role;

public class RoleRepository
{
private readonly SupabaseRestClient client;
    public RoleRepository(SupabaseRestClient client)
    {
        this.client = client;
    }

    public async Task<bool> HasRoleAsync(Guid userId, AccountRole role, string token, CancellationToken cancellationToken)
    {
        using var result = await client.SendAsync(HttpMethod.Get, $"kullanici_roller?kullanici_id=eq.{userId:D}&select=roller(kod)", null, token, cancellationToken);
        return SupabaseResponseReader.ReadList<AssignmentRow>(result.RootElement).Any(row => row.Role?.Code == role.ToDatabaseCode());
    }

    private class AssignmentRow
    {
        [System.Text.Json.Serialization.JsonPropertyName("roller")] public RoleRow? Role { get; set; }
    }

    private class RoleRow
    {
        [System.Text.Json.Serialization.JsonPropertyName("kod")] public string? Code { get; set; }
    }
}
