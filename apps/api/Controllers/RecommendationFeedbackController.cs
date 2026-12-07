using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Security;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/recommendation-feedback")]
public sealed class RecommendationFeedbackController(CurrentUserContextProvider currentUser, SupabaseRestClient client) : ControllerBase
{
    public sealed record FeedbackRequest(string? Type, Guid TargetId, bool? Useful);

    [HttpPut]
    public async Task<IActionResult> Save(FeedbackRequest request)
    {
        if (request.Type is not ("meslek" or "ilan") || request.TargetId == Guid.Empty)
            throw new ApiException(ErrorCodes.Validation);

        var identity = await currentUser.ResolveAsync();
        using var result = await client.SendAsync(HttpMethod.Post, "rpc/oneri_geri_bildirimi_kaydet",
            new { p_type = request.Type, p_target_id = request.TargetId, p_useful = request.Useful },
            identity.AccessToken, HttpContext.RequestAborted);
        return NoContent();
    }
}
