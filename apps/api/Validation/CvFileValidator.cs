using CareerPath.Api.Exceptions;
using UglyToad.PdfPig;

namespace CareerPath.Api.Validation;

public static class CvFileValidator
{
    private const int MaxSize = 10 * 1024 * 1024;

    public static async Task<(byte[] Bytes, string ContentType, string Extension, string FileName)> ReadAsync(IFormFile? file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0 || file.Length > MaxSize)
        {
            throw new ApiException(ErrorCodes.CvFileInvalid);
        }
        var fileName = Path.GetFileName(file.FileName).Trim();
        if (fileName.Length == 0 || fileName.Length > 255 || fileName.Any(char.IsControl))
        {
            throw new ApiException(ErrorCodes.CvFileInvalid);
        }
        using var stream = new MemoryStream();
        await file.CopyToAsync(stream, cancellationToken);
        var bytes = stream.ToArray();
        if (bytes.Length == 0 || bytes.Length > MaxSize)
        {
            throw new ApiException(ErrorCodes.CvFileInvalid);
        }
        if (fileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase) && bytes.AsSpan().StartsWith("%PDF-"u8) && HasPdfStructure(bytes) && OpensAsPdf(bytes))
        {
            return (bytes, "application/pdf", "pdf", fileName);
        }
        throw new ApiException(ErrorCodes.CvFileInvalid);
    }

    // İmza ve yapı tutsa da dosya bozuk olabilir: gerçekten açılmalı ve en az bir sayfası okunmalı.
    private static bool OpensAsPdf(byte[] bytes)
    {
        try
        {
            using var document = PdfDocument.Open(bytes);
            return document.NumberOfPages > 0 && document.GetPage(1).Width > 0;
        }
        catch (Exception)
        {
            return false;
        }
    }

    // Gerçek bir PDF: nesneler (obj/endobj), dosya sonunda startxref ve %%EOF içerir.
    // Yalnız "%PDF-" yazan dosyalar veya %PDF ile başlayan düz metinler reddedilir.
    private static bool HasPdfStructure(byte[] bytes)
    {
        if (bytes.Length < 100)
        {
            return false;
        }

        var span = bytes.AsSpan();
        var tail = span[Math.Max(0, span.Length - 4096)..];
        return span.IndexOf("endobj"u8) >= 0
            && tail.LastIndexOf("startxref"u8) >= 0
            && tail.LastIndexOf("%%EOF"u8) >= 0;
    }
}
