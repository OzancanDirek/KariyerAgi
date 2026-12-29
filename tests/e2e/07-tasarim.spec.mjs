// Yeni tasarımın 3D sahneleri: açıkken çalışır, desteklenmeyen cihazda aynı iş resim ve düğmelerle yapılır.
import { test, expect, signIn, settled, richCandidate, account, SCREENS } from './helpers.mjs';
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
