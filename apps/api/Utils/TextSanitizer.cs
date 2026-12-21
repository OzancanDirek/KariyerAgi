using System.Text;

namespace CareerPath.Api.Utils;

/// <summary>Görünmez karakterleri temizler ve "anlamlı içerik" (harf sayısı) kontrolü yapar.</summary>
public static class TextSanitizer
{
    private static bool IsInvisible(char c) =>
        c is >= '\u200B' and <= '\u200F'
        or >= '\u202A' and <= '\u202E'
        or >= '\u2060' and <= '\u2064'
        or >= '\u2066' and <= '\u2069'
        or '\uFEFF' or '\u00AD' or '\u180E';

    public static string Clean(string? value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return string.Empty;
        }

        var builder = new StringBuilder(value.Length);
        foreach (var c in value)
        {
            if (!IsInvisible(c))
            {
                builder.Append(c);
            }
        }

        return builder.ToString().Trim();
    }

    public static int LetterCount(string? value) => (value ?? string.Empty).Count(char.IsLetter);

    /// <summary>Yalnız rakam, noktalama, emoji veya tek karakter tekrarı ("aaaa…") anlamlı sayılmaz.</summary>
    public static bool HasMeaningfulLetters(string? value, int minLetters)
    {
        var letters = Clean(value).Where(char.IsLetter).Select(char.ToLowerInvariant).ToList();
        if (letters.Count < minLetters)
        {
            return false;
        }

        return minLetters < 6 || letters.Distinct().Count() >= 3;
    }
}
