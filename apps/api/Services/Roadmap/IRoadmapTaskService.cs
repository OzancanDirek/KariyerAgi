using CareerPath.Api.Dtos.Roadmap;

namespace CareerPath.Api.Services.Roadmap;

public interface IRoadmapTaskService
{
    Task<List<RoadmapTaskResponse>> GetTasksAsync(Guid roleId, string? language = null);
    Task<List<RoadmapTaskResponse>> CreatePlanAsync(Guid roleId, CreateRoadmapPlanRequest request);
    Task<ReadyPlanOfferResponse> GetReadyPlanAsync(Guid roleId);
    Task<List<RoadmapTaskResponse>> CreateReadyPlanAsync(Guid roleId, string? language);
    Task SetCompletedAsync(Guid roleId, Guid taskId, bool completed);
    Task DeleteTaskAsync(Guid roleId, Guid taskId);
}
