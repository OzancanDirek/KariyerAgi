using CareerPath.Api.Services.InternationalJob;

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
        var plain = InternationalJobFilter.ToPlainText("<p>SQL &amp; Python</p><ul><li>Docker</li></ul>");
        var escaped = InternationalJobFilter.ToPlainText("&lt;div&gt;&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;&lt;/div&gt;");
        if (escaped.Contains('<') || escaped != "Build & ship") throw new Exception("Kaçışlı HTML düz metne çevrilemedi.");
        if (plain.Contains('<') || !plain.Contains("SQL & Python") || !plain.Contains("Docker")) throw new Exception("HTML düz metne çevrilemedi.");
    }
}
