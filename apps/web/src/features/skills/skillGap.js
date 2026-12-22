const key = (name) => (name ?? '').trim().toLocaleLowerCase('tr-TR');

/** Sunucunun ilan karşılaştırması: hangi beceriler sende var, hangileri eksik. */
export function jobSkillGap(match) {
  return { have: match?.matchedSkills ?? [], missing: match?.missingSkills ?? [] };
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
