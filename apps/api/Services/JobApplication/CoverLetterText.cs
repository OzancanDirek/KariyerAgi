using System.Text.RegularExpressions;

namespace CareerPath.Api.Services.JobApplication;

/// <summary>Modelin talimata rağmen bıraktığı [Name], [Tarih] gibi boş alanları temizler.</summary>
public static class CoverLetterText
{
    private static readonly Regex Placeholder = new(@"\[[^\[\]\n]{1,80}\]", RegexOptions.Compiled);
    private static readonly Regex Greeting = new(@"^\s*(Dear|Hello|Hi|Sayın|Merhaba)\b", RegexOptions.Compiled | RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    private static readonly Regex Sentence = new(@"(?<=[.!?])\s+", RegexOptions.Compiled);
    private static readonly Regex BlankLines = new(@"\n{3,}", RegexOptions.Compiled);

    public static string RemovePlaceholders(string text)
    {
        if (!Placeholder.IsMatch(text)) return text;
        var lines = text.Replace("\r\n", "\n").Split('\n').Select(line =>
        {
            if (!Placeholder.IsMatch(line)) return line;
            if (Greeting.Match(line) is { Success: true } greeting && line.Length <= 80)
            {
                return greeting.Groups[1].Value.ToLowerInvariant() switch
                {
                    "sayın" => "Sayın Yetkili,",
                    "merhaba" => "Merhaba,",
                    "dear" => "Dear Hiring Team,",
                    _ => "Hello,"
                };
            }
            // Boş alan içeren cümlenin tamamı çıkar; yarım cümle bırakılmaz.
            var kept = Sentence.Split(line).Where(sentence => !Placeholder.IsMatch(sentence)).ToList();
            return kept.Count == 0 ? null : string.Join(' ', kept);
        }).Where(line => line is not null);
        return BlankLines.Replace(string.Join('\n', lines), "\n\n").Trim();
    }
}
