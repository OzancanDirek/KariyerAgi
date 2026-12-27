using CareerPath.Api.Dtos.Roadmap;
using CareerPath.Api.Infrastructure.Gemini;
using CareerPath.Api.Utils;

namespace CareerPath.Api.Services.Roadmap;

/// <summary>
/// Yapay zekâ yalnızca görevlerin içeriğini ve öğrenme sırasını üretir. Haftalara dağıtma, saat bütçesi ve
/// biçim düzeltmeleri burada yapılır; böylece plan, modelin hesap hatası yüzünden reddedilmez.
/// </summary>
public static class RoadmapScheduler
{
    public const int MaxTasksPerWeek = 2;
    private const int MaxTasks = 32;

    public static int Capacity(int weeks, int weeklyHours) => Math.Min(MaxTasks, weeks * Math.Min(MaxTasksPerWeek, weeklyHours));

    /// <summary>Süreye sığan eksik beceriler; sığmıyorsa meslek için temel olanlar önce gelir.</summary>
    public static List<RoadmapSkillResponse> SelectSkills(IEnumerable<RoadmapSkillResponse> missing, int weeks, int weeklyHours) =>
        missing.OrderByDescending(skill => skill.Required).Take(Capacity(weeks, weeklyHours)).ToList();

    public static int TaskCount(int skillCount, int weeks, int weeklyHours) => Math.Min(Capacity(weeks, weeklyHours), Math.Max(skillCount, weeks));

    /// <summary>Her beceri için en az bir geçerli görev yoksa null döner; çağıran yeniden dener.</summary>
    public static GeneratedRoadmapPlan? Build(GeneratedRoadmapPlan? raw, IReadOnlyList<RoadmapSkillResponse> skills, int weeks, int weeklyHours)
    {
        var ids = skills.Select(skill => skill.Id).ToHashSet();
        var tasks = (raw?.Tasks ?? []).Where(task => task is not null && ids.Contains(task.SkillId)).Select(Clean).OfType<GeneratedRoadmapTask>().ToList();
        if (ids.Any(id => tasks.All(task => task.SkillId != id))) return null;

        // Fazla görev varsa, becerisinin tek görevi olmayanlar sondan çıkarılır.
        for (var index = tasks.Count - 1; index >= 0 && tasks.Count > Capacity(weeks, weeklyHours); index--)
        {
            if (tasks.Count(task => task.SkillId == tasks[index].SkillId) > 1) tasks.RemoveAt(index);
        }

        for (var index = 0; index < tasks.Count; index++)
        {
            tasks[index].Week = tasks.Count <= weeks ? index + 1 : index * weeks / tasks.Count + 1;
        }
        foreach (var week in tasks.GroupBy(task => task.Week))
        {
            var left = weeklyHours;
            var remaining = week.Count();
            foreach (var task in week.OrderBy(task => task.EstimatedHours))
            {
                task.EstimatedHours = Math.Clamp(task.EstimatedHours, 1, left / remaining);
                left -= task.EstimatedHours;
                remaining--;
            }
        }
        return new GeneratedRoadmapPlan { Tasks = tasks };
    }

    private static GeneratedRoadmapTask? Clean(GeneratedRoadmapTask task)
    {
        var title = Shorten(task.Title, 100);
        var description = Shorten(task.Description, 400);
        if (title is null || title.Length < 10 || description is null || description.Length < 30) return null;
        return new GeneratedRoadmapTask
        {
            SkillId = task.SkillId,
            Title = title,
            Description = description,
            Type = task.Type is "arastirma" or "pratik" or "proje" ? task.Type : "pratik",
            Priority = task.Priority is "yuksek" or "orta" or "dusuk" ? task.Priority : "orta",
            EstimatedHours = task.EstimatedHours,
            Steps = (task.Steps ?? []).Select(step => Shorten(step, 200)).OfType<string>().Take(5).ToList(),
            Why = Shorten(task.Why, 400),
            ExpectedOutput = Shorten(task.ExpectedOutput, 400)
        };
    }

    private static string? Shorten(string? value, int max)
    {
        var text = StringUtils.TrimToNull(value);
        if (text is null || text.Length <= max) return text;
        var cut = text[..(max - 1)];
        var space = cut.LastIndexOf(' ');
        return (space > max / 2 ? cut[..space] : cut).TrimEnd() + "…";
    }
}
