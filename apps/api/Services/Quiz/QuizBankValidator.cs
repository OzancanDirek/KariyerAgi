using System.Text.Json.Nodes;

namespace CareerPath.Api.Services.Quiz;

/// <summary>Adaya gösterilecek bir bankanın uyması gereken kurallar; yönetici kaydı ve yapay zekâ üretimi aynı kuralı kullanır.</summary>
public static class QuizBankValidator
{
    public static string? Validate(JsonObject bank)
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
            if (sectionNode is not JsonObject section || section["id"] is not JsonValue sectionCode || !sectionCode.TryGetValue<string>(out var sectionId) ||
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
                if (questionNode is not JsonObject question || question["id"] is not JsonValue questionCode || !questionCode.TryGetValue<string>(out var questionId) ||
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
}
