using System.Globalization;
using System.Text.Json;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Validation;

/// <summary>CV taslağındaki tarih ve bağlantılar. İstemci aynı kuralları alanın yanında gösterir; burada son denetim yapılır.</summary>
public static class CvDraftContentValidator
{
    // Bölüm adı ve bitişin bugünden en fazla kaç yıl sonra olabileceği.
    private static readonly (string Section, int EndYearsAhead)[] DatedSections =
        [("experience", 0), ("projects", 0), ("education", 10), ("certificates", 50)];

    public static void Ensure(JsonElement content)
    {
        EnsureUrl(content, "linkedIn", "linkedin.com");
        EnsureUrl(content, "gitHub", "github.com");
        EnsureUrl(content, "portfolio");
        foreach (var (section, endYearsAhead) in DatedSections)
        {
            if (!content.TryGetProperty(section, out var entries) || entries.ValueKind != JsonValueKind.Array) continue;
            foreach (var entry in entries.EnumerateArray().Where(entry => entry.ValueKind == JsonValueKind.Object))
            {
                EnsureUrl(entry, "link");
                // Yalnız yıl yazıldıysa başlangıç yılın ilk, bitiş son günü sayılır; böylece "2024 - 2024" geçerlidir.
                var start = ReadDate(entry, "startDate", false);
                var end = ReadDate(entry, "endDate", true);
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                if (end is { Exact: false } && end.Value.Date.Year == today.Year && endYearsAhead == 0) end = (today, true);
                DateRangeValidator.Ensure(start?.Date, end?.Date, ErrorCodes.CvDraftFieldInvalid, endYearsAhead);
            }
        }
    }

    private static void EnsureUrl(JsonElement owner, string name, params string[] domains)
    {
        var value = ReadText(owner, name);
        if (value.Length > 0 && !InputRules.IsValidHttpsUrl(value, domains)) throw new ApiException(ErrorCodes.CvDraftFieldInvalid);
    }

    private static (DateOnly Date, bool Exact)? ReadDate(JsonElement entry, string name, bool endOfYear)
    {
        var value = ReadText(entry, name);
        if (value.Length == 0) return null;
        if (value.Length == 4 && int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var year) && year is > 0 and < 2101)
        {
            return (endOfYear ? new DateOnly(year, 12, 31) : new DateOnly(year, 1, 1), false);
        }
        if (value.Length == 7) value += "-01";
        return DateOnly.TryParseExact(value.Length > 10 ? value[..10] : value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date)
            ? (date, true)
            : throw new ApiException(ErrorCodes.CvDraftFieldInvalid);
    }

    private static string ReadText(JsonElement owner, string name) =>
        owner.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString()!.Trim() : string.Empty;
}
