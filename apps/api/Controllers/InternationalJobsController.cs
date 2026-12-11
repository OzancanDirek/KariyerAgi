using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Services.InternationalJob;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/jobs/international")]
public sealed class InternationalJobsController(InternationalJobFeed feed) : ControllerBase
{
    /// <summary>Arbeitnow kaynaklı, İngilizce ve Almanca şartı olmayan ilanlar. Eşleştirme istemcide yapılır.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<InternationalJobResponse>>> List()
    {
        Response.Headers.CacheControl = "public, max-age=900";
        return Ok(await feed.GetAsync(HttpContext.RequestAborted));
    }
}
