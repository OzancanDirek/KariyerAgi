// Bütün rollerin bütün ekranları: hata, taşma, karışık dil. Her ekran 8 genişlikte ölçülür.
import { test, expect, signIn, settled, richCandidate, account, employer, withCv, SCREENS, must } from './helpers.mjs';
const WIDTHS = [320, 375, 390, 768, 1024, 1366, 1440, 1920];
const TURKISH = /[ğşıİĞŞ]|\b(ve|için|ile|bir|Kaydet|Ekle|Sil|Vazgeç|Kapat|Devam|Beceri|Becerilerim|Yükle|Hata|Seç|Tarih|Hafta|Ders|Soru|Aday|Şirket|Kaynak|Görev|Henüz|Yeni|Tamam)\b/;
const ENGLISH = /\b(Save|Cancel|Delete|Loading|Close|Submit|Search|Required|Skills?|Experience|Education|Upload|Remove|Edit|Week|Course|Lesson|Question|Company|Candidate|Resources?|Next|Back|Undefined|null|NaN)\b|undefined|\[object/;
const made = {};
async function user(role, language) {
  const key = `${role}-${language}`; if (made[key]) return made[key]; const english = language === 'en';
  if (role === 'aday') { const candidate = await richCandidate({ english }); const admin = await account('yonetici'); const boss = await employer(admin, english ? { title: 'React Developer', description: 'We are looking for a developer who knows React and SQL and communicates well with the team.', location: 'London' } : {}); must(await candidate.post(`/jobs/${boss.job.id}/applications`, { cvFileId: candidate.cv.id })); return made[key] = candidate; }
  const admin = await account('yonetici', english ? { ad: 'Ada', soyad: 'Admin' } : {}); if (role === 'yonetici') { const pending = await account('isveren'); must(await pending.post('/companies', { name: english ? 'Pending Co' : 'Bekleyen Şirket', description: 'x', sector: 'IT', location: 'London', website: null })); return made[key] = admin; }
  const boss = await employer(admin, english ? { title: 'React Developer', description: 'We are looking for a developer who knows React and SQL and communicates well with the team.', location: 'London' } : {}); if (english) must(await boss.put(`/companies/${boss.company.id}`, { name: 'Sample Company', description: 'A software team.', sector: 'Software', location: 'London', website: null }));
  const candidate = await account('aday', { ad: 'Alex', soyad: 'Sample' }); const cv = await withCv(candidate); const application = must(await candidate.post(`/jobs/${boss.job.id}/applications`, { cvFileId: cv.id })); if (!english) { await boss.put(`/jobs/${boss.job.id}/match-criteria`, { criteria: must(await boss.post(`/jobs/${boss.job.id}/match-criteria/draft`)).criteria }); await boss.post(`/applications/${application.id}/match`); } return made[key] = boss;
}
/** Ekranda görünen arayüz metni; açılır listelerdeki seçenekler ve erişilebilirlik adları dahildir. */
const visibleText = (page) => page.evaluate(() => {
  const parts = []; const walker = document.createTreeWalker(document.querySelector('#root'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const text = walker.currentNode.textContent.trim(); const holder = walker.currentNode.parentElement; if (text && !holder.closest('button[lang],script,style')) parts.push(text); }
  for (const element of document.querySelectorAll('#root [aria-label],#root [placeholder],#root [title]')) for (const name of ['aria-label', 'placeholder', 'title']) { const value = element.getAttribute(name); if (value && !element.closest('button[lang]') && !/Language/.test(value)) parts.push(`${name}: ${value}`); }
  return parts;
});
const allowed = /-[a-z0-9]{8}-\d+-\d+|Deneme Kişi|Sahipli|Yeni Ad|Bekleyen Ş|^Ş$|^Yazılım$|^İstanbul|Ekibimizde|Çığır|Sample|Editörü|Next\.js|Türkçe|İngilizce|React Ge|Şirket-|Örnek|Seramik|@|Alex Sample|BTK|Patika|Khan|YouTube|Udemy|Google|Coursera|Class Central|https?:|Pathora|\.(pdf|png)/;
let no = 0;
for (const [role, screens] of Object.entries(SCREENS)) for (const screen of screens) for (const language of ['tr', 'en']) {
  test(`WEB-SCR-${String(++no).padStart(3, '0')} [${role}] P1 /${screen} (${language}) hatasız açılır, 8 genişlikte taşmaz, tek dildedir`, async ({ page }) => {
    await signIn(page, await user(role, language), { language, screen }); await page.waitForTimeout(400);
    const text = await visibleText(page); expect(text.join(' ').length, 'boş ekran').toBeGreaterThan(150);
    const overflow = []; for (const width of WIDTHS) { await page.setViewportSize({ width, height: 800 }); await page.waitForTimeout(120); const found = await page.evaluate(() => { const wide = document.documentElement.scrollWidth - innerWidth; const cut = [...document.querySelectorAll('#root button, #root a, #root h1, #root h2, #root label')].filter((item) => { if (!item.offsetParent || item.closest('.overflow-x-auto,[class*=truncate]') || item.querySelector('[class*=truncate]')) return false; const box = item.getBoundingClientRect(); return box.width > 1 && !item.className.includes?.('sr-only') && (item.scrollWidth > item.clientWidth + 2 && getComputedStyle(item).display !== 'inline' || box.right > innerWidth + 1 || box.left < -1); }).map((item) => item.innerText.slice(0, 40)); return { wide, cut }; }); if (found.wide > 0 || found.cut.length) overflow.push({ width, ...found }); }
    const language_leaks = [...new Set(text)].filter((part) => (language === 'en' ? TURKISH : ENGLISH).test(part) && !allowed.test(part));
    expect.soft(overflow, 'taşan içerik').toEqual([]); expect.soft(language_leaks, 'yanlış dilde metin').toEqual([]);
  });
}
