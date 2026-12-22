using CareerPath.Api.Services.Job;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
public sealed class JobRecommendationsController(JobSkillMatchService matches) : ControllerBase
{
    /// <summary>roleId verilmezse adayın hedef mesleği kullanılır; yalnız eksik becerilerin sırasını ve kişisel meslek becerilerini etkiler.</summary>
    [HttpGet("api/jobs/matches")]
    public async Task<ActionResult<List<JobSkillMatch>>> List([FromQuery] Guid? roleId) => await matches.MatchLocalAsync(roleId);

    /// <summary>Yurt dışı ilanları için aynı karşılaştırma. jobId alanı "arbeitnow:..." biçimindedir.</summary>
    [HttpGet("api/jobs/international/matches")]
    public async Task<ActionResult<List<JobSkillMatch>>> ListInternational([FromQuery] Guid? roleId) => await matches.MatchInternationalAsync(roleId);
}
