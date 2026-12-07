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
}
