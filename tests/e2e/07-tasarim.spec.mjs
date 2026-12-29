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
