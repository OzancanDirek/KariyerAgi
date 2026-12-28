using System.Text;
using System.Text.RegularExpressions;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Services.Skill;

/// <summary>
/// Beceri adlarının tek arama kuralı: Türkçe adı, İngilizce adı veya eş anlamlısı metinde ayrı bir kelime olarak geçiyor mu.
/// Web, mobil ve beceri ekleme aynı kuralı buradan kullanır.
/// </summary>
public static class SkillTextMatcher
{
    private static readonly Regex Spaces = new(@"\s+", RegexOptions.Compiled);

    // İngilizcede fiil olarak da kullanılan adlar: "excel at", "react to" beceri sayılmaz.
    private static readonly HashSet<string> Verbs = new(StringComparer.Ordinal) { "excel", "react" };
    private static readonly string[] VerbTails = [" in ", " at ", " to ", " as "];

    /// <summary>Büyük/küçük harf, Türkçe i/ı, görünmez karakter ve boşluk farklarını kaldırır.</summary>
    public static string Fold(string? value)
    {
        var text = TextSanitizer.Clean(value).Normalize(NormalizationForm.FormKC).Replace('İ', 'i').Replace('I', 'i').ToLowerInvariant().Replace('ı', 'i');
        return Spaces.Replace(text, " ").Trim();
    }

    /// <summary>Aksanları da kaldırır: "Öğrenim" → "ogrenim".</summary>
    public static string Ascii(string? value) => new(Fold(value).Normalize(NormalizationForm.FormD)
        .Where(letter => System.Globalization.CharUnicodeInfo.GetUnicodeCategory(letter) != System.Globalization.UnicodeCategory.NonSpacingMark).ToArray());

    public static bool Same(string? left, string? right)
    {
        var key = Fold(left);
        return key.Length > 0 && key == Fold(right);
    }

    public static bool Mentions(string? source, string? phrase) => ContainsTerm(Fold(source), Fold(phrase));

    /// <summary>İki değer de önceden <see cref="Fold"/> ile sadeleştirilmiş olmalıdır.</summary>
    public static bool ContainsTerm(string source, string term)
    {
        // "Go", "R" gibi kısa adlar her metinde geçer; yalnız "C#" gibi işaret içerenler aranır.
        if (term.Length < 2 || term.Length < 3 && term.All(char.IsLetterOrDigit)) return false;
        for (var index = source.IndexOf(term, StringComparison.Ordinal); index >= 0; index = source.IndexOf(term, index + 1, StringComparison.Ordinal))
        {
            var end = index + term.Length;
            if (index > 0 && char.IsLetterOrDigit(source[index - 1]) || end < source.Length && char.IsLetterOrDigit(source[end])) continue;
            if (Verbs.Contains(term) && VerbTails.Any(tail => string.CompareOrdinal(source, end, tail, 0, tail.Length) == 0)) continue;
            return true;
        }
        return false;
    }
}
