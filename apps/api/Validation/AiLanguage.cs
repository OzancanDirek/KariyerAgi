using CareerPath.Api.Exceptions;

namespace CareerPath.Api.Validation;

public static class AiLanguage
{
    public static string Normalize(string? language) => language switch
    {
        null or "" or "tr" => "tr",
        "en" => "en",
        _ => throw new ApiException(ErrorCodes.Validation)
    };

    public static string Instruction(string language) => language == "en"
        ? "Write all user-facing text in English. Keep catalog skill names exactly as provided when matching them. "
        : "Kullanıcıya gösterilecek tüm metinleri Türkçe yaz. Katalog beceri adlarını eşleştirirken aynen koru. ";

    public static string SystemInstruction(string language) => language == "en"
        ? "OUTPUT LANGUAGE: English. Every user-facing string value in your JSON response must be written in natural, professional English, even though these instructions or the source document may be in Turkish. Keep JSON keys, enum codes, UUIDs and URLs unchanged."
        : "ÇIKTI DİLİ: Türkçe. JSON yanıtındaki kullanıcıya gösterilecek tüm metin değerleri doğal ve profesyonel Türkçe olmalı. JSON anahtarlarını, enum kodlarını, UUID ve URL değerlerini değiştirme.";

    public static string Name(string language) => language == "en" ? "English" : "Turkish";

    public static object SystemPart(string language) => new { parts = new[] { new { text = SystemInstruction(language) } } };

    /// <summary>Optional Gemini thinking level (Gemini:ThinkingLevel, e.g. "minimal" or "low"). Lower levels cut latency.</summary>
    public static object? Thinking(IConfiguration configuration)
    {
        var level = configuration["Gemini:ThinkingLevel"];
        return string.IsNullOrWhiteSpace(level) ? null : new { thinkingLevel = level.Trim().ToLowerInvariant() };
    }
}
