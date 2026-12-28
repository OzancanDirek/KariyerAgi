using System.Text.Json.Nodes;
using CareerPath.Api.Services.Quiz;

/// <summary>Yapay zekâ testinin kalite denetimi: bozuk, tekrarlı ve cevabı doğrulanamayan soru banka kaydına girmez.</summary>
public static class QuizDraftChecks
{
    public static void Run()
    {
        var questions = Enumerable.Range(0, 8).Select(index => Question(index)).ToList();
        questions.Add(Question(3)); // tekrar
        var broken = Question(20); broken.Options!.RemoveAt(3); questions.Add(broken);
        var same = Question(21); same.Options![1] = same.Options[0]; questions.Add(same);
        var all = Question(22); all.Options![3] = Both("Hepsi", "All of the above"); questions.Add(all);
        var blank = Question(23); blank.Explanation = Both("Açıklama", ""); questions.Add(blank);
        var formed = QuizDraftBuilder.WellFormed(questions);
        Equal(8, formed.Count, "bozuk ve tekrarlı sorular elenmeli");

        var solved = formed.Select((question, index) => (question, index)).ToDictionary(item => item.index, item => item.question.Answer);
        solved[2] = (solved[2] + 1) % 4; // farklı cevap
        solved[5] = -1; // belirsiz
        solved.Remove(7); // cevapsız
        var agreed = QuizDraftBuilder.Agreed(formed, solved);
        Equal(5, agreed.Count, "cevabı doğrulanamayan sorular elenmeli");

        var section = new QuizSectionDraft { Title = Both("Bölüm", "Section"), Lesson = [Both("Anlatım", "Lesson")] };
        var second = Enumerable.Range(30, 5).Select(index => Question(index)).ToList();
        var bank = QuizDraftBuilder.Build("Maden planlama", "Mine planning", [(section, agreed), (section, second)], new Random(7))
            ?? throw new InvalidOperationException("Geçerli test kaydedilebilir olmalı.");
        if (bank["published"]!.GetValue<bool>() || !bank["practice"]!.GetValue<bool>()) throw new InvalidOperationException("Yapay zekâ testi onaysız yayınlanmamalı.");
        foreach (var question in bank["sections"]!.AsArray().SelectMany(item => item!["questions"]!.AsArray()))
        {
            var correct = question!["options"]![question["answer"]!.GetValue<int>()]!["tr"]!.GetValue<string>();
            if (!correct.StartsWith("Doğru", StringComparison.Ordinal)) throw new InvalidOperationException("Seçenekler karışınca cevap anahtarı kaydı.");
        }
        if (QuizDraftBuilder.Build("X", null, [(section, agreed.Take(4).ToList()), (section, second)], new Random(1)) is not null)
            throw new InvalidOperationException("Yetersiz sorulu test kaydedilmemeli.");
        if (QuizDraftBuilder.Build("X", null, [(section, agreed), (section, agreed)], new Random(1)) is not null)
            throw new InvalidOperationException("Bölümler arasında tekrarlı soru sayılmamalı.");

        var skill = Guid.Parse("0123abcd-0000-0000-0000-000000000000");
        Equal("ai-is-sagligi-ve-guvenligi-0123abcd", QuizBankGenerator.BankId("İş sağlığı ve güvenliği", skill), "test kodu");
        foreach (var name in new[] { "C#", "C++", "R", "5S uygulaması", new string('ş', 80) })
            if (!QuizBankStore.ValidId(QuizBankGenerator.BankId(name, skill))) throw new InvalidOperationException($"Test kodu geçersiz: {name}");
        Console.WriteLine("Yapay zekâ testinin kalite, cevap anahtarı ve onay kuralları doğrulandı.");
    }

    private static BilingualText Both(string turkish, string english) => new() { Tr = turkish, En = english };

    private static QuizQuestionDraft Question(int index)
    {
        var options = Enumerable.Range(0, 4).Select(option => Both($"Yanlış {index}-{option}", $"Wrong {index}-{option}")).ToList();
        options[index % 4] = Both($"Doğru {index}", $"Right {index}");
        return new QuizQuestionDraft { Prompt = Both($"Soru {index} nedir?", $"What is question {index}?"), Options = options, Answer = index % 4, Explanation = Both("Çünkü", "Because") };
    }

    private static void Equal<T>(T expected, T actual, string name)
    {
        if (!EqualityComparer<T>.Default.Equals(expected, actual)) throw new InvalidOperationException($"{name}: beklenen {expected}, bulunan {actual}");
    }
}
