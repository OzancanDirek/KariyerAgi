using CareerPath.Api.Exceptions;

namespace CareerPath.Api.Utils;

public static class PhoneNumberUtils
{
    public static string NormalizeRequired(string? value)
    {
        var phone = Normalize(value);
        if (phone is null)
        {
            throw new ApiException(ErrorCodes.PhoneRequired);
        }

        return phone;
    }

    public static string? Normalize(string? value)
    {
        if (StringUtils.IsBlank(value))
        {
            return null;
        }

        var raw = TextSanitizer.Clean(value);
        var body = raw.StartsWith('+') ? raw[1..] : raw;
        if (body.Any(c => !(char.IsAsciiDigit(c) || c is ' ' or '-' or '(' or ')')))
        {
            throw new ApiException(ErrorCodes.PhoneInvalid);
        }

        var digits = new string(body.Where(char.IsAsciiDigit).ToArray());
        if (digits.Length == 14 && digits.StartsWith("0090", StringComparison.Ordinal))
        {
            digits = digits[4..];
        }
        else if (digits.Length == 12 && digits.StartsWith("90", StringComparison.Ordinal))
        {
            digits = digits[2..];
        }
        else if (digits.Length == 11 && digits.StartsWith('0'))
        {
            digits = digits[1..];
        }

        if (digits.Length != 10 || digits[0] != '5')
        {
            throw new ApiException(ErrorCodes.PhoneInvalid);
        }

        return digits;
    }
}
