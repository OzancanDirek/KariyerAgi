using CareerPath.Api.Exceptions;

namespace CareerPath.Api.Utils;

public static class StringUtils
{
    public static bool IsBlank(string? value)
    {
        return TextSanitizer.Clean(value).Length == 0;
    }

    public static string TrimRequired(string? value, ErrorDefinition error)
    {
        if (IsBlank(value))
        {
            throw new ApiException(error);
        }

        return TextSanitizer.Clean(value);
    }
    public static string? TrimToNull(string? value)
    {
        if (IsBlank(value))
        {
            return null;
        }

        return TextSanitizer.Clean(value);
    }
}
