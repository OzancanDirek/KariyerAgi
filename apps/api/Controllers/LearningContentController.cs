using System.Text.Json.Nodes;
using CareerPath.Api.Repositories.LearningResource;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Infrastructure.Supabase;
using CareerPath.Api.Security;
using CareerPath.Api.Services.Quiz;
using Microsoft.AspNetCore.Mvc;

namespace CareerPath.Api.Controllers;

[ApiController]
public sealed class LearningContentController(IWebHostEnvironment environment, QuizBankStore quizStore,
    CurrentUserContextProvider currentUser, LearningResourceRepository resources, SkillRepository skills,
    SupabaseRestClient client) : ControllerBase
{
    private static readonly HashSet<string> RoadmapIds = ["flutter", "backend", "data-analyst", "product-manager"];

    private static bool Published(JsonObject bank) => bank["published"]?.GetValue<bool>() != false;

    private object Summary(string id, JsonObject bank) => new { id, title = bank["title"]?.DeepClone(),
        skillName = bank["skillName"]?.GetValue<string>(),
        sections = bank["sections"] is JsonArray sections ? sections.Count : 0,
        published = Published(bank) };

    [HttpGet("api/quiz/banks")]
    public IActionResult QuizBanks() => Ok(quizStore.Ids().Select(id => (id, bank: quizStore.Read(id)))
        .Where(item => item.bank is not null && Published(item.bank))
        .Select(item => Summary(item.id, item.bank!)).ToArray());

    [HttpGet("api/quiz/banks/{id}")]
    public IActionResult QuizBank(string id)
    {
        var bank = quizStore.Read(id);
        if (bank is null || !Published(bank)) return NotFound();
        if (bank["sections"] is JsonArray sections)
            foreach (var section in sections.OfType<JsonObject>())
                if (section["questions"] is JsonArray questions)
                    foreach (var question in questions.OfType<JsonObject>())
                    {
                        question.Remove("answer");
                        question.Remove("explanation");
                    }
        return Ok(bank);
    }

    [HttpGet("api/quiz/manage")]
    public async Task<IActionResult> Manage()
    {
        if (!await IsAdministrator()) throw new ApiException(ErrorCodes.LearningResourceForbidden);
        return Ok(quizStore.Ids().Select(id => (id, bank: quizStore.Read(id)))
            .Where(item => item.bank is not null).Select(item => Summary(item.id, item.bank!)).ToArray());
    }

    [HttpGet("api/quiz/manage/{id}")]
    public async Task<IActionResult> ManageOne(string id)
    {
        if (!await IsAdministrator()) throw new ApiException(ErrorCodes.LearningResourceForbidden);
        return quizStore.Read(id) is { } bank ? Ok(bank) : NotFound();
    }

    [HttpPut("api/quiz/manage/{id}")]
    public async Task<IActionResult> SaveBank(string id, [FromBody] JsonObject bank)
    {
        if (!await IsAdministrator()) throw new ApiException(ErrorCodes.LearningResourceForbidden);
        if (!QuizBankStore.ValidId(id)) return BadRequest(new { message = "Ders kodu yalnızca küçük harf, rakam ve kısa çizgi içerebilir." });
        if (bank.ToJsonString().Length > 200_000) return BadRequest(new { message = "Ders içeriği çok büyük." });
        var identity = await currentUser.ResolveAsync();
        var catalog = await skills.GetCatalogAsync(identity.AccessToken, HttpContext.RequestAborted);
        var skillName = bank["skillName"]?.GetValue<string>()?.Trim();
        var linkedSkill = catalog.FirstOrDefault(skill => string.Equals(skill.Name, skillName, StringComparison.OrdinalIgnoreCase));
        if (linkedSkill is null)
            return BadRequest(new { message = "Dersi katalogdaki bir beceriye bağla." });
        if (quizStore.Read(id) is { } existing &&
            !string.Equals(existing["skillName"]?.GetValue<string>(), skillName, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "Yayımlanmış dersin bağlı becerisi değiştirilemez; yeni ders oluştur." });
        if (quizStore.Ids().Any(otherId => otherId != id &&
            string.Equals(quizStore.Read(otherId)?["skillName"]?.GetValue<string>(), skillName, StringComparison.OrdinalIgnoreCase)))
            return Conflict(new { message = "Bu beceriye bağlı başka bir ders zaten var." });
        var validation = Published(bank) ? Validate(bank) : null;
        if (validation is not null) return BadRequest(new { message = validation });
        bank["skillName"] = skillName;
        using (var registry = await client.SendServerRequestAsync(HttpMethod.Get,
            $"quiz_bankali_beceriler?beceri_id=eq.{linkedSkill.Id:D}&select=beceri_id", null, HttpContext.RequestAborted))
        {
            var exists = registry.RootElement.GetArrayLength() > 0;
            using var savedRegistry = await client.SendServerRequestAsync(exists ? HttpMethod.Patch : HttpMethod.Post,
                exists ? $"quiz_bankali_beceriler?beceri_id=eq.{linkedSkill.Id:D}&select=beceri_id" : "quiz_bankali_beceriler?select=beceri_id",
                new { beceri_id = linkedSkill.Id, banka_kodu = id, aktif_mi = Published(bank), guncelleme_tarihi = DateTimeOffset.UtcNow },
                HttpContext.RequestAborted);
        }
        quizStore.Save(id, bank);
        return Ok(Summary(id, bank));
    }

    private async Task<bool> IsAdministrator()
    {
        var identity = await currentUser.ResolveAsync();
        return await resources.IsAdministratorAsync(identity.UserId, identity.AccessToken, HttpContext.RequestAborted);
    }

    private static string? Validate(JsonObject bank)
    {
        static bool HasBoth(JsonNode? node, int limit = 2000) => node is JsonObject obj &&
            new[] { "tr", "en" }.All(lang => obj[lang] is JsonValue value && value.TryGetValue<string>(out var text) &&
                !string.IsNullOrWhiteSpace(text) && text.Length <= limit);
        if (!HasBoth(bank["title"], 120)) return "Ders başlığını Türkçe ve İngilizce gir.";
        if (bank["sections"] is not JsonArray sections || sections.Count == 0 || sections.Count > 20)
            return "Ders için en az bir bölüm ekle.";
        var questionIds = new HashSet<string>(StringComparer.Ordinal);
        var sectionIds = new HashSet<string>(StringComparer.Ordinal);
        var total = 0;
        foreach (var sectionNode in sections)
        {
            if (sectionNode is not JsonObject section || section["id"]?.GetValue<string>() is not { } sectionId ||
                !QuizBankStore.ValidId(sectionId) || !sectionIds.Add(sectionId) || !HasBoth(section["title"], 120))
                return "Bölüm kodları tekil, başlıklar iki dilde olmalı.";
            if (section["lesson"] is not JsonArray lesson || lesson.Count == 0 ||
                lesson.Any(item => item is not JsonObject text || !HasBoth(text["text"], 3000)))
                return "Her bölümde Türkçe ve İngilizce ders metni olmalı.";
            if (section["questions"] is not JsonArray questions || questions.Count < 5 || questions.Count > 50)
                return "Her bölümde en az 5 soru bulunmalı.";
            total += questions.Count;
            foreach (var questionNode in questions)
            {
                if (questionNode is not JsonObject question || question["id"]?.GetValue<string>() is not { } questionId ||
                    !QuizBankStore.ValidId(questionId) || !questionIds.Add(questionId) ||
                    !HasBoth(question["prompt"]) || !HasBoth(question["explanation"]) ||
                    question["options"] is not JsonArray options || options.Count != 4 ||
                    options.Any(option => !HasBoth(option)) ||
                    question["answer"] is not JsonValue answer || !answer.TryGetValue<int>(out var value) || value is < 0 or > 3)
                    return "Soruların kodları tekil; soru, dört seçenek ve açıklama iki dilde olmalı.";
            }
        }
        return total < 8 ? "Beceri testi için toplam en az 8 soru gerekli." : null;
    }

    [HttpGet("api/roadmaps/curated")]
    public IActionResult CuratedRoadmaps() => Ok(RoadmapIds.Order(StringComparer.Ordinal).Select(id =>
    {
        var roadmap = Read("roadmaps", id);
        return new { id, title = roadmap["title"]?.DeepClone(), intro = roadmap["intro"]?.DeepClone(),
            roles = roadmap["roles"]?.DeepClone(), stages = roadmap["stages"] is JsonArray stages ? stages.Count : 0 };
    }));

    [HttpGet("api/roadmaps/curated/{id}")]
    public IActionResult CuratedRoadmap(string id) => RoadmapIds.Contains(id) ? Ok(Read("roadmaps", id)) : NotFound();

    [HttpGet("api/catalog/roles")]
    public IActionResult Roles() => Ok(Read("roles", "roles"));

    [HttpGet("api/catalog/skill-translations")]
    public IActionResult SkillTranslations() => Ok(Read("skills", "skill_names_en"));

    private JsonObject Read(string folder, string id)
    {
        var path = Path.Combine(environment.ContentRootPath, "Content", folder, id + ".json");
        return JsonNode.Parse(System.IO.File.ReadAllText(path))!.AsObject();
    }
}
