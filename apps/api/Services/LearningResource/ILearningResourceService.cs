using CareerPath.Api.Dtos.LearningResource;

namespace CareerPath.Api.Services.LearningResource;

public interface ILearningResourceService
{
    Task<List<LearningResourceResponse>> ListAsync();
    Task<SkillLearningResponse> GetSkillAsync(Guid? skillId, string? name);
    Task<List<LearningResourceResponse>> ListForManagementAsync();
    Task<List<LearningResourceSkillOption>> ListSkillsAsync();
    Task<LearningResourceResponse> CreateAsync(SaveLearningResourceRequest request);
    Task<LearningResourceResponse> UpdateAsync(Guid id, SaveLearningResourceRequest request);
}
