using CareerPath.Api.Dtos.Recruitment;
using CareerPath.Api.Exceptions;
using CareerPath.Api.Repositories.Skill;
using CareerPath.Api.Services.InternationalJob;
using CareerPath.Api.Services.Job;
using CareerPath.Api.Services.Skill;
using CareerPath.Api.Utils;
using CareerPath.Api.Validation;

public static class SkillMatchChecks
{
    public static void Run()
    {
        var content = Path.Combine(FindApi(), "Content", "skills");
        var names = new SkillNameCatalog(File.ReadAllText(Path.Combine(content, "skill_names_en.json")), File.ReadAllText(Path.Combine(content, "skill_aliases.json")));

        // 2. madde: İngilizce ad, eş anlamlı, Türkçe harf farkı.
        Mentions("Experience with market research and SQL.", "SQL", true);
        Mentions("REST API geliştirme", "rest apı", true);
        Mentions("İLETİŞİM becerisi", "iletişim", true);
        Mentions("Strong C# and .NET", "C#", true);
        Mentions("MySQL administration", "SQL", false);
        Mentions("JavaScript developer", "Java", false);
        Mentions("You excel at teamwork and react to change", "Excel", false);
        Mentions("You excel at teamwork and react to change", "React", false);
        Mentions("React ve Excel bilgisi", "Excel", true);
        Mentions("We go fast", "Go", false);

        // 3. madde: aynı metin, tek sonuç.
        JobSkillMatchService.SkillTerms Term(string name, bool owned, bool roadmap = false) => new(name, names.Terms(name), owned, roadmap);
        var (matched, missing) = JobSkillMatchService.Compare("We need good communication, KPIs, SQL and market research.",
            [Term("SQL", true), Term("İletişim", false), Term("Performans göstergeleri belirleme", false), Term("Pazar araştırması", false, true), Term("Docker", false)]);
        if (!matched.SequenceEqual(["SQL"]) || missing.Count != 3 || missing[0] != "Pazar araştırması")
            throw new Exception($"İngilizce ilan eşleşmesi hatalı: {string.Join(',', matched)} / {string.Join(',', missing)}");

        // 8. madde: test şartı başka adla atlatılamaz.
        var sql = new SkillRepository.SkillRow { Id = Guid.NewGuid(), Name = "SQL" };
        var listening = new SkillRepository.SkillRow { Id = Guid.NewGuid(), Name = "Aktif dinleme" };
        var aliases = new[] { new SkillRepository.SkillAliasRow { SkillId = sql.Id, Name = "Structured Query Language" } };
        foreach (var (written, expected) in new[] { ("sql", sql), ("S\u200BQL", sql), (" structured  query language ", sql), ("Active Listening", listening), ("AKTİF DİNLEME", listening), ("AKTIF DINLEME", listening) })
            if (names.Find(written, [sql, listening], aliases) != expected) throw new Exception($"'{written}' katalogdaki beceriye yönlenmedi.");
        if (names.Find("Kaligrafi", [sql, listening], aliases) is not null) throw new Exception("Katalogda olmayan beceri yanlış eşleşti.");

        // 9. madde: anlamsız metin.
        Meaningful("test test test test test test", false);
        Meaningful("123456789012345678901234567890", false);
        Meaningful("aaaaaaaaaaaaaaaaaaaaaaaaaaaa", false);
        Meaningful("\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B", false);
        Meaningful("Docker ile üç servis yayınladım.", true);
        Meaningful("I built a dashboard with React.", true);

        // 1 ve 16. madde: hazırlık kaydı.
        var jobId = "067063ea-449d-407e-866b-df8193ed8396";
        if (JobPreparationValidator.JobId(jobId.ToUpperInvariant()) != jobId) throw new Exception("İlan kimliği sadeleştirilmedi.");
        JobPreparationValidator.JobId("arbeitnow:senior-data-analyst-berlin-123");
        foreach (var bad in new[] { "", "x", "arbeitnow:", "arbeitnow:a b", "baska:site", "arbeitnow:a/../b", "arbeitnow:a&select=*" }) Rejected(() => JobPreparationValidator.JobId(bad), bad);
        Rejected(() => JobPreparationValidator.Normalize(jobId, new JobPreparationRequest()), "boş istek");
        if (JobPreparationValidator.Normalize(jobId, new JobPreparationRequest { Applied = true }).Applied is not null) throw new Exception("Pathora ilanında başvuru elle işaretlendi.");
        if (JobPreparationValidator.Normalize("arbeitnow:a-1", new JobPreparationRequest { Applied = true }).Applied != true) throw new Exception("Yurt dışı başvurusu saklanmadı.");

        // 4. madde: sayfalama.
        var jobs = Enumerable.Range(1, 45).Select(i => new InternationalJobResponse($"arbeitnow:{i}", $"Job {i}", "Acme", i % 2 == 0 ? "Berlin" : "Paris", "uzaktan", "tam_zamanli", "", [], null, "https://x.example", i % 5 == 0, "Arbeitnow", "")).ToList();
        var last = InternationalJobPage.Create(jobs, new InternationalJobQuery { Page = 3 });
        if (last.Items.Count != 5 || last.Total != 45 || last.HasMore || last.Items[0].Id != "arbeitnow:41") throw new Exception("Son sayfa hatalı.");
        var filtered = InternationalJobPage.Create(jobs, new InternationalJobQuery { Limit = 10, Search = "BERLİN", EntryLevel = true });
        if (filtered.Total != 4 || filtered.HasMore) throw new Exception("Süzme sayfalamadan önce yapılmalı.");
        Rejected(() => InternationalJobPage.Create(jobs, new InternationalJobQuery { Limit = 51 }), "limit 51");
        Rejected(() => InternationalJobPage.Create(jobs, new InternationalJobQuery { Page = 0 }), "sayfa 0");

        foreach (var text in new[] { "Fluent in English and French.", "French-speaking customer agent", "You are fluent in English and German", "C1 French", "Maîtrise du français", "Dutch language skills are needed", "German is a must" })
            if (!InternationalJobFilter.RequiresOtherLanguage("Agent", text)) throw new Exception($"Dil şartı yakalanmadı: {text}");
        foreach (var text in new[] { "French is a plus.", "Fluent English, German is a plus", "French language skills are a plus", "Fluent in English. German would be nice", "Our French office in Paris", "Strong German engineering is not our style", "Fluent in English or German" })
            if (InternationalJobFilter.RequiresOtherLanguage("Agent", text) != (text.StartsWith("Strong German"))) throw new Exception($"İsteğe bağlı dil şart sayıldı: {text}");

        Console.WriteLine("Beceri eşleşmesi, hazırlık, sayfalama ve metin kuralları doğrulandı.");
    }

    private static void Mentions(string source, string phrase, bool expected)
    {
        if (SkillTextMatcher.Mentions(source, phrase) != expected) throw new Exception($"'{phrase}' araması hatalı: {source}");
    }

    private static void Meaningful(string text, bool expected)
    {
        if (TextSanitizer.HasMeaningfulLetters(text, 20) != expected) throw new Exception($"Anlamlı metin denetimi hatalı: {text}");
    }

    private static void Rejected(Action action, string label)
    {
        try { action(); }
        catch (ApiException) { return; }
        throw new Exception($"Reddedilmeliydi: {label}");
    }

    private static string FindApi()
    {
        for (var folder = new DirectoryInfo(Directory.GetCurrentDirectory()); folder is not null; folder = folder.Parent)
        {
            if (Directory.Exists(Path.Combine(folder.FullName, "Content", "skills"))) return folder.FullName;
            var api = Path.Combine(folder.FullName, "apps", "api");
            if (Directory.Exists(Path.Combine(api, "Content", "skills"))) return api;
        }
        throw new Exception("apps/api klasörü bulunamadı. Kontrolü proje klasöründen çalıştırın.");
    }
}
