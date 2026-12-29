// Yeni tasarımın 3D sahneleri: açıkken çalışır, desteklenmeyen cihazda aynı iş resim ve düğmelerle yapılır.
import { test, expect, signIn, settled, richCandidate, account, employer, withCv, must, SCREENS } from './helpers.mjs';
const pins = (page) => page.locator('.scene button[data-pin]');
const week = (page) => page.locator('#tasks-title');

test('WEB-TAS-001 [aday] P1 3D desteklenmeyen cihazda hafta düğmeleri görünür ve haftayı açar', async ({ page }) => {
  await signIn(page, await richCandidate(), { screen: 'roadmap' }); await settled(page);
  await expect(page.locator('html')).toHaveClass(/no3d/); await expect(pins(page).nth(1)).toBeVisible();
  expect(await pins(page).nth(1).evaluate((pin) => getComputedStyle(pin).opacity)).toBe('1');
  await pins(page).nth(1).click(); await expect(week(page)).toContainText('2. hafta'); await expect(page.locator('canvas')).toHaveCount(0);
});

test('WEB-TAS-002 [işveren+yönetici] P0 İşveren ve yönetici ekranlarına yeni aday tasarımı karışmaz', async ({ page }) => {
  for (const role of ['isveren', 'yonetici']) { const user = await account(role); await signIn(page, user, { screen: SCREENS[role][0] }); for (const screen of SCREENS[role].slice(0, 4)) { await page.goto(`/${screen}`); await settled(page); expect(await page.locator('html').getAttribute('class') ?? '').not.toMatch(/\bpx\b/); } await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.context().clearCookies(); }
});

test('WEB-TAS-005 [aday] P2 Kapanan ilanın başvurusunda teknik ilan kimliği görünmez, geri çekme bir düğmedir', async ({ page }) => {
  const boss = await employer(await account('yonetici')); const user = await account(); const cv = await withCv(user);
  must(await user.post(`/jobs/${boss.job.id}/applications`, { cvFileId: cv.id })); await page.route(/\/api\/jobs\/?(\?.*)?$/, (route) => route.fulfill({ json: [] }));
  await signIn(page, user, { screen: 'candidate-jobs' }); await page.getByRole('tab', { name: /Başvurularım/ }).click();
  await expect(page.getByText('Arşivlenmiş veya kapanmış ilan')).toBeVisible(); expect(await page.locator('main').innerText()).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/);
  await expect(page.getByRole('button', { name: 'Başvuruyu geri çek' })).toHaveCSS('border-top-width', '1px');
});

test('WEB-TAS-006 [aday] P1 Telefonda sayfanın sonundaki içerik alt menünün arkasında kalmaz', async ({ page }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 390, height: 700 }); await signIn(page, await richCandidate(), { screen: 'dashboard' }); const covered = [];
  for (const screen of SCREENS.aday) {
    await page.goto(`/${screen}`); await settled(page);
    const hidden = await page.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); const bar = document.querySelector('.tabbar').getBoundingClientRect().top; const last = [...document.querySelectorAll('main button, main a, main input, main p')].filter((item) => item.checkVisibility() && item.getBoundingClientRect().height > 2); return Math.round(Math.max(...last.map((item) => item.getBoundingClientRect().bottom)) - bar); });
    if (hidden > 0) covered.push(`${screen}: ${hidden}px`);
  }
  expect(covered).toEqual([]);
});

test('WEB-TAS-008 [aday] P2 Beceri kartı testini geçilen beceriyle çizilir, ad gizlenince görsel değişir ve indirilir', async ({ page }) => {
  await page.route('**/quiz/attempts/me', (route) => route.fulfill({ json: [{ id: 1, sinav_turu: 'skill_gate', gecti_mi: true, beceri_id: 'yok', banka_kodu: 'deneme', olusturma_tarihi: '2026-12-01' }] }));
  await page.route('**/quiz/banks*', (route) => route.fulfill({ json: [{ id: 'deneme', skillName: 'SQL' }] }));
  await signIn(page, await richCandidate(), { screen: 'skill-card' });
  const card = page.getByRole('img', { name: /Beceri kartı.*SQL/ }); const save = page.getByRole('button', { name: 'Görseli indir' }); await expect(save).toBeEnabled();
  const picture = () => card.evaluate((canvas) => canvas.toDataURL()); const named = await picture();
  await page.getByRole('checkbox', { name: 'Kartta adım görünsün' }).uncheck(); await expect.poll(async () => (await picture()) !== named).toBe(true);
  await expect(save).toBeEnabled(); const [file] = await Promise.all([page.waitForEvent('download'), save.click()]); expect(file.suggestedFilename()).toBe('pathora-beceri-kartim.png');
});
