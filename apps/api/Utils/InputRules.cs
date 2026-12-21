namespace CareerPath.Api.Utils;

/// <summary>E-posta ve bağlantı biçimi kuralları (istemci doğrulaması atlatılsa bile API'de geçerlidir).</summary>
public static class InputRules
{
    public static bool IsValidEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email) || email.Length > 254 || email.Any(c => char.IsWhiteSpace(c) || char.IsControl(c)))
        {
            return false;
        }

        var at = email.IndexOf('@');
        if (at <= 0 || at != email.LastIndexOf('@') || at == email.Length - 1)
        {
            return false;
        }

        var local = email[..at];
        if (local.Length > 64 || local.StartsWith('.') || local.EndsWith('.') || local.Contains("..", StringComparison.Ordinal))
        {
            return false;
        }

        if (!System.Net.Mail.MailAddress.TryCreate(email, out var parsed) || parsed.Address != email)
        {
            return false;
        }

        return IsValidHost(email[(at + 1)..], requireDot: true);
    }

    /// <summary>Alan adı: boş etiket yok, etiket "-" ile başlayıp bitmez, son etiket (TLD) en az 2 harf.</summary>
    public static bool IsValidHost(string host, bool requireDot)
    {
        if (string.IsNullOrEmpty(host) || host.Length > 253)
        {
            return false;
        }

        var labels = host.Split('.');
        if (requireDot && labels.Length < 2)
        {
            return false;
        }

        foreach (var label in labels)
        {
            if (label.Length is 0 or > 63 || label.StartsWith('-') || label.EndsWith('-') || !label.All(c => char.IsLetterOrDigit(c) || c == '-'))
            {
                return false;
            }
        }

        var tld = labels[^1];
        return tld.Length >= 2 && (tld.All(char.IsLetter) || tld.StartsWith("xn--", StringComparison.OrdinalIgnoreCase));
    }

    public static bool IsValidHttpsUrl(string value, params string[] allowedDomains)
    {
        if (value.Any(c => char.IsWhiteSpace(c) || char.IsControl(c))
            || !Uri.TryCreate(value, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps
            || !string.IsNullOrEmpty(uri.UserInfo)
            || uri.Port is < 1 or > 65535
            || !IsValidHost(uri.IdnHost, requireDot: true))
        {
            return false;
        }

        return allowedDomains.Length == 0
            || allowedDomains.Any(domain => uri.IdnHost.Equals(domain, StringComparison.OrdinalIgnoreCase)
                || uri.IdnHost.EndsWith("." + domain, StringComparison.OrdinalIgnoreCase));
    }
}
