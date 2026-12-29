// Pathora yükleme göstergesi (shared/ui/loader): ilk açılış, sayfa geçişi, mesajlar, dil, hata ve hareketi azaltma.
import { test, expect, signIn, settled, account, employer, richCandidate, gemini } from './helpers.mjs';
const slow = (page, ms, pattern = /\/api\/(?!session|career-profile)/) => page.route(pattern, async (route) => { await new Promise((done) => { setTimeout(done, ms); }); await route.continue().catch(() => {}); });
const loader = (page, kind = 'section') => page.locator(`[data-loader=${kind}][data-visible=true]`);
const boot = (page) => page.locator('#pathora-boot');

test('WEB-YUK-001 [ziyaretçi] P1 İlk açılış ekranı uygulama kodu inmeden görünür, hazır olunca kapanır', async ({ page }) => {
  let release; const held = new Promise((done) => { release = done; });
  await page.route(/\/assets\/index-.*\.js/, async (route) => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(boot(page)).toBeVisible(); await expect(boot(page).locator('p')).toHaveText('Yükleniyor…'); await expect(boot(page)).toHaveCSS('background-color', 'rgb(21, 33, 62)');
  const place = () => boot(page).locator('[data-part=dot]').getAttribute('cx'); const first = await place(); await expect.poll(place).not.toBe(first);
  await expect(page.getByRole('button', { name: /Duraklat|İlk açılış|Sayfa geçişi/ })).toHaveCount(0);
  release(); await expect(boot(page)).toHaveCount(0); await expect(page.getByRole('button', { name: 'Giriş Yap' })).toBeVisible();
});
test('WEB-YUK-002 [ziyaretçi] P1 Uygulama kodu inemezse açılış ekranı sonsuza kadar dönmez, yeniden deneme çıkar', async ({ page }) => {
  await page.route(/\/assets\/index-.*\.js/, (route) => route.abort());
  await page.goto('/'); await expect(boot(page)).toContainText('Sayfa yüklenemedi'); await page.unroute(/\/assets\/index-.*\.js/);
  await boot(page).getByRole('button', { name: 'Yeniden dene' }).click(); await expect(page.getByRole('button', { name: 'Giriş Yap' })).toBeVisible();
});
test('WEB-YUK-003 [aday] P1 Yenilemede başlangıç bilgileri gelene kadar açılış ekranı durur; bilgi gelmezse hata ve yeniden deneme çıkar', async ({ page, problems }) => {
  const user = await account(); await signIn(page, user, { screen: 'dashboard' });
  await slow(page, 1200, /\/api\/career-profile/); await page.reload({ waitUntil: 'commit' }); await expect(boot(page)).toBeVisible(); await page.waitForTimeout(700); await expect(boot(page)).toBeVisible(); await expect(page.locator('#dash-title')).toBeVisible(); await expect(boot(page)).toHaveCount(0);
  await page.unroute(/\/api\/career-profile/); await page.route(/\/api\/career-profile/, (route) => route.fulfill({ status: 503, body: '{}' }));
  await page.reload(); await expect(page.getByRole('button', { name: 'Tekrar dene' })).toBeVisible(); await expect(boot(page)).toHaveCount(0); problems.length = 0;
});
test('WEB-YUK-004 [aday] P2 Girişten sonra tam ekran animasyon görünür, sonra ana sayfa açılır', async ({ page }) => {
  const user = await account(); await user.post('/career-profile/me/initial-setup/complete'); await page.goto('/'); await expect(boot(page)).toHaveCount(0);
  await slow(page, 900, /\/api\/career-profile/); await page.getByLabel(/E-posta/).first().fill(user.email); await page.locator('input[type=password]').fill('Deneme-1234'); await page.getByRole('button', { name: 'Giriş Yap' }).click();
  await expect(loader(page, 'fullscreen').first()).toBeVisible(); await expect(page.locator('#dash-title')).toBeVisible(); await expect(page.locator('[data-loader=fullscreen]')).toHaveCount(0);
});
const PLACES = {
  aday: [['İş Bul', 'İş ilanları getiriliyor…', 'Getting job listings…'], ['Yol Haritam', 'Kariyer yol haritan hazırlanıyor…', 'Preparing your career roadmap…'], ['CV’m', 'CV’n hazırlanıyor…', 'Preparing your CV…'], ['Profilim', 'Profilin yükleniyor…', 'Loading your profile…']],
  isveren: [['Adaylar', 'Başvurular getiriliyor…', 'Getting applications…'], ['İlanlar', 'İlanların getiriliyor…', 'Getting your listings…'], ['Şirketim', 'Şirket bilgilerin yükleniyor…', 'Loading your company details…']],
  yonetici: [['Şirketler', 'Yükleniyor…', 'Loading…'], ['Dersler', 'Dersler getiriliyor…', 'Getting lessons…'], ['Kaynaklar', 'Kaynaklar getiriliyor…', 'Getting resources…']],
};
let no = 4;
for (const [role, places] of Object.entries(PLACES)) for (const language of ['tr', 'en']) test(`WEB-YUK-${String(++no).padStart(3, '0')} [${role}] P1 Yavaş bağlantıda sayfa geçişi (${language}): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun`, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const user = role === 'isveren' ? await employer(await account('yonetici')) : await account(role); await signIn(page, user, { language }); await slow(page, 900);
  const menu = page.locator('aside nav').getByRole('button'); const names = await menu.allInnerTexts();
  for (let index = 1; index < names.length; index++) {
    const before = await page.locator('aside').boundingBox(); await menu.nth(index).click(); await expect(loader(page).first()).toBeVisible();
    const text = (await loader(page).first().innerText()).trim(); const known = places.map((place) => place[language === 'tr' ? 1 : 2]); expect(known, `beklenmeyen mesaj: ${text}`).toContain(text);
    expect(await page.locator('aside').boundingBox()).toEqual(before); await expect(page.locator('header').first()).toBeVisible();
    const box = await loader(page).first().locator('svg').boundingBox(); expect(Math.abs(box.x + box.width / 2 - (before.width + (1280 - before.width) / 2))).toBeLessThan(12); expect(Math.round(box.width)).toBe(84);
    await expect(page.locator('[data-loader]')).toHaveCount(0, { timeout: 15_000 });
  }
});
test('WEB-YUK-011 [aday] P1 250 ms’den kısa işlemlerde animasyon görünmez', async ({ page }) => {
  const user = await account(); await signIn(page, user, { screen: 'dashboard' });
  await page.evaluate(() => { window.__goruldu = 0; new MutationObserver(() => { document.querySelectorAll('[data-loader]').forEach((item) => { item.__ilk ??= performance.now(); if (item.dataset.visible === 'true' && performance.now() - item.__ilk < 200) window.__goruldu += 1; }); }).observe(document.body, { subtree: true, childList: true, attributes: true }); });
  for (const name of ['İş Bul', 'Yol Haritam', 'CV’m', 'Profilim', 'Ana Sayfa']) { await page.locator('aside nav').getByRole('button', { name }).click(); await settled(page); }
  expect(await page.evaluate(() => window.__goruldu)).toBe(0); await expect(page.locator('[data-loader]')).toHaveCount(0);
});
test('WEB-YUK-012 [aday] P1 CV analizi ve plan hazırlanırken işleme özel mesaj görünür; Gemini hatasında animasyon kapanır', async ({ page, problems }) => {
  const user = await richCandidate(); await signIn(page, user, { screen: 'cv-analysis' });
  await slow(page, 900, /\/api\/cv\/.*\/analysis/); await page.locator('main input[type=checkbox]').check(); await page.getByRole('button', { name: /analiz/i }).first().click();
  await expect(loader(page)).toContainText('CV’n analiz ediliyor…'); await expect(loader(page)).toContainText('bir dakikayı bulabilir'); await expect(page.locator('[data-loader]')).toHaveCount(0); await expect(page.getByText('Genel CV puanı')).toBeVisible();
  await page.goto('/roadmap'); await settled(page); await gemini('down');
  try { await slow(page, 700, /\/api\/roadmap\/.*\/tasks/); await page.locator('summary').filter({ hasText: 'Planımı değiştir' }).click(); await page.getByRole('button', { name: 'Yapay zekâ ile yeni plan' }).click(); await page.getByRole('button', { name: 'Evet, yeniden oluştur' }).click(); await expect(loader(page)).toContainText('Kariyer yol haritan hazırlanıyor…'); await expect(page.locator('#gorevler [role=alert]')).toBeVisible(); await expect(page.locator('[data-loader]')).toHaveCount(0); } finally { await gemini('ok'); problems.length = 0; }
});
test('WEB-YUK-013 [aday] P1 Bağlantı kesilince animasyon kapanır ve hata yazar', async ({ page, problems }) => {
  const user = await account(); await signIn(page, user, { screen: 'dashboard' }); await page.route(/\/api\//, (route) => route.abort());
  for (const name of ['Yol Haritam', 'Profilim', 'İş Bul']) { await page.locator('aside nav').getByRole('button', { name }).click(); await expect(page.locator('main [role=alert]').first()).toBeVisible(); await expect(page.locator('[data-loader]')).toHaveCount(0); }
  problems.length = 0;
});
test('WEB-YUK-014 [aday] P2 Hareketi azaltma açıkken logo sabit durur; telefonda taşma olmaz', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 320, height: 640 });
  const user = await account(); await signIn(page, user, { screen: 'dashboard' }); await slow(page, 1500); await page.getByRole('navigation', { name: 'Mobil menü' }).getByRole('button').nth(2).click();
  const dot = loader(page).first().locator('[data-part=dot]'); const first = await dot.getAttribute('cx'); await page.waitForTimeout(400); expect(await dot.getAttribute('cx')).toBe(first);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
