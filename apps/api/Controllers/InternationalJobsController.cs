using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Services.InternationalJob;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/jobs/international")]
public sealed class InternationalJobsController(InternationalJobFeed feed) : ControllerBase
{
    /// <summary>
    /// Arbeitnow kaynaklı, İngilizce ve başka bir dil şartı olmayan ilanlar.
    /// page veya limit verilmezse eski istemciler için düz liste döner; verilirse
    /// { items, total, page, limit, hasMore } döner (limit 1-50, varsayılan 20).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] InternationalJobQuery query)
    {
        var jobs = await feed.GetAsync(HttpContext.RequestAborted);
        if (query.Page is null && query.Limit is null)
        {
            Response.Headers.CacheControl = "public, max-age=900";
            return Ok(InternationalJobPage.Filter(jobs, query));
        }
        var page = InternationalJobPage.Create(jobs, query);
        Response.Headers.CacheControl = "public, max-age=900";
        return Ok(page);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<InternationalJobResponse>> Get(string id)
    {
        var job = (await feed.GetAsync(HttpContext.RequestAborted)).FirstOrDefault(item => item.Id == id);
        return job is null ? throw new ApiException(ErrorCodes.JobNotFound) : job;
    }
}
