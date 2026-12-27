using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Services.Roadmap;

public static class RoadmapSchedulerChecks
{
    public static void Run()
    {
        // Ekrandan ve API'den seçilebilen her süre için, modelin kötü saat/uzunluk/tür değerleri bile geçerli plana dönüşmeli.
        for (var skillCount = 1; skillCount <= 40; skillCount++)
        for (var weeks = 2; weeks <= 8; weeks++)
        for (var hours = 1; hours <= 20; hours++)
        {
            var missing = Enumerable.Range(0, skillCount).Select(index => new RoadmapSkillResponse { Id = Guid.NewGuid(), Name = $"B{index}", Required = index % 3 == 0 }).ToList();
            var skills = RoadmapScheduler.SelectSkills(missing, weeks, hours);
            var count = RoadmapScheduler.TaskCount(skills.Count, weeks, hours);
            foreach (var extra in new[] { 0, 5 })
            {
                var raw = new GeneratedRoadmapPlan { Tasks = Enumerable.Range(0, count + extra).Select(index => Task(skills[index % skills.Count].Id, index)).ToList() };
                var plan = RoadmapScheduler.Build(raw, skills, weeks, hours) ?? throw new Exception("Geçerli yanıt plana dönüşmedi.");
                RoadmapTaskServiceImpl.ValidatePlan(plan, skills, weeks, hours);
                var used = plan.Tasks.Select(task => task.Week).Distinct().OrderBy(week => week).ToList();
                if (!used.SequenceEqual(Enumerable.Range(1, used.Count))) throw new Exception("Planda boş hafta kaldı.");
            }
        }
        var two = new[] { new RoadmapSkillResponse { Id = Guid.NewGuid() }, new RoadmapSkillResponse { Id = Guid.NewGuid() } };
        if (RoadmapScheduler.Build(new GeneratedRoadmapPlan { Tasks = [Task(two[0].Id, 0), Task(Guid.NewGuid(), 1)] }, two, 4, 4) is not null
            || RoadmapScheduler.Build(null, two, 4, 4) is not null) throw new Exception("Eksik beceri içeren yanıt kabul edildi.");
        Console.WriteLine("Yol haritası haftalara dağıtma kuralları doğrulandı.");
    }

    private static GeneratedRoadmapTask Task(Guid skill, int index) => new()
    {
        SkillId = skill, Week = 99, Title = "Uygulamalı görev " + new string('a', index % 2 * 150), Description = string.Join(' ', Enumerable.Repeat("Somut bir çıktı hazırla.", 2 + index % 3 * 12)),
        Type = index % 4 == 0 ? "bilinmiyor" : "pratik", Priority = index % 5 == 0 ? "" : "orta", EstimatedHours = index % 7 * 9,
        Steps = Enumerable.Repeat(index % 2 == 0 ? "Adım" : new string('b', 300), index % 8).ToList(), Why = new string('c', index % 3 * 300)
    };
}
