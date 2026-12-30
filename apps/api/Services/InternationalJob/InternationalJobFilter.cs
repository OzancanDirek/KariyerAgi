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

    private const string Languages = "german|french|dutch|flemish|spanish|italian|polish|swedish|danish|norwegian|finnish|portuguese|czech|hungarian";
    // "German is a plus", "French would be nice" gibi isteğe bağlı ifadeler şart sayılmaz.
    private const string Optional = @"(?![^.\n;]{0,40}\b(plus|bonus|nice|advantage|advantageous|beneficial|desirable|desired|optional|preferred|preferable|asset|helpful)\b)";

    private static readonly Regex OtherLanguageRequired = new(
        $@"((fluent|native|business[- ]level|proficient|proficiency|fluency|excellent|strong|very good|advanced)\s+(command\s+of\s+|knowledge\s+of\s+)?(in\s+)?(both\s+)?(written\s+and\s+(spoken|verbal)\s+)?(english\s*(and|&|/|\+|as\s+well\s+as)\s*)?({Languages})\b{Optional}"
        + $@"|\b({Languages})\s+(language\s+)?(is\s+)?(required|mandatory|a\s+must|essential|needed)\b"
        + $@"|\b({Languages})\s+(language\s+)?(skills|proficiency|fluency)\b{Optional}"
        + $@"|\b({Languages})[- ](speaking|speaker)\b{Optional}|\b(b2|c1|c2)\s*(level\s*)?(in\s*)?({Languages})\b{Optional}|\b({Languages})\s*[(:–-]\s*(b2|c1|c2|native|fluent)"
        + @"|ma[iî]trise\s+du\s+fran[cç]ais|fran[cç]ais\s+courant|parlez\s+(couramment\s+)?fran[cç]ais)",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    private static readonly Regex EntryLevel = new(
        @"\b(junior|graduate|entry[- ]level|new grad|working student|werkstudent|trainee|praktikum|praktikant|apprentice(ship)?|intern(ship)?s?)\b",
        RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    /// <summary>Başlıkta yeni mezun, stajyer ya da junior ibaresi var mı. Açıklama metni bilerek taranmaz.</summary>
    public static bool IsEntryLevel(string title) => EntryLevel.IsMatch(title);

    private const RegexOptions Ignore = RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
    private static readonly Regex Hybrid = new(@"\bhybrid\b", Ignore);
    private static readonly Regex Remote = new(@"(?<!\b(no|not|non|kein)[- ])\bremote\b(?![- ](sensing|sensor))|\bhome[- ]?office\b|\bwork from home\b", Ignore);
    private static readonly Regex OnSite = new(@"\bon[- ]?site\b|\bin[- ]office\b|\boffice[- ]based\b|\bvor ort\b", Ignore);
    private static readonly Regex OfficeLocation = new(@"(?<!\bhome[- ]?)\boffice\b", Ignore);
    private static readonly Regex Intern = new(@"\b(interns?|internships?|praktikum|praktikant(in)?|praktikumsvertrag)\b", Ignore);
    private static readonly Regex PartTime = new(@"\bpart[- ]?time\b|\bteilzeit\b", Ignore);
    private static readonly Regex Contract = new(@"\b(contract(or)?|freelancer?)\b", Ignore);
    private static readonly Regex Permanent = new(@"\b(permanent|indefinite|open[- ]ended|unlimited|unbefristet(er|e|es)?)\b", Ignore);

    /// <summary>Başlık, konum ve kaynağın iş türü etiketlerine bakar; hiçbiri söylemiyorsa null döner.</summary>
    public static string? WorkModel(string title, string? location, IEnumerable<string> types, bool remote)
    {
        var text = $"{title}\n{location}\n{string.Join('\n', types)}";
        if (Hybrid.IsMatch(text)) return "hibrit";
        if (remote || Remote.IsMatch(text)) return "uzaktan";
        return OnSite.IsMatch(text) || OfficeLocation.IsMatch(location ?? string.Empty) ? "ofis" : null;
    }

    /// <summary>Etiketler tek tek değerlendirilir: "Permanent contract" süresiz iştir, sözleşmeli sayılmaz.</summary>
    public static string EmploymentType(string title, IReadOnlyCollection<string> types)
    {
        if (Intern.IsMatch(title) || types.Any(Intern.IsMatch)) return "staj";
        if (types.Any(PartTime.IsMatch)) return "yari_zamanli";
        return types.Any(type => Contract.IsMatch(type) && !Permanent.IsMatch(type)) ? "sozlesmeli" : "tam_zamanli";
    }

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

    /// <summary>İngilizce dışında bir dil şart koşuluyor mu.</summary>
    public static bool RequiresOtherLanguage(string title, string description) =>
        RequiresGerman(title, description) || OtherLanguageRequired.IsMatch(title + "\n" + description);

    public static bool IsEligible(string title, string description) =>
        IsEnglish(title, description) && !RequiresOtherLanguage(title, description);
}
