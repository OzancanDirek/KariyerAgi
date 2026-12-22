using System.Text.Json;
using System.Text.RegularExpressions;
using CareerPath.Api.Dtos.CvAnalysis;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Infrastructure.Gemini;

/// <summary>Önerileri ve ayrıntılarını aynı sırada tutar; CV'de olmayan "mevcut cümle"leri ve uydurma sayıları eler.</summary>
public static class CvSuggestionReader
{
    private const int MaxItems = 5;
    private const int MaxSentence = 300;
    private static readonly HashSet<string> Sections = new(StringComparer.Ordinal) { "ozet", "deneyim", "egitim", "beceriler", "projeler", "sertifikalar", "genel" };
    private static readonly Regex Words = new(@"[\p{L}\p{N}]+", RegexOptions.Compiled);
    private static readonly Regex Numbers = new(@"\d+", RegexOptions.Compiled);
    private static readonly Regex Contact = new(@"@|https?://|www\.|\+?\d[\d ()-]{8,}\d", RegexOptions.Compiled | RegexOptions.IgnoreCase);

    public static (List<string> Suggestions, List<CvSuggestionDetail> Details) Read(List<string>? suggestions, JsonElement? rawDetails, string cvText, Func<string, string> limit)
    {
        var source = suggestions ?? [];
        // Uzunluk tutmuyorsa hangi ayrıntının hangi öneriye ait olduğu bilinemez.
        var raw = rawDetails is { ValueKind: JsonValueKind.Array } array && array.GetArrayLength() == source.Count ? array.EnumerateArray().ToList() : null;
        var cvWords = Words.Matches(cvText).Select(match => Key(match.Value)).ToHashSet(StringComparer.Ordinal);
        var items = new List<string>();
        var details = new List<CvSuggestionDetail>();
        for (var index = 0; index < source.Count && items.Count < MaxItems; index++)
        {
            if (string.IsNullOrWhiteSpace(source[index])) continue;
            var text = limit(source[index]);
            if (items.Contains(text, StringComparer.OrdinalIgnoreCase)) continue;
            items.Add(text);
            details.Add(raw is null ? new CvSuggestionDetail() : Detail(raw[index], cvWords));
        }
        return (items, details);
    }

    private static CvSuggestionDetail Detail(JsonElement raw, HashSet<string> cvWords)
    {
        if (raw.ValueKind != JsonValueKind.Object) return new CvSuggestionDetail();
        var section = Text(raw, "section")?.ToLowerInvariant();
        var detail = new CvSuggestionDetail { Section = section is not null && Sections.Contains(section) ? section : null };
        var current = Text(raw, "current");
        var suggested = Text(raw, "suggested");
        if (current is null || suggested is null || current.Length > MaxSentence || suggested.Length > MaxSentence
            || string.Equals(current, suggested, StringComparison.OrdinalIgnoreCase)
            || Contact.IsMatch(current) || Contact.IsMatch(suggested) || !AppearsInCv(current, cvWords) || AddsNumber(suggested, cvWords)) return detail;
        detail.Current = current;
        detail.Suggested = suggested;
        return detail;
    }

    // PDF'te satır ve sütun sırası bozulabildiği için cümle değil kelimeleri aranır.
    private static bool AppearsInCv(string sentence, HashSet<string> cvWords)
    {
        var words = Words.Matches(sentence).Select(match => Key(match.Value)).Distinct().ToList();
        return words.Count >= 2 && words.Count(cvWords.Contains) >= words.Count * 0.85;
    }

    private static bool AddsNumber(string sentence, HashSet<string> cvWords) =>
        Numbers.Matches(sentence).Any(match => !cvWords.Contains(match.Value) && !cvWords.Any(word => word.Contains(match.Value, StringComparison.Ordinal)));

    private static string Key(string word) => word.Normalize(System.Text.NormalizationForm.FormKC).Replace('İ', 'i').Replace('I', 'i').ToLowerInvariant().Replace('ı', 'i');

    private static string? Text(JsonElement value, string name) =>
        value.TryGetProperty(name, out var property) && property.ValueKind == JsonValueKind.String ? StringUtils.TrimToNull(property.GetString()) : null;
}
