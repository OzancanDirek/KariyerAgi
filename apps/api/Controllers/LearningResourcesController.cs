using CareerPath.Api.Dtos.LearningResource;
using CareerPath.Api.Services.LearningResource;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/learning-resources")]
public class LearningResourcesController : ControllerBase
{
    private readonly ILearningResourceService resources;

    public LearningResourcesController(ILearningResourceService resources)
    {
        this.resources = resources;
    }

    [HttpGet]
    public async Task<ActionResult<List<LearningResourceResponse>>> List()
    {
        return await resources.ListAsync();
    }

    /// <summary>Tek becerinin öğrenme sayfası: konular, uygulama, incelenmiş kaynaklar ve hazır aramalar.</summary>
    [HttpGet("skill")]
    public async Task<ActionResult<SkillLearningResponse>> Skill([FromQuery] Guid? skillId, [FromQuery] string? name)
    {
        return await resources.GetSkillAsync(skillId, name);
    }

    [HttpGet("manage")]
    public async Task<ActionResult<List<LearningResourceResponse>>> ListForManagement()
    {
        return await resources.ListForManagementAsync();
    }

    [HttpGet("manage/skills")]
    public async Task<ActionResult<List<LearningResourceSkillOption>>> ListSkills()
    {
        return await resources.ListSkillsAsync();
    }

    [HttpPost]
    public async Task<ActionResult<LearningResourceResponse>> Create(SaveLearningResourceRequest request)
    {
        return await resources.CreateAsync(request);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<LearningResourceResponse>> Update(Guid id, SaveLearningResourceRequest request)
    {
        return await resources.UpdateAsync(id, request);
    }
}
