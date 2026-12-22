function normalize(value) {
  return (value ?? '').toLocaleLowerCase('tr-TR').normalize('NFKC').replace(/\s+/g, ' ').trim();
}

function mentions(text, phrase) {
  const term = normalize(phrase);
  if (term.length < 3) { return false; }
  const source = normalize(text);
  let index = source.indexOf(term);
  while (index !== -1) {
    const before = index === 0 ? '' : source[index - 1];
    const after = source[index + term.length] ?? '';
    if (!/[\p{L}\p{N}]/u.test(before) && !/[\p{L}\p{N}]/u.test(after)) { return true; }
    index = source.indexOf(term, index + 1);
  }
  return false;
}

export function explainJob(job, profile, skillsInListing, language = 'tr', translateSkill = (skill) => skill) {
  if (!profile) { return []; }
  const reasons = [];
  if (mentions(job.title, profile.targetTitle)) {
    reasons.push(language === 'en' ? `The job title mentions your target role, “${profile.targetTitle}”.` : `Hedeflediğin “${profile.targetTitle}” rolü ilan başlığında geçiyor.`);
  }
  const matchedSkills = skillsInListing.slice(0, 4);
  if (matchedSkills.length) {
    reasons.push(language === 'en' ? `The listing mentions your saved skills: ${matchedSkills.map(translateSkill).join(', ')}.` : `Kaydettiğin beceriler ilanda geçiyor: ${matchedSkills.join(', ')}.`);
  }
  if (profile.workModels?.includes(job.workModel)) {
    reasons.push(language === 'en' ? 'The work model matches one of your preferences.' : 'İlanın çalışma modeli tercihlerinden biriyle aynı.');
  }
  if (profile.preferredLocations?.some((location) => mentions(job.location, location))) {
    reasons.push(language === 'en' ? 'The location matches one of your preferred places.' : 'İlanın konumu tercih ettiğin yerlerden biriyle aynı.');
  }
  return reasons;
}

// Hedef rol başlıkta ya da kayıtlı beceriler ilanda geçiyorsa ilan "uygun" sayılır. Eşleşmeler sunucudan gelir.
// onlyRelevant=false iken uygun olmayanlar da listelenir, uygun olanlar öne alınır.
export function rankInternationalJobs(jobs, matchByJob, { onlyRelevant = true, sortByScore = true } = {}) {
  return jobs
    .map((job) => {
      const match = matchByJob.get(job.id);
      const count = match?.matchedSkills?.length ?? 0;
      return { job, score: count + (match?.targetRoleMatch ? 3 : 0), relevant: Boolean(match?.targetRoleMatch) || count > 0 };
    })
    .filter((item) => item.relevant || !onlyRelevant)
    .sort((a, b) => (sortByScore ? b.score - a.score : 0))
    .map((item) => item.job);
}

// Her beceri kaç ilanda geçiyor; en sık geçenler başta. field: matchedSkills veya missingSkills.
export function marketDemand(matches, field) {
  const counts = new Map();
  matches.forEach((match) => match[field]?.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1)));
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
