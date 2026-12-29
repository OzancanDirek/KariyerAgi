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
    SupabaseRestClient client, QuizBankGenerator generator) : ControllerBase
{
    public sealed record GenerateQuizRequest(Guid SkillId, Guid? RoleId);

    private static readonly HashSet<string> RoadmapIds = ["flutter", "backend", "data-analyst", "product-manager"];

    private static bool Published(JsonObject bank) => !(bank["published"] is JsonValue value && value.TryGetValue<bool>(out var published) && !published);
    private static bool Flag(JsonNode? node) => node is JsonValue value && value.TryGetValue<bool>(out var flag) && flag;
    private static string? Text(JsonNode? node) => node is JsonValue value && value.TryGetValue<string>(out var text) ? text : null;

    private static object Summary(QuizBankStore.BankInfo bank) => new { id = bank.Id, title = bank.Title?.DeepClone(),
        skillName = bank.SkillName, sections = bank.Sections, published = bank.Published, practice = bank.Practice };

    /// <summary>practice=true: yönetici onayı bekleyen yapay zekâ testleri de listelenir (yalnız alıştırma).</summary>
    [HttpGet("api/quiz/banks")]
    public IActionResult QuizBanks([FromQuery] bool practice = false) =>
        Ok(quizStore.List().Where(bank => bank.Published || practice && bank.Practice).Select(Summary).ToArray());

    /// <summary>Hazır testi olmayan bir beceri için yapay zekâ ile alıştırma testi hazırlar ve kalıcı olarak saklar.</summary>
    [HttpPost("api/quiz/generate")]
    public async Task<IActionResult> Generate([FromBody] GenerateQuizRequest request) =>
        Ok(Summary(await generator.GenerateAsync(request.SkillId, request.RoleId)));

    [HttpGet("api/quiz/banks/{id}")]
    public IActionResult QuizBank(string id)
    {
        var bank = quizStore.Read(id);
        if (bank is null || !Published(bank) && !Flag(bank["practice"])) return NotFound();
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
        return Ok(quizStore.List().Select(Summary).ToArray());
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
        var skillName = Text(bank["skillName"])?.Trim();
        var linkedSkill = catalog.FirstOrDefault(skill => string.Equals(skill.Name, skillName, StringComparison.OrdinalIgnoreCase));
        if (linkedSkill is null)
            return BadRequest(new { message = "Dersi katalogdaki bir beceriye bağla." });
        if (quizStore.Read(id) is { } existing &&
            !string.Equals(Text(existing["skillName"]), skillName, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "Yayımlanmış dersin bağlı becerisi değiştirilemez; yeni ders oluştur." });
        if (quizStore.List().Any(other => other.Id != id && string.Equals(other.SkillName, skillName, StringComparison.OrdinalIgnoreCase)))
            return Conflict(new { message = "Bu beceriye bağlı başka bir ders zaten var." });
        if (Published(bank)) bank.Remove("practice");
        var visible = Published(bank) || Flag(bank["practice"]);
        var validation = visible ? QuizBankValidator.Validate(bank) : null;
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
        return Ok(Summary(quizStore.List().First(item => item.Id == id)));
    }

    private async Task<bool> IsAdministrator()
    {
        var identity = await currentUser.ResolveAsync();
        return await resources.IsAdministratorAsync(identity.UserId, identity.AccessToken, HttpContext.RequestAborted);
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
