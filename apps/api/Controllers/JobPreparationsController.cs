using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Repositories.JobPreparation;
using CareerPath.Api.Security;
using CareerPath.Api.Validation;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

/// <summary>"İlana hazırlan" adımları. Yalnız aday hesabı kullanır, herkes yalnız kendi kaydını görür.</summary>
[ApiController]
[Route("api/job-preparations")]
public sealed class JobPreparationsController(JobPreparationRepository repository, CurrentUserContextProvider currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<JobPreparationResponse>>> List()
    {
        var user = await currentUser.ResolveAsync();
        return (await repository.ListAsync(user.UserId, user.AccessToken, HttpContext.RequestAborted)).Select(row => row.ToResponse()).ToList();
    }

    /// <summary>Kayıt yoksa bütün adımlar false döner.</summary>
    [HttpGet("{jobId}")]
    public async Task<ActionResult<JobPreparationResponse>> Get(string jobId)
    {
        var id = JobPreparationValidator.JobId(jobId);
        var user = await currentUser.ResolveAsync();
        var row = await repository.GetAsync(user.UserId, id, user.AccessToken, HttpContext.RequestAborted);
        return row?.ToResponse() ?? new JobPreparationResponse(id, false, null, false, false, false, null);
    }

    [HttpPut("{jobId}")]
    public async Task<ActionResult<JobPreparationResponse>> Save(string jobId, JobPreparationRequest request)
    {
        var id = JobPreparationValidator.JobId(jobId);
        var values = JobPreparationValidator.Normalize(id, request);
        var user = await currentUser.ResolveAsync();
        return (await repository.SaveAsync(id, values, user.AccessToken, HttpContext.RequestAborted)).ToResponse();
    }
}
