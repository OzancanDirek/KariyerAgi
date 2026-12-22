using System.Text.Json;
using CareerPath.Api.Infrastructure.Gemini;

public static class CvSuggestionChecks
{
    public static void Run()
    {
        const string cv = "Ayşe Yılmaz ayse@ornek.com DENEYİM Satış ekibinde raporlar hazırladım. 2024 yılında 3 proje yönettim. Takım çalışmasına yatkınım";
        List<string> suggestions = ["Raporların sonucunu yaz.", " ", "Proje sayısını açıkla.", "İletişimi düzelt.", "Uydurma cümle.", "Beceri ekle."];
        var raw = JsonDocument.Parse("""
            [{"section":"deneyim","current":"Satış ekibinde raporlar hazırladım.","suggested":"Satış ekibi için [kaç] haftalık rapor hazırladım."},
             {"section":"genel","current":"","suggested":""},
             {"section":"deneyim","current":"2024 yılında 3 proje yönettim.","suggested":"2024 yılında 3 projeyi %40 daha hızlı bitirdim."},
             {"section":"iletisim","current":"Ayşe Yılmaz ayse@ornek.com","suggested":"Ayşe Yılmaz"},
             {"section":"ozet","current":"Google şirketinde müdür olarak çalıştım.","suggested":"Google şirketinde müdürdüm."},
             {"section":"beceriler","current":null,"suggested":7}]
            """).RootElement;
        var (items, details) = CvSuggestionReader.Read(suggestions, raw, cv, value => value.Trim());
        if (items.Count != 5 || details.Count != 5) throw new Exception("Öneri ve ayrıntı sayısı tutmuyor.");
        if (details[0].Section != "deneyim" || details[0].Current is null || details[0].Suggested is null) throw new Exception("Geçerli öneri ayrıntısı kayboldu.");
        if (items[1] != "Proje sayısını açıkla." || details[1].Section != "deneyim" || details[1].Suggested is not null) throw new Exception("Uydurma sayı elenmedi veya sıra kaydı.");
        if (details[2].Section is not null || details[2].Current is not null) throw new Exception("İletişim bilgisi elenmedi.");
        if (details[3].Current is not null) throw new Exception("CV'de olmayan cümle elenmedi.");
        if (details[4].Section != "beceriler" || details[4].Suggested is not null) throw new Exception("Bozuk ayrıntı güvenle okunmadı.");
        foreach (var bad in new[] { "null", "{}", "[]", "\"x\"" })
            if (CvSuggestionReader.Read(["Bir öneri."], JsonDocument.Parse(bad).RootElement, cv, value => value).Details is not [{ Section: null, Current: null }]) throw new Exception("Eksik ayrıntı analizi bozdu.");
        Console.WriteLine("CV öneri ayrıntıları doğrulandı.");
    }
}
