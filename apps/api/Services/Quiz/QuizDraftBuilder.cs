using System.Text.Json;
using System.Text.Json.Nodes;
using CareerPath.Api.Services.Skill;

namespace CareerPath.Api.Services.Quiz;

public sealed class BilingualText { public string? Tr { get; set; } public string? En { get; set; } }
public sealed class QuizQuestionDraft { public BilingualText? Prompt { get; set; } public List<BilingualText>? Options { get; set; } public int Answer { get; set; } public BilingualText? Explanation { get; set; } }
public sealed class QuizSectionDraft { public BilingualText? Title { get; set; } public List<BilingualText>? Lesson { get; set; } public List<QuizQuestionDraft>? Questions { get; set; } }

/// <summary>Modelin yazdığı bölümleri kural ve cevap denetiminden geçirip kaydedilebilir bankaya çevirir.</summary>
public static class QuizDraftBuilder
{
    public const int QuestionsPerSection = 8;
    private const int MinimumPerSection = 5;
    private static readonly string[] ForbiddenOptions = ["hepsi", "hicbiri", "yukaridakilerin", "tumu", "all of the above", "none of the above", "both a and b"];

    /// <summary>Biçimi bozuk, tekrarlı veya belirsiz seçenekli soruları eler.</summary>
    public static List<QuizQuestionDraft> WellFormed(IEnumerable<QuizQuestionDraft>? questions)
    {
        var seen = new HashSet<string>(StringComparer.Ordinal);
        return (questions ?? []).Where(question =>
            Filled(question.Prompt, 600) && Filled(question.Explanation, 1000)
            && question.Answer is >= 0 and <= 3
            && question.Options is { Count: 4 } options && options.All(option => Filled(option, 300))
            && options.Select(option => Key(option.Tr)).Distinct(StringComparer.Ordinal).Count() == 4
            && options.Select(option => Key(option.En)).Distinct(StringComparer.Ordinal).Count() == 4
            && !options.Any(option => ForbiddenOptions.Any(word => Key(option.Tr).StartsWith(word, StringComparison.Ordinal) || Key(option.En).StartsWith(word, StringComparison.Ordinal)))
            && seen.Add(Key(question.Prompt!.Tr))).ToList();
    }

    /// <summary>Bağımsız çözümün cevap anahtarıyla aynı olduğu soruları bırakır.</summary>
    public static List<QuizQuestionDraft> Agreed(IReadOnlyList<QuizQuestionDraft> questions, IReadOnlyDictionary<int, int> solved) =>
        questions.Where((question, index) => solved.TryGetValue(index, out var answer) && answer == question.Answer).ToList();

    /// <summary>Yeterli sağlam soru yoksa null döner; eksik test kaydedilmez.</summary>
    public static JsonObject? Build(string skillName, string? skillEnglish, IReadOnlyList<(QuizSectionDraft Section, List<QuizQuestionDraft> Questions)> sections, Random random)
    {
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var result = new JsonArray();
        foreach (var (section, candidates) in sections)
        {
            var questions = candidates.Where(question => seen.Add(Key(question.Prompt!.Tr))).ToList();
            if (questions.Count < MinimumPerSection) return null;
            var number = result.Count + 1;
            result.Add(new JsonObject
            {
                ["id"] = $"bolum-{number}",
                ["title"] = Text(section.Title),
                ["questionsPerAttempt"] = 5,
                ["lesson"] = new JsonArray((section.Lesson ?? []).Where(item => Filled(item, 3000)).Select(item => (JsonNode)new JsonObject { ["text"] = Text(item) }).ToArray()),
                ["questions"] = new JsonArray(questions.Select((question, index) => (JsonNode)Question($"b{number}-s{index + 1}", question, random)).ToArray())
            });
        }
        var bank = new JsonObject
        {
            ["version"] = 1, ["skillName"] = skillName,
            ["title"] = new JsonObject { ["tr"] = Shorten(skillName), ["en"] = Shorten(skillEnglish ?? skillName) },
            ["published"] = false, ["practice"] = true, ["source"] = "ai", ["createdAt"] = DateTimeOffset.UtcNow.ToString("O"),
            ["sections"] = result
        };
        return QuizBankValidator.Validate(bank) is null ? bank : null;
    }

    // Model doğru cevabı sık sık aynı sıraya koyar; seçenekler burada karıştırılır.
    private static JsonObject Question(string id, QuizQuestionDraft question, Random random)
    {
        var order = Enumerable.Range(0, 4).ToArray();
        random.Shuffle(order);
        return new JsonObject
        {
            ["id"] = id, ["prompt"] = Text(question.Prompt),
            ["options"] = new JsonArray(order.Select(index => (JsonNode)Text(question.Options![index])).ToArray()),
            ["answer"] = Array.IndexOf(order, question.Answer), ["explanation"] = Text(question.Explanation)
        };
    }

    private static JsonObject Text(BilingualText? value) => new() { ["tr"] = value?.Tr?.Trim() ?? "", ["en"] = value?.En?.Trim() ?? "" };
    private static string Shorten(string value) => value.Length <= 120 ? value : value[..120];
    private static string Key(string? value) => SkillTextMatcher.Ascii(value);
    private static bool Filled(BilingualText? value, int limit) =>
        !string.IsNullOrWhiteSpace(value?.Tr) && !string.IsNullOrWhiteSpace(value.En) && value.Tr.Length <= limit && value.En.Length <= limit;
}
