using System.Text.Json;
using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Services.Roadmap;

public static class ReadyPlanChecks
{
    public static void Run()
    {
        var root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../api/Content"));
        var plans = ReadyRoadmapPlans.FromDirectory(Path.Combine(root, "readyplans"));
        var roles = JsonDocument.Parse(File.ReadAllText(Path.Combine(root, "roles", "roles.json"))).RootElement.GetProperty("roles").EnumerateArray().ToList();
        if (!plans.All.Any()) throw new Exception("Hazır plan bulunamadı.");

        foreach (var plan in plans.All)
        {
            if (!roles.Any(item => item.GetProperty("tr").GetString() == plan.Role)) throw new Exception($"Hazır plan rolü roles.json içinde yok: {plan.Role}");
            var role = roles.First(item => item.GetProperty("tr").GetString() == plan.Role);
            var known = role.GetProperty("core").EnumerateArray().Concat(role.GetProperty("rec").EnumerateArray()).Select(item => item.GetString()!).ToHashSet();
            if (plan.Tasks.Count is < 3 or > 8 || plan.Tasks.Select(task => task.Skill).Distinct().Count() != plan.Tasks.Count)
                throw new Exception($"{plan.Role}: görev sayısı veya beceri tekrarı geçersiz.");
            foreach (var task in plan.Tasks)
            {
                if (!known.Contains(task.Skill)) throw new Exception($"{plan.Role}: bilinmeyen beceri {task.Skill}");
                if (task.Type is not ("arastirma" or "pratik" or "proje") || task.Priority is not ("yuksek" or "orta" or "dusuk") || task.Hours is < 1 or > ReadyRoadmapPlans.MaxWeeklyHours)
                    throw new Exception($"{plan.Role}/{task.Skill}: tür, öncelik veya saat geçersiz.");
                foreach (var text in new[] { task.Tr, task.En })
                {
                    if (text.Title.Length is < 10 or > 100 || text.Description.Length is < 30 or > 400 || text.Steps.Count is < 3 or > 5 ||
                        text.Steps.Any(step => step.Length is 0 or > 200) || text.Why.Length is 0 or > 400 || text.ExpectedOutput.Length is 0 or > 400)
                        throw new Exception($"{plan.Role}/{task.Skill}: metin sınırları aşıldı.");
                }
            }

            var skills = plan.Tasks.Select(task => new RoadmapSkillResponse { Id = Guid.NewGuid(), Name = task.Skill }).ToList();
            foreach (var language in new[] { "tr", "en" })
            {
                var built = ReadyRoadmapPlans.Build(plan, skills, language);
                if (built.Count != plan.Tasks.Count || built.Max(task => task.Week) > 8 ||
                    built.GroupBy(task => task.Week).Any(group => group.Count() > ReadyRoadmapPlans.MaxTasksPerWeek || group.Count() > 1 && group.Sum(task => task.EstimatedHours) > ReadyRoadmapPlans.MaxWeeklyHours))
                    throw new Exception($"{plan.Role}: haftalara dağıtım kuralları bozuldu.");
                var other = language == "en" ? "tr" : "en";
                if (built.Any(task => task.Translations?[other] is null)) throw new Exception($"{plan.Role}: karşı dil çevirisi eksik.");
            }

            var partial = ReadyRoadmapPlans.Build(plan, skills.Take(1).ToList(), "tr");
            if (partial.Count != 1 || partial[0].Week != 1) throw new Exception($"{plan.Role}: kısmi eksik beceri kümesi hatalı.");
        }
        Console.WriteLine("Hazır roadmap planları (TR/EN içerik, beceri adları, hafta dağılımı) doğrulandı.");
    }
}
