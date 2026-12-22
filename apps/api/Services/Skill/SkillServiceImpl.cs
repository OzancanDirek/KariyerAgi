using CareerPath.Api.Dtos.Skill;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Security;
using CareerPath.Api.Mappers;
using CareerPath.Api.Infrastructure.Supabase;
using System.Text.Json;
using CareerPath.Api.Services.Quiz;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Services.Skill;

public class SkillServiceImpl : ISkillService
{
    private readonly SkillRepository repository;
    private readonly CurrentUserContextProvider currentUser;
    private readonly SupabaseRestClient client;
    private readonly QuizBankStore quizStore;
    private readonly SkillNameCatalog names;

    public SkillServiceImpl(SkillRepository repository, CurrentUserContextProvider currentUser, SupabaseRestClient client, QuizBankStore quizStore, SkillNameCatalog names)
    {
        this.repository = repository;
        this.currentUser = currentUser;
        this.client = client;
        this.quizStore = quizStore;
        this.names = names;
    }

    public async Task<SkillMapResponse> GetSkillMapAsync()
    {
        var identity = await currentUser.ResolveAsync();
        var data = await repository.GetSkillMapDataAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        return SkillMapper.BuildSkillMap(data);
    }

    public async Task AddSkillAsync(Guid skillId)
    {
        if (skillId == Guid.Empty)
        {
            throw new ApiException(ErrorCodes.SkillNotFound);
        }

        var identity = await currentUser.ResolveAsync();
        var selected = await repository.GetSelectionsAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        if (selected.Any(item => item.SkillId == skillId && !item.IsDeleted))
        {
            return;
        }

        var catalog = await repository.GetCatalogAsync(identity.AccessToken, currentUser.CancellationToken);
        var skill = catalog.FirstOrDefault(item => item.Id == skillId);
        if (skill is null) throw new ApiException(ErrorCodes.SkillNotFound);
        if (HasBank(skill.Name))
        {
            using var passed = await client.SendAsync(HttpMethod.Get,
                $"dogrulanmis_quiz_sonuclari?beceri_id=eq.{skillId:D}&sinav_turu=eq.skill_gate&gecti_mi=eq.true&select=id&limit=1",
                null, identity.AccessToken, currentUser.CancellationToken);
            if (passed.RootElement.GetArrayLength() == 0) throw new ApiException(ErrorCodes.SkillQuizRequired);
        }

        if (!await repository.SkillExistsAsync(skillId, identity.AccessToken, currentUser.CancellationToken) ||
            !await repository.AddSkillAsync(identity.UserId, skillId, identity.AccessToken, currentUser.CancellationToken))
        {
            throw new ApiException(ErrorCodes.SkillNotFound);
        }
    }

    public async Task AddCustomSkillAsync(string? name, Guid? categoryId)
    {
        var normalized = NormalizeName(name);
        var identity = await currentUser.ResolveAsync();
        var catalog = await repository.GetCatalogAsync(identity.AccessToken, currentUser.CancellationToken);
        // İngilizce ad, eş anlamlı, boşluk veya harf farkı test şartını atlatamaz: katalogdaki beceriye yönlendirilir.
        var match = names.Find(normalized, catalog, await repository.GetAliasesAsync(identity.AccessToken, currentUser.CancellationToken));
        if (match is not null)
        {
            await AddSkillAsync(match.Id);
            return;
        }

        if (!categoryId.HasValue || categoryId.Value == Guid.Empty ||
            !await repository.CategoryExistsAsync(categoryId.Value, identity.AccessToken, currentUser.CancellationToken))
        {
            throw new ApiException(ErrorCodes.Validation);
        }

        var selected = await repository.GetSelectionsAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        if (selected.Any(item => !item.IsDeleted && SkillTextMatcher.Same(item.CustomName, normalized)))
        {
            return;
        }

        if (!await repository.AddCustomSkillAsync(identity.UserId, normalized, categoryId.Value, identity.AccessToken, currentUser.CancellationToken))
        {
            throw new ApiException(ErrorCodes.SkillNotFound);
        }
    }

    public async Task RemoveSkillAsync(Guid selectionId)
    {
        var identity = await currentUser.ResolveAsync();
        if (!await repository.RemoveSkillAsync(identity.UserId, selectionId, identity.AccessToken, currentUser.CancellationToken))
        {
            throw new ApiException(ErrorCodes.SkillNotFound);
        }
    }

    public async Task DismissSkillAsync(DismissSkillRequest request)
    {
        var hasSkillId = request.SkillId.HasValue && request.SkillId.Value != Guid.Empty;
        var hasName = !string.IsNullOrWhiteSpace(request.Name);
        if (request.SkillId == Guid.Empty || hasSkillId == hasName)
        {
            throw new ApiException(ErrorCodes.Validation);
        }

        var name = request.Name is null ? null : NormalizeName(request.Name);
        var identity = await currentUser.ResolveAsync();
        var selected = await repository.GetSelectionsAsync(identity.UserId, identity.AccessToken, currentUser.CancellationToken);
        if (selected.Any(item => item.IsDeleted && item.IsDismissed && (request.SkillId.HasValue ? item.SkillId == request.SkillId : string.Equals(item.CustomName, name, StringComparison.OrdinalIgnoreCase))))
        {
            return;
        }

        await repository.DismissSkillAsync(identity.UserId, request.SkillId, name, identity.AccessToken, currentUser.CancellationToken);
    }

    private static string NormalizeName(string? name)
    {
        var normalized = string.Join(' ', TextSanitizer.Clean(name).Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
        if (normalized.Length is 0 or > 80 || !normalized.Any(char.IsLetter))
        {
            throw new ApiException(ErrorCodes.SkillNameInvalid);
        }

        return normalized;
    }

    private bool HasBank(string? name)
    {
        foreach (var id in quizStore.Ids())
        {
            if (quizStore.Read(id)?["published"]?.GetValue<bool>() == false) continue;
            using var bank = quizStore.ReadDocument(id)!;
            if (SkillTextMatcher.Same(bank.RootElement.GetProperty("skillName").GetString(), name))
                return true;
        }
        return false;
    }
}
