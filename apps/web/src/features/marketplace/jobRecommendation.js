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

export function explainJob(job, profile, selectedSkills, language = 'tr', translateSkill = (skill) => skill) {
  if (!profile) { return []; }
  const reasons = [];
  if (mentions(job.title, profile.targetTitle)) {
    reasons.push(language === 'en' ? `The job title mentions your target role, “${profile.targetTitle}”.` : `Hedeflediğin “${profile.targetTitle}” rolü ilan başlığında geçiyor.`);
  }
  const matchedSkills = selectedSkills.filter((skill) => mentions(`${job.title} ${job.description}`, skill)).slice(0, 4);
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

// Uluslararası ilanlar: hedef rol başlıkta ya da kayıtlı beceriler ilanda geçiyorsa "uygun" sayılır.
// onlyRelevant=false iken uygun olmayanlar da listelenir, uygun olanlar öne alınır.
export function rankInternationalJobs(jobs, profile, selectedSkills, { onlyRelevant = true, limit = Infinity, sortByScore = true } = {}) {
  if (!profile && onlyRelevant) { return []; }
  return jobs
    .map((job) => {
      const skills = selectedSkills.filter((skill) => mentions(`${job.title} ${job.description}`, skill));
      const role = profile ? mentions(job.title, profile.targetTitle) : false;
      return { job, score: skills.length + (role ? 3 : 0), relevant: role || skills.length > 0 };
    })
    .filter((item) => item.relevant || !onlyRelevant)
    .sort((a, b) => (sortByScore ? b.score - a.score : 0))
    .slice(0, limit)
    .map((item) => item.job);
}

export function skillsInJob(job, skills) {
  const content = `${job.title} ${job.description}`;
  return skills.filter((skill) => mentions(content, skill));
}

// Her beceri kaç ilanda geçiyor; hiç geçmeyenler çıkarılır, en sık geçenler başta.
export function marketDemand(jobs, skills) {
  return skills
    .map((name) => ({ name, count: jobs.filter((job) => mentions(`${job.title} ${job.description}`, name)).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
