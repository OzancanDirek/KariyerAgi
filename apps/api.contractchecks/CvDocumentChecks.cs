using System.Text.Json;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Infrastructure.Pdf;
using CareerPath.Api.Utils;
using CareerPath.Api.Validation;

/// <summary>Özgeçmiş olmayan belgenin reddi ve CV taslağındaki tarih, bağlantı kuralları.</summary>
public static class CvDocumentChecks
{
    public static void Run()
    {
        Kind(CvDocumentKind.Cv, "Türkçe CV", "Ayşe Yılmaz", "ayse@example.com", "DENEYİM", "Satış Danışmanı, Örnek Mağaza 2021 - 2024", "EĞİTİM", "Ankara Üniversitesi İşletme Bölümü", "BECERİLER", "Müşteri ilişkileri, Excel, ekip çalışması");
        Kind(CvDocumentKind.Cv, "İngilizce CV", "John Smith", "Professional Experience", "Software Engineer at Example Ltd, building payment services", "Education", "BSc Computer Science, Example University", "Technical Skills", "C#, SQL, Docker");
        Kind(CvDocumentKind.Cv, "Almanca CV", "Lebenslauf", "Max Mustermann, max@example.de", "Berufserfahrung", "Mechaniker bei Beispiel GmbH seit 2019", "Ausbildung", "Berufsschule Köln, Abschluss 2018", "Sprachen: Deutsch, Englisch");
        Kind(CvDocumentKind.Cv, "zayıf ama gerçek CV", "Mehmet Demir", "0555 123 45 67 mehmet@example.com", "Lise mezunuyum, garson olarak iki yıl çalıştım ve servis konusunda kendimi geliştirdim.");
        Kind(CvDocumentKind.Cv, "KDV geçen muhasebeci CV'si", "Zeynep Kaya", "İş Deneyimi", "Muhasebe Uzmanı: KDV beyannamesi, fatura no takibi, vergi dairesi işlemleri", "Eğitim", "Gazi Üniversitesi Maliye", "Yetenekler", "Logo, Excel");
        Kind(CvDocumentKind.NotCv, "İspanyolca sınav kâğıdı", "EXAMEN DE ESPAÑOL A1", "Apellidos y nombre: ____________", "Ejercicio 1. Completa las frases con el verbo correcto.", "Ejercicio 2. Lee el texto y contesta a las preguntas.", "Calificación: ____ / 100");
        Kind(CvDocumentKind.NotCv, "Türkçe sınav", "Veritabanı Sistemleri Ara Sınavı", "Öğrenci No: ......  Ad Soyad: ......", "1. Soru: Aşağıdakilerden hangisi birincil anahtar için doğrudur?", "Puanlama: her soru 20 puandır, süre 60 dakikadır.");
        Kind(CvDocumentKind.NotCv, "fatura", "ÖRNEK TİCARET A.Ş. info@example.com", "Fatura No: ABC2026000001", "Fatura Tarihi: 01.12.2026", "Vergi Dairesi: Kadıköy", "Toplam Tutar 1.200,00 TL KDV %20");
        Kind(CvDocumentKind.NotCv, "makale", "The Effect of Work Experience on Education", "Abstract This paper studies how experience and skills change over time in large samples.", "Keywords: labour, education, experience", "1. Introduction", "Prior work shows that experience matters for wages and for long term outcomes.");
        Kind(CvDocumentKind.NotCv, "düz metin", "Bugün hava çok güzeldi ve parkta uzun bir yürüyüş yaptık.", "Sonra eve dönüp akşam yemeği hazırladık, film izledik ve erken uyuduk.");
        Kind(CvDocumentKind.Unreadable, "taranmış belge", "", "  ");

        True(InputRules.IsValidHttpsUrl("https://www.linkedin.com/in/ozan", "linkedin.com"), "LinkedIn");
        True(InputRules.IsValidHttpsUrl("https://tr.linkedin.com/in/ozan", "linkedin.com"), "LinkedIn alt alan adı");
        True(InputRules.IsValidHttpsUrl("https://github.com/ozan", "github.com"), "GitHub");
        True(!InputRules.IsValidHttpsUrl("https://linkedin.com.example.net/in/ozan", "linkedin.com"), "sahte LinkedIn");
        True(!InputRules.IsValidHttpsUrl("https://evillinkedin.com/in/ozan", "linkedin.com"), "benzer LinkedIn");
        True(!InputRules.IsValidHttpsUrl("https://google.com/github.com", "github.com"), "başka site");
        True(!InputRules.IsValidHttpsUrl("http://github.com/ozan", "github.com"), "http GitHub");

        var year = DateTime.UtcNow.Year;
        Draft(true, "{}");
        Draft(true, $$"""{"linkedIn":"","experience":[{"startDate":"2020-05-01","endDate":""}],"education":[{"startDate":"2023-09-01","endDate":"{{year + 3}}-06-01"}]}""");
        Draft(true, """{"experience":[{"startDate":"2024","endDate":"2024"},{"startDate":"2024-05-01","endDate":"2024"}]}""");
        Draft(true, $$"""{"experience":[{"startDate":"{{year}}","endDate":"{{year}}"}],"certificates":[{"startDate":"2022-03-01","endDate":"{{year + 20}}"}]}""");
        Draft(false, """{"experience":[{"startDate":"2024-05-01","endDate":"2023-05-01"}]}""");
        Draft(false, """{"experience":[{"startDate":"2024","endDate":"2023"}]}""");
        Draft(false, $$"""{"experience":[{"startDate":"{{year + 1}}-02-01"}]}""");
        Draft(false, $$"""{"projects":[{"startDate":"{{year - 1}}","endDate":"{{year + 1}}"}]}""");
        Draft(false, $$"""{"education":[{"startDate":"2023-09-01","endDate":"{{year + 12}}-06-01"}]}""");
        Draft(false, """{"experience":[{"startDate":"-05"}]}""");
        Draft(false, """{"linkedIn":"https://google.com"}""");
        Draft(false, """{"gitHub":"https://linkedin.com/in/a"}""");
        Draft(false, """{"certificates":[{"link":"http://example.com"}]}""");
        Console.WriteLine("CV olmayan belge, LinkedIn/GitHub alan adı ve CV taslağı tarih kuralları doğrulandı.");
    }

    private static void Kind(CvDocumentKind expected, string name, params string[] lines)
    {
        var actual = CvDocumentCheck.Classify(lines);
        if (actual != expected) throw new InvalidOperationException($"CV denetimi: '{name}' için beklenen {expected}, bulunan {actual}.");
    }

    private static void Draft(bool valid, string json)
    {
        using var document = JsonDocument.Parse(json);
        ApiException? error = null;
        try { CvDraftContentValidator.Ensure(document.RootElement); } catch (ApiException exception) { error = exception; }
        if (valid != error is null) throw new InvalidOperationException($"CV taslağı kuralı beklenen sonucu vermedi: {json}");
    }

    private static void True(bool condition, string name)
    {
        if (!condition) throw new InvalidOperationException($"Bağlantı kuralı: {name}");
    }
}
