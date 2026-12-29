import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { account, employer, roleId, withCv, gemini, control } from '../lib/api.mjs';
import { certificatePdf, PNG } from '../lib/pdf.mjs';
import { file } from '../lib/api.mjs';
export { expect, account, employer, withCv, gemini, control };

// Google yazı tipleri yerel paketten verilir: genişlikler canlıdakiyle aynı olur, test internete çıkmaz.
const FONTS = [['Bricolage Grotesque', 'bricolage-grotesque', 'opsz'], ['Instrument Sans', 'instrument-sans', 'wght']];
const LATIN_EXT = 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0';
export async function localFonts(context) {
  await context.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: FONTS.flatMap(([family, name, axis]) => ['latin-ext', 'latin'].map((subset) => `@font-face{font-family:'${family}';font-weight:400 700;font-display:swap;src:url(https://fonts.gstatic.com/${name}/${name}-${subset}-${axis}-normal.woff2) format('woff2');${subset === 'latin-ext' ? `unicode-range:${LATIN_EXT};` : 'unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+2190-2193,U+2212;'}}`)).join('\n') }));
  await context.route('https://fonts.gstatic.com/**', (route) => { const [, name, file] = new URL(route.request().url()).pathname.split('/'); return route.fulfill({ path: `node_modules/@fontsource-variable/${name}/files/${file}`, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }); });
}

/** Tarayıcı hatası, beyaz ekran veya beklenmeyen API 5xx yanıtı olan test başarısız sayılır. */
export const test = base.extend({
  context: async ({ context }, use) => { await localFonts(context); await use(context); },
  problems: [async ({ page }, use) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push(`sayfa hatası: ${error.message}`));
    page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource|net::ERR/.test(message.text())) problems.push(`konsol: ${message.text().slice(0, 300)}`); });
    page.on('response', (response) => { if (response.status() >= 500) problems.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`); });
    await use(problems);
    expect(problems, 'tarayıcı veya sunucu hatası').toEqual([]);
  }, { auto: true }],
});

export async function signIn(page, user, { language = 'tr', screen = '', setup = true } = {}) {
  if (setup && user.details?.rol === 'aday') await user.post('/career-profile/me/initial-setup/complete');
  await page.addInitScript(({ session, language: chosen }) => {
    if (!sessionStorage.getItem('__hazir')) { localStorage.setItem('careerpath.auth', JSON.stringify(session)); localStorage.setItem('careerpath:language', chosen); sessionStorage.setItem('__hazir', '1'); }
  }, { session: { accessToken: user.token, refreshToken: user.refreshToken, expiresIn: 3600, user: { id: user.id, email: user.email } }, language });
  await page.goto(`/${screen}`);
  await settled(page);
}
export async function settled(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await expect(page.locator('#root')).not.toBeEmpty();
}
export const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
export const must = (answer) => { if (answer.status >= 300) throw new Error(`${answer.status} ${answer.buffer}`); return answer.json; };

export const LONG = 'Çokuzunbirkurumadısatırsonunagelincebölünmesigerekenkelime';
/** Bütün ekranları dolu gösteren sentetik aday. */
export async function richCandidate({ english = false, long = false } = {}) {
  const user = await account('aday', english ? { ad: 'Alex', soyad: 'Sample' } : { ad: 'Işıl', soyad: 'Çağlayan' });
  const t = (tr, en) => (english ? en : tr) + (long ? ` ${LONG}` : '');
  must(await user.put('/career-profile/me', { title: t('Öğrenci', 'Student'), summary: t('Web geliştirme çalışıyorum.', 'I study web development.'), experienceLevel: 'baslangic', linkedInUrl: 'https://www.linkedin.com/in/ornek', gitHubUrl: 'https://github.com/ornek', portfolioUrl: null, targetTitle: 'Full-Stack Geliştirici', targetIndustry: english ? 'Software' : 'Yazılım', workModels: ['uzaktan', 'hibrit'], preferredLocations: [english ? 'Remote' : 'İstanbul'], targetSeniority: 'stajyer', careerNotes: t('Not', 'Note'), visibility: 'gizli' }));
  await user.put('/profile/me', { firstName: user.details.ad, lastName: user.details.soyad, phone: null, location: english ? 'London' : 'Muğla', photoUrl: null });
  must(await user.post('/experiences', { position: t('Stajyer Geliştirici', 'Intern Developer'), company: t('Örnek Yazılım', 'Sample Software'), employmentType: 'staj', workModel: 'hibrit', location: english ? 'London' : 'İstanbul', startDate: '2025-06-01', endDate: null, description: t('Ekran geliştirdim.', 'Built screens.') }));
  must(await user.post('/educations', { institution: t('Örnek Üniversitesi', 'Sample University'), degree: 'lisans', fieldOfStudy: english ? 'Information Systems' : 'Bilişim Sistemleri', startDate: '2022-09-01', endDate: '2027-06-30', gradeAverage: 3.2, gradeScale: 4, description: null }));
  must(await user.post('/projects', { name: t('Kariyer uygulaması', 'Career app'), description: t('Uygulama', 'An app'), role: english ? 'Developer' : 'Geliştirici', technologies: ['React', 'C#'], projectUrl: 'https://ornek.com', codeUrl: 'https://github.com/ornek/x', startDate: '2025-10-01', endDate: '2026-02-01' }));
  for (const [name, bytes, type] of [['a.png', PNG, 'image/png'], ['b.pdf', certificatePdf(), 'application/pdf']]) { const made = must(await user.post('/certificates', { name: t('React Temelleri', 'React Basics'), issuer: english ? 'Sample Org' : 'Örnek Kurum', issueDate: '2025-05-01', expiryDate: '2028-05-01', credentialId: 'A-1', verificationUrl: 'https://ornek.com/a' })); must(await user.post(`/certificates/${made.id}/document`, file(bytes, name, type))); }
  user.cv = await withCv(user);
  // Başka bir test sahte Gemini'yi o anda hata verdiriyor olabilir; hazırlık bunu bekler.
  for (let attempt = 1; ; attempt++) { const answer = await user.post(`/cv/${user.cv.id}/analysis`, { acknowledged: true, language: english ? 'en' : 'tr' }); if (answer.status !== 502 || attempt === 6) { must(answer); break; } await new Promise((done) => setTimeout(done, 700)); }
  const skills = (await user.get('/skills')).json.skills; for (const name of ['React', 'HTML']) await user.post('/skills', { skillId: skills.find((item) => item.name === name).id });
  user.role = await roleId(user, 'Full-Stack Geliştirici');
  must(await user.post(`/roadmap/${user.role}/tasks/ready-plan`, { language: english ? 'en' : 'tr' }));
  user.skills = skills;
  return user;
}
export const SCREENS = {
  aday: ['dashboard', 'candidate-jobs', 'interview-practice', 'roadmap', 'skill-map', 'learning-resources', 'cv-builder', 'cv-analysis', 'records-cv', 'profile-overview', 'profile-edit', 'career-goals', 'skill-card', 'records-experiences', 'records-educations', 'records-projects', 'records-certificates', 'privacy', 'account-deletion'],
  isveren: ['employer-home', 'employer-candidates', 'employer-jobs', 'company', 'privacy', 'account-deletion'],
  yonetici: ['admin-home', 'company-review', 'quiz-management', 'resource-management', 'privacy', 'account-deletion'],
};
/** Aynı testin iki süreçte de aynı sentetik hesapları kullanması için hesaplar dosyada tutulur. */
export function saveWorld(world) { fs.mkdirSync(path.resolve('results'), { recursive: true }); fs.writeFileSync('results/world.json', JSON.stringify(world)); }
