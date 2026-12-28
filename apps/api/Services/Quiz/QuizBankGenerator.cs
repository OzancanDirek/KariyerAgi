using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Security;
using CareerPath.Api.Services.Roadmap;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.Quiz;

/// <summary>
/// Hazır testi olmayan beceri için bir kez test üretir. Test beceriye bağlı ve kalıcıdır: aynı beceriyi isteyen
/// herkes aynı testi görür. Yönetici yayınlayana kadar yalnız alıştırmadır; beceri veya hafta şartı oluşturmaz.
/// </summary>
public sealed class QuizBankGenerator(QuizBankStore store, GeminiQuizWriter writer, SkillRepository skills, SkillNameCatalog names,
    IRoadmapService roadmaps, SupabaseRestClient client, CurrentUserContextProvider currentUser, ILogger<QuizBankGenerator> logger)
{
    private static readonly string[] Focuses =
    [
        "Section 1: core concepts and vocabulary of the skill",
        "Section 2: applying the skill correctly in realistic work situations and avoiding common mistakes"
    ];

    public async Task<QuizBankStore.BankInfo> GenerateAsync(Guid skillId, Guid? roleId)
    {
        var identity = await currentUser.ResolveAsync();
        var token = identity.AccessToken;
        var skill = await skills.GetSkillAsync(skillId, token, currentUser.CancellationToken);
        if (skill?.Name is null) throw new ApiException(ErrorCodes.SkillNotFound);
        var role = await EnsureRelevantAsync(identity.UserId, skillId, roleId, token);

        if (Existing(skill.Name) is { } ready) return ready;
        if (!writer.Configured) throw new ApiException(ErrorCodes.QuizGenerationFailed);

        // Hak ve sıra veritabanında ayrılır: aynı beceri için aynı anda ikinci bir üretim başlamaz.
        using var claim = await client.SendAsync(HttpMethod.Post, "rpc/beceri_testi_ayir", new { p_beceri_id = skillId, p_meslek_id = roleId }, token, currentUser.CancellationToken);
        switch (claim.RootElement.GetString())
        {
            case "ayrildi": break;
            case "hazir": return await RestoreAsync(skillId) ?? throw new ApiException(ErrorCodes.QuizGenerationFailed);
            case "hazirlaniyor": throw new ApiException(ErrorCodes.QuizBeingPrepared);
            case "sinir": throw new ApiException(ErrorCodes.QuizDailyLimit);
            default: throw new ApiException(ErrorCodes.QuizGenerationFailed);
        }

        try
        {
            var english = names.English(skill.Name, skill.EnglishName);
            var sections = await Task.WhenAll(Focuses.Select(focus => PrepareSectionAsync(skill.Name, english, role, focus)));
            var bank = QuizDraftBuilder.Build(skill.Name, english, sections, Random.Shared);
            if (bank is null)
            {
                logger.LogWarning("Test kalite denetiminden geçemedi. Beceri: {SkillId}, kalan soru: {Counts}", skillId, string.Join('+', sections.Select(item => item.Questions.Count)));
                throw new ApiException(ErrorCodes.QuizGenerationFailed);
            }
            var id = BankId(skill.Name, skillId);
            bank["id"] = id;
            using (await client.SendServerRequestAsync(HttpMethod.Post, "yapay_zeka_testleri?select=beceri_id",
                new { beceri_id = skillId, banka_kodu = id, banka = bank }, CancellationToken.None)) { }
            await FinishAsync(skillId, "tamamlandi");
            store.Save(id, bank);
            return store.List().First(item => item.Id == id);
        }
        catch (Exception exception)
        {
            try { await FinishAsync(skillId, "basarisiz"); }
            catch (Exception) { /* Ayrılan sıra birkaç dakika sonra kendiliğinden düşer. */ }
            if (exception is ApiException) throw;
            logger.LogWarning("Test üretimi başarısız. Beceri: {SkillId}, neden: {Reason}, durum: {Status}", skillId, exception.GetType().Name, (exception as HttpRequestException)?.StatusCode);
            throw new ApiException(ErrorCodes.QuizGenerationFailed);
        }
    }

    private async Task<(QuizSectionDraft Section, List<QuizQuestionDraft> Questions)> PrepareSectionAsync(string skill, string? english, string? role, string focus)
    {
        var section = await writer.WriteSectionAsync(skill, english, role, focus) ?? new QuizSectionDraft();
        var questions = QuizDraftBuilder.WellFormed(section.Questions);
        return (section, questions.Count == 0 ? questions : QuizDraftBuilder.Agreed(questions, await writer.SolveAsync(skill, questions)));
    }

    // Beceri ya seçilen mesleğin gereksinimidir ya da adayın kendi kaydettiği beceridir.
    private async Task<string?> EnsureRelevantAsync(Guid userId, Guid skillId, Guid? roleId, string token)
    {
        if (roleId.HasValue)
        {
            var map = await roadmaps.GetRoadmapAsync(roleId);
            if (map.Skills.Any(item => item.CatalogSkillId == skillId))
                return map.Roles.FirstOrDefault(item => item.Id == roleId)?.Name;
        }
        var selected = await skills.GetSelectionsAsync(userId, token, currentUser.CancellationToken);
        if (selected.Any(item => item.SkillId == skillId && !item.IsDeleted)) return null;
        throw new ApiException(ErrorCodes.QuizSkillNotEligible);
    }

    private QuizBankStore.BankInfo? Existing(string skillName)
    {
        var bank = store.List().Where(item => SkillTextMatcher.Same(item.SkillName, skillName)).OrderByDescending(item => item.Published).FirstOrDefault();
        if (bank is null || bank.Published || bank.Practice) return bank;
        throw new ApiException(ErrorCodes.QuizInReview);
    }

    // Test dosyası sunucudan silinmişse veritabanındaki kalıcı kopyadan geri yazılır.
    private async Task<QuizBankStore.BankInfo?> RestoreAsync(Guid skillId)
    {
        using var saved = await client.SendServerRequestAsync(HttpMethod.Get, $"yapay_zeka_testleri?beceri_id=eq.{skillId:D}&select=banka_kodu,banka", null, CancellationToken.None);
        if (saved.RootElement.GetArrayLength() == 0) return null;
        var id = saved.RootElement[0].GetProperty("banka_kodu").GetString()!;
        if (store.Read(id) is null) store.Save(id, JsonNode.Parse(saved.RootElement[0].GetProperty("banka").GetRawText())!.AsObject());
        return store.List().FirstOrDefault(item => item.Id == id);
    }

    private async Task FinishAsync(Guid skillId, string status)
    {
        using var result = await client.SendServerRequestAsync(HttpMethod.Patch, $"beceri_testi_istekleri?beceri_id=eq.{skillId:D}&durum=eq.hazirlaniyor&select=id", new { durum = status }, CancellationToken.None);
    }

    public static string BankId(string skillName, Guid skillId)
    {
        var slug = Regex.Replace(SkillTextMatcher.Ascii(skillName), "[^a-z0-9]+", "-").Trim('-');
        return $"ai-{(slug.Length > 40 ? slug[..40].Trim('-') : slug)}-{skillId.ToString("N")[..8]}".Replace("--", "-");
    }
}
