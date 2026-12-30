using CareerPath.Api.Mappers;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Security;
using CareerPath.Api.Services.CareerProfile;
using CareerPath.Api.Services.InternationalJob;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.Job;

public sealed record JobSkillMatch(string JobId, List<string> MatchedSkills, List<string> MissingSkills,
    bool TargetRoleMatch, bool WorkModelMatch, bool LocationMatch, int MatchedCount);

/// <summary>İlan ile aday becerilerinin tek karşılaştırma yeri. Web ve mobil kendi hesabını yapmaz, bu sonucu gösterir.</summary>
public sealed class JobSkillMatchService(
    IJobService jobs, InternationalJobFeed feed, ICareerProfileService profiles, IRoadmapService roadmaps,
    SkillRepository skills, SkillNameCatalog names, CurrentUserContextProvider currentUser)
{
    private sealed record Posting(string Id, string Title, string Description, string? Location, string? WorkModel);
    public sealed record SkillTerms(string Name, string[] Terms, bool Owned, bool InRoadmap);

    public async Task<List<JobSkillMatch>> MatchLocalAsync(Guid? roleId = null)
    {
        var jobsTask = jobs.GetPublishedJobsAsync();
        return await MatchAsync((await jobsTask).Select(job => new Posting(job.Id.ToString("D"), job.Title, job.Description, job.Location, job.WorkModel)), roleId);
    }

    public async Task<List<JobSkillMatch>> MatchInternationalAsync(Guid? roleId = null)
    {
        await currentUser.ResolveAsync();
        var list = await feed.GetAsync(currentUser.CancellationToken);
        return await MatchAsync(list.Select(job => new Posting(job.Id, job.Title, job.Description, job.Location, job.WorkModel)), roleId);
    }

    private async Task<List<JobSkillMatch>> MatchAsync(IEnumerable<Posting> postings, Guid? roleId)
    {
        var identity = await currentUser.ResolveAsync();
        var profileTask = profiles.GetCareerProfileAsync();
        var roadmapTask = roadmaps.GetRoadmapAsync(roleId);
        var dataTask = skills.GetSkillMapDataAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        await Task.WhenAll(profileTask, roadmapTask, dataTask);
        var profile = await profileTask;
        var data = await dataTask;
        var english = data.Skills.ToDictionary(row => row.Id, row => row.EnglishName);
        var aliases = data.Aliases.ToLookup(row => row.SkillId, row => row.Name);
        var map = SkillMapper.BuildSkillMap(data).Skills;
        var wanted = (await roadmapTask).Skills;
        var wantedNames = wanted.Select(skill => SkillTextMatcher.Fold(skill.Name)).ToHashSet(StringComparer.Ordinal);
        var known = map.Select(skill => new SkillTerms(skill.Name, names.Terms(skill.Name, english.GetValueOrDefault(skill.Id), aliases[skill.Id]),
            skill.Selected, wantedNames.Contains(SkillTextMatcher.Fold(skill.Name)))).ToList();
        // Kişisel mesleğin katalogda olmayan becerileri de aranır.
        var mapNames = map.Select(skill => SkillTextMatcher.Fold(skill.Name)).ToHashSet(StringComparer.Ordinal);
        known.AddRange(wanted.Where(skill => !mapNames.Contains(SkillTextMatcher.Fold(skill.Name)))
            .Select(skill => new SkillTerms(skill.Name, names.Terms(skill.Name), skill.Selected, true)));

        return postings.Select(job =>
        {
            var (matched, missing) = Compare(job.Title + "\n" + job.Description, known);
            return new JobSkillMatch(job.Id, matched, missing, SkillTextMatcher.Mentions(job.Title, profile.TargetTitle),
                job.WorkModel is not null && profile.WorkModels.Contains(job.WorkModel),
                profile.PreferredLocations.Any(location => SkillTextMatcher.Mentions(job.Location, location)), matched.Count);
        }).OrderByDescending(item => item.MatchedCount).ToList();
    }

    /// <summary>Eksiklerde önce adayın hedef mesleğinin istediği beceriler gelir.</summary>
    public static (List<string> Matched, List<string> Missing) Compare(string text, IReadOnlyList<SkillTerms> known)
    {
        var source = SkillTextMatcher.Fold(text);
        var found = known.Where(skill => skill.Terms.Any(term => SkillTextMatcher.ContainsTerm(source, term))).ToList();
        var matched = found.Where(skill => skill.Owned).Select(skill => skill.Name).DistinctBy(SkillTextMatcher.Fold).ToList();
        var owned = matched.Select(SkillTextMatcher.Fold).ToHashSet(StringComparer.Ordinal);
        var missing = found.Where(skill => !skill.Owned && !owned.Contains(SkillTextMatcher.Fold(skill.Name)))
            .OrderByDescending(skill => skill.InRoadmap).Select(skill => skill.Name).DistinctBy(SkillTextMatcher.Fold).ToList();
        return (matched, missing);
    }
}
