// 3D sahneler açıkken: ekran kartı olmayan makinede yazılımla çizilir, bu yüzden ayrı dosyadadır.
import { test, expect, signIn, richCandidate } from './helpers.mjs';
const pins = (page) => page.locator('.scene button[data-pin]');
const week = (page) => page.locator('#tasks-title');
test.use({ launchOptions: { ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-proxy-server', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } });
test('WEB-TAS-003 [aday] P1 Yol haritası sahnesi canlı çizilir, hafta düğmeleri platformlara oturur ve haftayı açar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await signIn(page, await richCandidate(), { screen: 'roadmap' });
  await expect(page.locator('.scene.live canvas')).toHaveCount(1, { timeout: 40_000 }); await expect(pins(page).first()).toHaveAttribute('style', /left/);
  await pins(page).nth(1).click(); await expect(week(page)).toContainText('2. hafta');
});
test('WEB-TAS-004 [ziyaretçi] P2 Giriş ekranındaki sahne çizilir, form kullanılabilir kalır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await expect(page.locator('.scene.live canvas')).toHaveCount(1, { timeout: 40_000 }); await page.getByLabel(/E-posta/).first().fill('a@ornek.com'); await expect(page.getByLabel(/E-posta/).first()).toHaveValue('a@ornek.com');
});
