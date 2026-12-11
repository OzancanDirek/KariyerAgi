using System.Net;
using System.Text.RegularExpressions;

namespace CareerPath.Api.Services.InternationalJob;

public static class InternationalJobFilter
{
    private static readonly Regex Tags = new("<[^>]+>", RegexOptions.Compiled);
    private static readonly Regex Breaks = new(@"<\s*(br|/p|/li|/h[1-6]|/div)\b[^>]*>", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex Spaces = new(@"[ \t ]+", RegexOptions.Compiled);
    private static readonly Regex Lines = new(@"\s*\n\s*(\n\s*)+", RegexOptions.Compiled);
    private static readonly Regex Words = new(@"\p{L}+", RegexOptions.Compiled);

    private static readonly HashSet<string> English = new(StringComparer.OrdinalIgnoreCase)
        { "the", "and", "you", "with", "for", "our", "will", "your", "are", "have", "team", "experience", "work", "we" };
    private static readonly HashSet<string> German = new(StringComparer.OrdinalIgnoreCase)
        { "und", "der", "die", "das", "mit", "für", "wir", "sie", "ein", "eine", "von", "bei", "deine", "ihre", "nicht", "oder", "auf", "als" };

    private static readonly Regex GermanRequired = new(
        @"(german\s+(language\s+)?(is\s+)?(required|mandatory|a must|essential|needed)|(fluent|native|business[- ]level|proficient|excellent|strong|good|very good|advanced)\s+(in\s+)?german|german\s+(language\s+)?(skills|proficiency|speaker|level)|(b2|c1|c2)\s*(level\s*)?(in\s*)?german|german\s*\((b2|c1|c2)|deutschkenntnisse|fließend(es)?\s+deutsch|verhandlungssicher|sehr gute[sn]?\s+deutsch|gute[sn]?\s+deutsch|muttersprache)",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    private static readonly Regex EntryLevel = new(
        @"\b(junior|graduate|entry[- ]level|new grad|working student|werkstudent|trainee|praktikum|praktikant|apprentice(ship)?|intern(ship)?s?)\b",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    /// <summary>Başlıkta yeni mezun, stajyer ya da junior ibaresi var mı. Açıklama metni bilerek taranmaz.</summary>
    public static bool IsEntryLevel(string title) => EntryLevel.IsMatch(title);

    public static string ToPlainText(string? html)
    {
        if (string.IsNullOrWhiteSpace(html)) return string.Empty;
        var text = html.Contains("&lt;") ? WebUtility.HtmlDecode(html) : html;
        text = Breaks.Replace(text, "\n");
        text = Tags.Replace(text, " ");
        text = WebUtility.HtmlDecode(text);
        text = Spaces.Replace(text, " ");
        return Lines.Replace(text, "\n\n").Trim();
    }

    public static bool IsEnglish(string title, string description)
    {
        var english = 0;
        var german = 0;
        foreach (Match word in Words.Matches(title + " " + description))
        {
            if (English.Contains(word.Value)) english++;
            else if (German.Contains(word.Value)) german++;
        }
        return english >= 5 && english > german * 2;
    }

    public static bool RequiresGerman(string title, string description) =>
        GermanRequired.IsMatch(title + " " + description);

    public static bool IsEligible(string title, string description) =>
        IsEnglish(title, description) && !RequiresGerman(title, description);
}
