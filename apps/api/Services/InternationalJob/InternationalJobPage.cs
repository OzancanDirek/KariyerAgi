using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.InternationalJob;

public sealed class InternationalJobQuery
{
    public int? Page { get; set; }
    public int? Limit { get; set; }
    public string? Search { get; set; }
    public string? WorkModel { get; set; }
    public string? EmploymentType { get; set; }
    public bool? EntryLevel { get; set; }
}

public sealed record InternationalJobPage(IReadOnlyList<InternationalJobResponse> Items, int Total, int Page, int Limit, bool HasMore)
{
    private const int DefaultLimit = 20;
    private const int MaxLimit = 50;

    public static InternationalJobPage Create(IReadOnlyList<InternationalJobResponse> jobs, InternationalJobQuery query)
    {
        var page = query.Page ?? 1;
        var limit = query.Limit ?? DefaultLimit;
        if (page is < 1 or > 10000 || limit is < 1 or > MaxLimit) throw new ApiException(ErrorCodes.Validation);
        var list = Filter(jobs, query);
        var items = list.Skip((page - 1) * limit).Take(limit).ToList();
        return new InternationalJobPage(items, list.Count, page, limit, page * limit < list.Count);
    }

    public static IReadOnlyList<InternationalJobResponse> Filter(IReadOnlyList<InternationalJobResponse> jobs, InternationalJobQuery query)
    {
        var search = SkillTextMatcher.Fold(query.Search);
        return jobs.Where(job => (search.Length == 0 || SkillTextMatcher.Fold($"{job.Title} {job.CompanyName} {job.Location}").Contains(search, StringComparison.Ordinal))
            && (string.IsNullOrEmpty(query.WorkModel) || job.WorkModel == query.WorkModel)
            && (string.IsNullOrEmpty(query.EmploymentType) || job.EmploymentType == query.EmploymentType)
            && (query.EntryLevel != true || job.IsEntryLevel)).ToList();
    }
}
