import { skillsInJob } from '../marketplace/jobRecommendation.js';

const key = (name) => (name ?? '').trim().toLocaleLowerCase('tr-TR');
const unique = (names) => [...new Map(names.map((name) => [key(name), name])).values()];

/** Bir ilanın metninde geçen becerilerden hangileri kullanıcıda var, hangileri yok. */
export function jobSkillGap(job, skills, match) {
  const inText = new Set(skillsInJob(job, skills.map((skill) => skill.name)).map(key));
  const owned = new Set(skills.filter((skill) => skill.selected).map((skill) => key(skill.name)));
  const have = unique([...(match?.matchedSkills ?? []), ...skills.filter((skill) => skill.selected && inText.has(key(skill.name))).map((skill) => skill.name)]);
  const missing = unique([...(match?.missingSkills ?? []), ...skills.filter((skill) => !skill.selected && inText.has(key(skill.name))).map((skill) => skill.name)])
    .filter((name) => !owned.has(key(name)));
  return { have, missing };
}

/** Becerinin Pathora'da dersi ve testi varsa bankasını döndürür. */
export function courseFor(name, banks) {
  return banks.find((bank) => key(bank.skillName) === key(name)) ?? null;
}

export function findSkill(name, skills) {
  return skills.find((skill) => key(skill.name) === key(name)) ?? null;
}

/** Yalnızca sunucuda puanlanan ve geçilen beceri testleri; her beceri bir kez, en yeni tarihle. */
export function verifiedSkills(attempts, skills, banks) {
  const found = new Map();
  attempts.filter((item) => item.sinav_turu === 'skill_gate' && item.gecti_mi && item.dogrulandi_mi !== false).forEach((item) => {
    const name = skills.find((skill) => skill.id === item.beceri_id)?.name ?? banks.find((bank) => bank.id === item.banka_kodu)?.skillName;
    if (name && !found.has(key(name))) found.set(key(name), { name, date: item.olusturma_tarihi });
  });
  return [...found.values()];
}
