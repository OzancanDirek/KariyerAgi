using CareerPath.Api.Services.InternationalJob;
using CareerPath.Api.Services.JobApplication;

public static class InternationalJobChecks
{
    public static void Run()
    {
        var english = "We are looking for a data analyst to join our team. You will work with SQL and Python and have experience with the tools we use.";
        var german = "Wir suchen eine Verstärkung für unser Team. Du arbeitest mit der Datenbank und hast Erfahrung mit der Analyse von Daten und der Auswertung.";
        if (!InternationalJobFilter.IsEnglish("Data Analyst", english)) throw new Exception("İngilizce ilan tanınmadı.");
        if (InternationalJobFilter.IsEnglish("Datenanalyst", german)) throw new Exception("Almanca ilan İngilizce sayıldı.");
        if (!InternationalJobFilter.RequiresGerman("Analyst", english + " Fluent German is required.")) throw new Exception("Almanca şartı yakalanmadı.");
        if (!InternationalJobFilter.RequiresGerman("Analyst", english + " Sehr gute Deutschkenntnisse.")) throw new Exception("Deutschkenntnisse şartı yakalanmadı.");
        if (InternationalJobFilter.RequiresGerman("Analyst", english + " German is a plus.")) throw new Exception("İsteğe bağlı Almanca şart sayıldı.");
        if (!InternationalJobFilter.IsEntryLevel("Junior Data Analyst") || !InternationalJobFilter.IsEntryLevel("Software Engineering Intern") || !InternationalJobFilter.IsEntryLevel("Werkstudent Marketing"))
            throw new Exception("Yeni mezun ilanı tanınmadı.");
        if (InternationalJobFilter.IsEntryLevel("Internal Tools Engineer") || InternationalJobFilter.IsEntryLevel("Senior Data Analyst"))
            throw new Exception("Yeni mezun olmayan ilan yeni mezun sayıldı.");
        foreach (var (title, location, types, remote, expected) in new (string, string?, string[], bool, string?)[]
        {
            ("Junior Financial Controller", "Remote - European timezone", [], false, "uzaktan"), ("Senior CRM Manager", "Berlin/Remote", [], false, "uzaktan"),
            ("Backend Engineer (Remote)", "Zürich", [], false, "uzaktan"), ("Analyst", "Homeoffice", [], false, "uzaktan"), ("Analyst", "Berlin", [], true, "uzaktan"),
            ("Technical Support Engineer", "Hybrid - Maidenhead, UK", [], false, "hibrit"), ("Talent Partner", "London (hybrid)", [], true, "hibrit"), ("Analyst", "Berlin", ["Hybrid"], false, "hibrit"),
            ("Analyst", "London, Wandsworth Office", [], false, "ofis"), ("Analyst (On-site)", "Berlin", [], false, "ofis"),
            ("Analyst", "Berlin", ["Full-time"], false, null), ("Remote Sensing Engineer", "Bonn", [], false, null), ("Office Manager", "Berlin", [], false, null), ("Engineer (no remote)", null, [], false, null)
        })
            if (InternationalJobFilter.WorkModel(title, location, types, remote) != expected) throw new Exception($"Çalışma modeli yanlış: {title} / {location}");
        foreach (var (title, types, expected) in new (string, string[], string)[]
        {
            ("Lead Group Internal Auditor", ["Indefinite contract (unbefristeter arbeitsvertrag)", "manager"], "tam_zamanli"), ("International Sales Manager", ["Full-time"], "tam_zamanli"),
            ("Legal Intern", [], "staj"), ("Marketing", ["Internship (praktikumsvertrag)"], "staj"), ("Interns wanted", [], "staj"),
            ("Spa Manager", ["Permanent employment contract (open-ended contract)"], "tam_zamanli"), ("Analyst", ["Permanent", "Contract"], "sozlesmeli"),
            ("Analyst", ["Freelancer / independent contractor"], "sozlesmeli"), ("Analyst", ["Part-time fixed-term"], "yari_zamanli"), ("Analyst", ["Unbefristeter arbeitsvertrag"], "tam_zamanli")
        })
            if (InternationalJobFilter.EmploymentType(title, types) != expected) throw new Exception($"Çalışma türü yanlış: {title} / {string.Join(", ", types)}");
        foreach (var (raw, expected) in new[]
        {
            ("Dear [Hiring Manager],\n\nI build APIs. I worked at [Company] for years.\n\nSincerely,\n[Name]\n[Contact Information]", "Dear Hiring Team,\n\nI build APIs.\n\nSincerely,"),
            ("[Tarih]\n\nSayın [Yetkili Adı],\n\nReact ile çalışıyorum.\n\nSaygılarımla,\n[Ad Soyad]", "Sayın Yetkili,\n\nReact ile çalışıyorum.\n\nSaygılarımla,"),
            ("Temiz metin (2025).", "Temiz metin (2025).")
        })
            if (CoverLetterText.RemovePlaceholders(raw) != expected) throw new Exception($"Ön yazıda boş alan kaldı: {CoverLetterText.RemovePlaceholders(raw)}");
        var plain = InternationalJobFilter.ToPlainText("<p>SQL &amp; Python</p><ul><li>Docker</li></ul>");
        var escaped = InternationalJobFilter.ToPlainText("&lt;div&gt;&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;&lt;/div&gt;");
        if (escaped.Contains('<') || escaped != "Build & ship") throw new Exception("Kaçışlı HTML düz metne çevrilemedi.");
        if (plain.Contains('<') || !plain.Contains("SQL & Python") || !plain.Contains("Docker")) throw new Exception("HTML düz metne çevrilemedi.");
    }
}
