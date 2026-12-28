using CareerPath.Api.Services.Skill;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;

namespace CareerPath.Api.Infrastructure.Pdf;

public enum CvDocumentKind { Cv, NotCv, Unreadable }

/// <summary>
/// Belgenin özgeçmişe benzeyip benzemediğini metin katmanından anlar. Amaç sınav kâğıdı, fatura, makale gibi
/// açıkça başka türden belgeleri durdurmaktır; kuşkulu durumda belge kabul edilir ve analizde model de bakar.
/// </summary>
public static class CvDocumentCheck
{
    private const int MinimumLetters = 80;
    private const int MaximumPages = 30;

    // Her grup özgeçmişin bir bölümüdür. Yalnız kısa satırların başında aranır: makale metninde geçen "deneyim" sayılmaz.
    private static readonly string[][] Sections =
    [
        ["deneyim", "is deneyim", "calisma deneyim", "kariyer", "is gecmisi", "staj", "experience", "work experience", "professional experience", "employment", "work history", "internship", "berufserfahrung", "experiencia laboral", "experiencia profesional", "experience professionnelle", "experiences"],
        ["egitim", "ogrenim", "akademik gecmis", "education", "academic background", "ausbildung", "bildung", "educacion", "formacion academica", "formation"],
        ["beceri", "yetenek", "yetkinlik", "teknik bilgi", "bilgisayar bilgi", "programlama dil", "skills", "technical skills", "core competenc", "technologies", "tech stack", "kenntnisse", "fahigkeiten", "habilidades", "competencias", "competences"],
        ["yabanci dil", "dil bilgisi", "diller", "languages", "sprachkenntnisse", "sprachen", "idiomas", "langues"],
        ["sertifika", "kurslar", "kurs ve", "egitim ve sertifika", "certificat", "courses", "licenses", "zertifikate", "certificaciones"],
        ["projeler", "proje deneyim", "projects", "personal projects", "projekte", "proyectos", "projets"],
        ["hakkimda", "profil", "ozet", "kisisel bilgi", "kariyer hedef", "summary", "profile", "about me", "objective", "personal information", "personal details", "resumen profesional", "perfil"],
        ["referans", "ilgi alan", "hobi", "gonullu", "odul", "references", "interests", "hobbies", "volunteer", "awards", "achievements"],
        ["ozgecmis", "curriculum vitae", "cv", "resume", "lebenslauf", "hoja de vida"]
    ];

    // Başka belge türlerinin ayırt edici sözleri.
    private static readonly string[] Foreign =
    [
        "sinav", "vize sorulari", "final sorulari", "ogrenci no", "ogrenci numarasi", "puanlama", "cevap anahtari", "asagidakilerden", "soru 1", "1. soru", "exam", "question 1", "answer key", "choose the correct", "examen", "ejercicio", "apellidos", "calificacion", "prufung", "aufgabe",
        "fatura no", "fatura tarihi", "vergi dairesi", "kdv", "toplam tutar", "iban", "invoice", "amount due", "subtotal", "vat number", "dekont", "makbuz",
        "abstract", "anahtar kelimeler", "keywords:", "doi:", "issn", "kaynakca", "bibliography", "literature review",
        "davaci", "davali", "mahkemesi", "sanik", "sozlesmenin konusu", "taraflar arasinda", "kira sozlesmesi", "hereinafter", "terms and conditions", "kullanim kilavuzu", "user manual"
    ];

    public static CvDocumentKind Classify(byte[] bytes)
    {
        List<string> lines;
        try
        {
            using var document = PdfDocument.Open(bytes);
            if (document.NumberOfPages > MaximumPages) return CvDocumentKind.NotCv;
            lines = document.GetPages().Take(6).SelectMany(Lines).ToList();
        }
        catch (Exception)
        {
            return CvDocumentKind.Unreadable;
        }
        return Classify(lines);
    }

    public static CvDocumentKind Classify(IReadOnlyCollection<string> lines)
    {
        if (lines.Sum(line => line.Count(char.IsLetter)) < MinimumLetters) return CvDocumentKind.Unreadable;
        var folded = lines.Select(line => SkillTextMatcher.Ascii(line)).ToList();
        var headings = folded.Select(line => line.TrimStart('•', '-', '*', '|', ' ', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.')).Where(line => line.Length is > 1 and <= 45).ToList();
        var sections = Sections.Count(group => headings.Any(line => group.Any(term => StartsWithTerm(line, term))));
        var text = " " + string.Join(' ', folded) + " ";
        var foreign = Foreign.Count(term => ContainsTerm(text, term));
        var contact = lines.Any(line => line.Contains('@')) || text.Contains("linkedin.com/in") || text.Contains("github.com/") || HasPhone(lines);

        // Üç bölüm başlığı açık kanıttır; tek bir yabancı söz (örneğin CV'de geçen "KDV") onu bozmaz.
        if (sections >= 3) return CvDocumentKind.Cv;
        if (foreign >= 2 && sections < 2) return CvDocumentKind.NotCv;
        if (sections == 2) return foreign >= 3 ? CvDocumentKind.NotCv : CvDocumentKind.Cv;
        return contact && foreign == 0 ? CvDocumentKind.Cv : CvDocumentKind.NotCv;
    }

    private static bool StartsWithTerm(string line, string term) =>
        line.StartsWith(term, StringComparison.Ordinal) && (term != "cv" || line.Length == 2 || !char.IsLetter(line[2]));

    // Kısa sözler başka sözcüğün içinde sayılmaz ("exam" ≠ "example").
    private static bool ContainsTerm(string text, string term)
    {
        for (var index = text.IndexOf(term, StringComparison.Ordinal); index >= 0; index = text.IndexOf(term, index + 1, StringComparison.Ordinal))
        {
            var end = index + term.Length;
            if (!char.IsLetterOrDigit(text[index - 1]) && (end >= text.Length || !char.IsLetterOrDigit(text[end]) || !char.IsLetterOrDigit(term[^1]))) return true;
        }
        return false;
    }

    private static bool HasPhone(IEnumerable<string> lines) =>
        lines.Any(line => (line.Contains('+') || line.TrimStart().StartsWith('0') || line.Contains("Tel", StringComparison.OrdinalIgnoreCase)) && line.Count(char.IsDigit) is >= 10 and <= 15);

    // Aynı yükseklikteki sözcükler satırdır; sütunlar arasındaki geniş boşluk satırı böler.
    private static IEnumerable<string> Lines(Page page)
    {
        var rows = new List<List<Word>>();
        foreach (var word in page.GetWords().OrderByDescending(word => word.BoundingBox.Bottom).ThenBy(word => word.BoundingBox.Left))
        {
            var row = rows.LastOrDefault();
            if (row is not null && Math.Abs(row[0].BoundingBox.Bottom - word.BoundingBox.Bottom) <= 3) row.Add(word);
            else rows.Add([word]);
        }
        foreach (var row in rows)
        {
            var current = new List<string>();
            double? right = null;
            foreach (var word in row.OrderBy(word => word.BoundingBox.Left))
            {
                if (right is not null && word.BoundingBox.Left - right > 24)
                {
                    yield return string.Join(' ', current);
                    current.Clear();
                }
                current.Add(word.Text);
                right = word.BoundingBox.Right;
            }
            yield return string.Join(' ', current);
        }
    }
}
