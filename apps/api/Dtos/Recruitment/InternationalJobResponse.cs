namespace CareerPath.Api.Dtos.Recruitment;

public sealed record InternationalJobResponse(
    string Id,
    string Title,
    string CompanyName,
    string? Location,
    string WorkModel,
    string EmploymentType,
    string Description,
    IReadOnlyList<string> Tags,
    DateTimeOffset? PostedAt,
    string ApplyUrl,
    bool IsEntryLevel,
    string Source,
    string SourceUrl);
