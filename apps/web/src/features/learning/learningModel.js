import { searchKey } from '../../shared/i18n/catalogName.js';

/** Becerinin adresi: katalogdaysa kimliği, değilse adı. Bütün ekranlar aynı beceri sayfasını açar. */
export function skillQuery(skill) {
  return skill.skillId ? `?id=${encodeURIComponent(skill.skillId)}` : `?name=${encodeURIComponent(skill.name)}`;
}

export function skillFromQuery(query) {
  const params = new URLSearchParams(query);
  const id = params.get('id');
  return { skillId: /^[0-9a-f-]{36}$/i.test(id ?? '') ? id : null, name: (params.get('name') ?? '').trim().slice(0, 80) };
}

export function sameSkill(left, right) {
  if (left.skillId && right.skillId) return left.skillId === right.skillId;
  return searchKey(left.name).trim() === searchKey(right.name).trim();
}

function countJobs(name, matches) {
  const key = searchKey(name);
  return matches.filter((match) => [...(match.missingSkills ?? []), ...(match.matchedSkills ?? [])].some((item) => searchKey(item) === key)).map((match) => match.jobId);
}

/**
 * Yol haritası, beceri kataloğu, kaynaklar, testler ve ilanlar tek beceri listesinde birleşir.
 * Planım, Becerilerim, Kaynaklar ve beceri sayfası bu listeyi kullanır; sayılar her yerde aynı çıkar.
 */
export function buildSkills({ roadmap, map, resources = [], banks = [], attempts = [], matches = [] }) {
  const catalog = new Map((map?.skills ?? []).map((skill) => [skill.id, skill]));
  const byName = new Map((map?.skills ?? []).map((skill) => [searchKey(skill.name), skill]));
  const bankFor = new Map(banks.map((bank) => [searchKey(bank.skillName), bank]));

  const describe = (skill, known, role) => {
    const skillId = known && !known.custom ? known.id : skill.catalogSkillId ?? null;
    const bank = bankFor.get(searchKey(known?.name ?? skill.name)) ?? null;
    const passed = attempts.filter((item) => item.gecti_mi && (item.banka_kodu === bank?.id || (skillId && item.beceri_id === skillId)));
    return {
      key: skillId ?? `ad:${searchKey(skill.name)}`,
      skillId,
      name: known?.name ?? skill.name,
      nameEn: known?.nameEn ?? skill.nameEn ?? null,
      category: known?.category ?? skill.category ?? '',
      categoryId: known?.categoryId ?? null,
      inRole: Boolean(role),
      required: Boolean(role?.required),
      selected: Boolean(known?.selected || role?.selected),
      selectionId: known?.selectionId ?? null,
      suggestedFromCv: Boolean(known?.suggestedFromCv || role?.suggestedFromCv),
      resources: resources.filter((item) => skillId && item.skillId === skillId),
      bank,
      verified: passed.some((item) => item.sinav_turu === 'skill_gate' && item.dogrulandi_mi !== false),
      lessonsPassed: new Set(passed.filter((item) => item.sinav_turu === 'tutorial').map((item) => item.bolum_kodu)),
      jobIds: countJobs(known?.name ?? skill.name, matches),
    };
  };

  const role = (roadmap?.skills ?? []).map((skill) => describe(skill, catalog.get(skill.catalogSkillId) ?? byName.get(searchKey(skill.name)), skill));
  const inRole = new Set(role.map((skill) => skill.key));
  const others = (map?.skills ?? []).filter((skill) => skill.selected || skill.suggestedFromCv).map((skill) => describe(skill, skill, null)).filter((skill) => !inRole.has(skill.key));
  const seen = new Set();
  return [...role, ...others].filter((skill) => !seen.has(skill.key) && seen.add(skill.key));
}

/** Öğrenme sırası: önce meslek için temel olanlar, sonra ilanlarda en çok istenenler. */
export function skillsToLearn(skills) {
  return skills.filter((skill) => skill.inRole && !skill.selected)
    .sort((a, b) => Number(b.required) - Number(a.required) || b.jobIds.length - a.jobIds.length);
}

/** Yapay zekânın yazdığı metin ekran diliyle aynı mı? Emin olunamayan metin gösterilmez, genel metin kullanılır. */
export function inLanguage(text, language) {
  const words = (text ?? '').toLocaleLowerCase('tr-TR');
  if (!words.trim()) return false;
  const turkish = /[çğışöü]/.test(words) || /(^|\s)(ve|bir|için|ile|bu|olan)(\s|$)/.test(words);
  return language === 'tr' ? turkish : !turkish;
}
