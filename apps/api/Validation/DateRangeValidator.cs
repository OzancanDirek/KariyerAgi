using CareerPath.Api.Exceptions;

namespace CareerPath.Api.Validation;

public static class DateRangeValidator
{
    public static readonly DateOnly Earliest = new(1950, 1, 1);
    public static readonly DateOnly Latest = new(2100, 12, 31);

    private const int TimeZoneToleranceDays = 1;

    public static void Ensure(DateOnly? start, DateOnly? end, ErrorDefinition error, int endYearsAhead = 0)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var latestStart = today.AddDays(TimeZoneToleranceDays);
        if (start > Latest || end > Latest)
        {
            throw new ApiException(error);
        }
        var latestEnd = today.AddYears(endYearsAhead).AddDays(TimeZoneToleranceDays);

        if (start is not null && (start < Earliest || start > latestStart))
        {
            throw new ApiException(error);
        }

        if (end is not null && (end < Earliest || end > latestEnd))
        {
            throw new ApiException(error);
        }

        if (start is not null && end is not null && end < start)
        {
            throw new ApiException(error);
        }
    }
}
