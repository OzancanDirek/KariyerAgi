using CareerPath.Api.Dtos.LearningResource;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.LearningResource;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Security;
using CareerPath.Api.Mappers;
using CareerPath.Api.Services.Skill;
using CareerPath.Api.Utils;
using CareerPath.Api.Validation;

namespace CareerPath.Api.Services.LearningResource;

public class LearningResourceServiceImpl : ILearningResourceService
{
    private readonly LearningResourceRepository repository;
    private readonly SkillRepository skills;
    private readonly CurrentUserContextProvider currentUser;
    private readonly SkillNameCatalog names;
    private readonly SkillGuideCatalog guides;

    public LearningResourceServiceImpl(LearningResourceRepository repository, SkillRepository skills, CurrentUserContextProvider currentUser, SkillNameCatalog names, SkillGuideCatalog guides)
    {
        this.names = names;
        this.guides = guides;
        this.repository = repository;
        this.skills = skills;
        this.currentUser = currentUser;
    }

    public async Task<List<LearningResourceResponse>> ListAsync()
    {
        var identity = await currentUser.ResolveAsync();
        var rows = await repository.ListAsync(false, identity.AccessToken, currentUser.CancellationToken);
        return rows.Select(LearningResourceMapper.ToResponse).ToList();
    }

    /// <summary>Beceri kimliğiyle veya (kişiye özel mesleklerde) adıyla sorulur; ad katalogdaki beceriye bağlanmaya çalışılır.</summary>
    public async Task<SkillLearningResponse> GetSkillAsync(Guid? skillId, string? name)
    {
        var written = TextSanitizer.Clean(name).Trim();
        if (skillId is null && written.Length is < 1 or > 80) throw new ApiException(ErrorCodes.SkillNotFound);

        var identity = await currentUser.ResolveAsync();
        SkillRepository.SkillRow? skill;
        if (skillId.HasValue)
        {
            skill = await skills.GetSkillAsync(skillId.Value, identity.AccessToken, currentUser.CancellationToken);
            if (skill is null) throw new ApiException(ErrorCodes.SkillNotFound);
        }
        else
        {
            var catalogTask = skills.GetCatalogAsync(identity.AccessToken, currentUser.CancellationToken);
            var aliasTask = skills.GetAliasesAsync(identity.AccessToken, currentUser.CancellationToken);
            await Task.WhenAll(catalogTask, aliasTask);
            skill = names.Find(written, await catalogTask, await aliasTask);
        }

        var title = skill?.Name ?? skill?.EnglishName ?? written;
        var english = skill is null ? null : names.English(skill.Name, skill.EnglishName);
        var guide = guides.For(title);
        var resources = skill is null ? [] : await repository.ListForSkillAsync(skill.Id, identity.AccessToken, currentUser.CancellationToken);
        return new SkillLearningResponse
        {
            SkillId = skill?.Id,
            Name = title,
            NameEn = english,
            Topics = guide.Topics.Select(topic => new SkillTopicResponse
            {
                Tr = topic.Tr,
                En = topic.En,
                VideoUrlTr = SkillGuideCatalog.VideoSearch($"{title} {topic.Tr}"),
                VideoUrlEn = SkillGuideCatalog.VideoSearch($"{english ?? title} {topic.En}")
            }).ToList(),
            Exercise = guide.Exercise,
            Resources = resources.Select(LearningResourceMapper.ToResponse).ToList(),
            Searches = SkillGuideCatalog.Searches(title, english)
        };
    }

    public async Task<List<LearningResourceResponse>> ListForManagementAsync()
    {
        var identity = await RequireAdministratorAsync();
        var rows = await repository.ListAsync(true, identity.AccessToken, currentUser.CancellationToken);
        return rows.Select(LearningResourceMapper.ToResponse).ToList();
    }

    public async Task<List<LearningResourceSkillOption>> ListSkillsAsync()
    {
        var identity = await RequireAdministratorAsync();
        var catalog = await skills.GetCatalogAsync(identity.AccessToken, currentUser.CancellationToken);
        return catalog.Where(skill => !string.IsNullOrWhiteSpace(skill.Name))
            .Select(skill => new LearningResourceSkillOption(skill.Id, skill.Name!))
            .OrderBy(skill => skill.Name, StringComparer.Create(new System.Globalization.CultureInfo("tr-TR"), true)).ToList();
    }

    public async Task<LearningResourceResponse> CreateAsync(SaveLearningResourceRequest request)
    {
        return await SaveAsync(null, request);
    }

    public async Task<LearningResourceResponse> UpdateAsync(Guid id, SaveLearningResourceRequest request)
    {
        if (id == Guid.Empty)
        {
            throw new ApiException(ErrorCodes.Validation);
        }
        return await SaveAsync(id, request);
    }

    private async Task<LearningResourceResponse> SaveAsync(Guid? id, SaveLearningResourceRequest request)
    {
        var identity = await RequireAdministratorAsync();
        var values = LearningResourceValidator.Normalize(request);

        if (await skills.GetSkillAsync(request.SkillId, identity.AccessToken, currentUser.CancellationToken) is null)
        {
            throw new ApiException(ErrorCodes.SkillNotFound);
        }

        var saved = await repository.SaveAsync(id, values, identity.AccessToken, currentUser.CancellationToken);
        if (saved is null)
        {
            throw new ApiException(ErrorCodes.LearningResourceNotFound);
        }
        return LearningResourceMapper.ToResponse(saved);
    }

    private async Task<CurrentUserContext> RequireAdministratorAsync()
    {
        var identity = await currentUser.ResolveAsync();
        if (!await repository.IsAdministratorAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken))
        {
            throw new ApiException(ErrorCodes.LearningResourceForbidden);
        }
        return identity;
    }

}
