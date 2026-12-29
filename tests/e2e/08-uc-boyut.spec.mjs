// 3D sahneler açıkken: ekran kartı olmayan makinede yazılımla çizilir, bu yüzden ayrı dosyadadır.
import { test, expect, signIn, richCandidate, settled, account, employer, withCv, must } from './helpers.mjs';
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

test('WEB-TAS-007 [aday] P2 Haftaya dokununca top o haftaya gider, ilerleme yolu değişmez', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await signIn(page, await richCandidate(), { screen: 'roadmap' }); await expect(page.locator('.scene.live canvas')).toHaveCount(1, { timeout: 40_000 });
  // Düğmenin üstündeki platformda topun kehribar rengi aranır.
  const amber = (index) => page.evaluate((i) => { const canvas = document.querySelector('.scene canvas'); const pin = document.querySelector(`[data-pin="${i}"]`); const k = canvas.width / canvas.getBoundingClientRect().width; const x = parseFloat(pin.style.left) * k, y = parseFloat(pin.style.top) * k; const w = Math.round(70 * k), h = Math.round(170 * k); const data = canvas.getContext('2d').getImageData(Math.round(x - w / 2), Math.max(0, Math.round(y - h)), w, h).data; let count = 0; for (let n = 0; n < data.length; n += 4) if (data[n + 3] > 200 && data[n] > 200 && data[n + 1] > 120 && data[n + 1] < 200 && data[n + 2] < 90) count += 1; return count / k / k; }, index);
  const before = await amber(3); await pins(page).nth(3).click(); await expect(week(page)).toContainText('4. hafta'); await expect.poll(() => amber(3), { timeout: 20_000 }).toBeGreaterThan(before + 150);
});

test('WEB-TAS-011 [işveren] P1 Hareket açıkken şirket sahneleri çökmez; yeni başvuru sahnede kehribar top olarak görünür', async ({ page }) => {
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  const boss = await employer(await account('yonetici')); const user = await account(); const cv = await withCv(user); must(await user.post(`/jobs/${boss.job.id}/applications`, { cvFileId: cv.id }));
  await signIn(page, boss, { screen: 'employer-home' });
  const amber = () => page.evaluate(() => { const canvas = document.querySelector('.hiring .scene canvas'); if (!canvas?.width) return 0; const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; let count = 0; for (let n = 0; n < data.length; n += 4) if (data[n + 3] > 200 && data[n] > 200 && data[n + 1] > 120 && data[n + 1] < 210 && data[n + 2] < 110) count += 1; return count / canvas.width / canvas.height * 1e4; });
  await expect.poll(amber, { timeout: 40_000 }).toBeGreaterThan(8);
  for (const screen of ['company', `employer-jobs?criteria=${boss.job.id}`, 'employer-candidates', 'employer-home']) { await page.goto(`/${screen}`); await settled(page); await page.waitForTimeout(1500); }
  expect(errors).toEqual([]);
});

test('WEB-TAS-013 [yönetici] P1 Hareket açıkken yönetici sahneleri çizilir ve çökmez', async ({ page }) => {
  const errors = []; page.on('pageerror', (error) => errors.push(error.message)); await signIn(page, await account('yonetici'), { screen: 'admin-home' });
  for (const screen of ['admin-home', 'quiz-management', 'resource-management']) { await page.goto(`/${screen}`); await settled(page); await expect(page.locator('.scene.live canvas').first()).toBeVisible({ timeout: 40_000 }); await page.waitForTimeout(1200); }
  expect(errors).toEqual([]);
});
