import { careerProfileApi } from '../profile/api/careerProfileApi.js';
import { careerToForm, careerToPayload } from '../profile/components/CareerProfileFields.jsx';
import { searchKey } from '../../shared/i18n/catalogName.js';

/** Hedef mesleği kariyer profiline yazar; diğer hedef bilgilerine dokunmaz. */
export async function saveTargetTitle(runAuthenticated, title) {
  await runAuthenticated(async (token) => {
    const profile = await careerProfileApi.getCareerProfile(token);
    if (profile.targetTitle === title) return;
    await careerProfileApi.updateCareerProfile(token, { ...careerToPayload(careerToForm(profile)), targetTitle: title });
  });
}

/** Yazılan ad listedeki bir mesleğin Türkçe veya İngilizce adıysa o mesleği döndürür. */
export function findRole(roles, title) {
  const wanted = searchKey(title).trim();
  return roles.find((role) => searchKey(role.name) === wanted || (role.nameEn && searchKey(role.nameEn) === wanted)) ?? null;
}

/** Meslek adı: 3-100 karakter ve en az üç harf. Bağlantı ve kod parçası kabul edilmez. */
export function roleTitleProblem(title) {
  const text = title.trim();
  if (!text) return 'required';
  if (text.length > 100) return 'tooLong';
  if ((text.match(/\p{L}/gu) ?? []).length < 3) return 'tooShort';
  return /[<>{}[\]\\]|https?:/i.test(text) ? 'characters' : '';
}
