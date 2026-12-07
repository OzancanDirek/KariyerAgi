using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using CareerPath.Api.Services.CareerProfile;
using CareerPath.Api.Services.Job;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Services.Skill;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Security;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
[Route("api/jobs/matches")]
public sealed class JobRecommendationsController(
    IJobService jobs,
    ICareerProfileService profiles,
    ISkillService skills,
    IRoadmapService roadmaps,
    SkillRepository catalog,
    CurrentUserContextProvider currentUser) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List()
    {
        var jobsTask = jobs.GetPublishedJobsAsync();
        var profileTask = profiles.GetCareerProfileAsync();
        var skillTask = skills.GetSkillMapAsync();
        var roadmapTask = roadmaps.GetRoadmapAsync(null);
        var identity = await currentUser.ResolveAsync();
        var catalogTask = catalog.GetCatalogAsync(identity.AccessToken, HttpContext.RequestAborted);
        await Task.WhenAll(jobsTask, profileTask, skillTask, roadmapTask, catalogTask);

        var profile = await profileTask;
        var map = await skillTask;
        var roadmap = await roadmapTask;
        var saved = map.Skills.Where(skill => skill.Selected).ToList();
        var missing = roadmap.Skills.Where(skill => !skill.Selected).ToList();
        var englishNames = (await catalogTask).ToDictionary(item => item.Id, item => item.EnglishName);
        bool MentionsSkill(string content, Guid id, string name) => Mentions(content, name) ||
            englishNames.TryGetValue(id, out var englishName) && Mentions(content, englishName);
        var results = (await jobsTask).Select(job =>
        {
            var content = job.Title + " " + job.Description;
            var matchedSkills = saved.Where(skill => MentionsSkill(content, skill.Id, skill.Name)).Select(skill => skill.Name).Distinct().ToList();
            var missingSkills = missing.Where(skill => MentionsSkill(content, skill.Id, skill.Name)).Select(skill => skill.Name).Distinct().ToList();
            var targetRoleMatch = Mentions(job.Title, profile.TargetTitle);
            var workModelMatch = profile.WorkModels.Contains(job.WorkModel);
            var locationMatch = profile.PreferredLocations.Any(location => Mentions(job.Location, location));
            return new { jobId = job.Id, matchedSkills, missingSkills, targetRoleMatch, workModelMatch,
                locationMatch, matchedCount = matchedSkills.Count };
        }).OrderByDescending(item => item.matchedCount).ToList();
        return Ok(results);
    }

    private static bool Mentions(string? source, string? phrase)
    {
        if (string.IsNullOrWhiteSpace(source) || string.IsNullOrWhiteSpace(phrase)) return false;
        var term = phrase.Trim().Normalize(NormalizationForm.FormKC).ToLower(CultureInfo.GetCultureInfo("tr-TR"));
        if (term.Length < 3) return false;
        return Regex.IsMatch(source.Normalize(NormalizationForm.FormKC).ToLower(CultureInfo.GetCultureInfo("tr-TR")),
            $@"(?<![\p{{L}}\p{{N}}]){Regex.Escape(term)}(?![\p{{L}}\p{{N}}])",
            RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));
    }
}
