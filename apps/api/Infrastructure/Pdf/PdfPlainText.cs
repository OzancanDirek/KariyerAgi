using System.Text;
using UglyToad.PdfPig;

namespace CareerPath.Api.Infrastructure.Pdf;

public static class PdfPlainText
{
    private const int MaxLength = 120000;

    /// <summary>PDF'in metin katmanı; taranmış veya okunamayan dosyada boş döner.</summary>
    public static string Read(byte[] bytes)
    {
        try
        {
            using var document = PdfDocument.Open(bytes);
            var text = new StringBuilder();
            foreach (var page in document.GetPages())
            {
                foreach (var word in page.GetWords()) text.Append(word.Text).Append(' ');
                if (text.Length > MaxLength) break;
            }
            return text.ToString();
        }
        catch (Exception)
        {
            return string.Empty;
        }
    }
}
