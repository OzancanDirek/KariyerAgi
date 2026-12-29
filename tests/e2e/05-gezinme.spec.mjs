// Telefonda menülerin her rolde çalıştığını ve kullanıcının yazdığı HTML'in kod olarak işlenmediğini denetler.
import { test, expect, signIn, settled, account, employer, withCv, must, localFonts } from './helpers.mjs';
let no = 0;
for (const role of ['aday', 'isveren', 'yonetici']) test(`WEB-NAV-00${++no} [${role}] P1 Telefon menüsündeki her bölüm ve sekme kendi sayfasını açar; geri düğmesi ve yenileme doğru sayfada kalır`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const user = await account(role); await signIn(page, user);
  const menu = page.getByRole('navigation', { name: 'Mobil menü' }).getByRole('button'); const count = await menu.count(); expect(count).toBeGreaterThan(2);
  const seen = new Set(); let previous = null, last = null;
  for (let index = 0; index < count; index++) {
    await menu.nth(index).click(); await settled(page); await expect(menu.nth(index)).toHaveAttribute('aria-current', 'page');
    const tabs = page.locator('header nav').getByRole('button');
    for (let tab = 0; tab < Math.max(1, await tabs.count()); tab++) {
      if (await tabs.count()) { await tabs.nth(tab).click(); await settled(page); await expect(tabs.nth(tab)).toHaveAttribute('aria-current', 'page'); }
      const path = new URL(page.url()).pathname; expect(seen.has(path), `iki menü aynı sayfayı açıyor: ${path}`).toBe(false); seen.add(path); previous = last; last = path;
      await expect(page.locator('main').first()).toBeVisible();
    }
  }
  await page.reload(); await settled(page); expect(new URL(page.url()).pathname).toBe(last);
  await page.goBack(); await settled(page); expect(new URL(page.url()).pathname).toBe(previous);
});
test('WEB-SEC-001 [aday+işveren] P1 Profile, ön yazıya ve ilana yazılan HTML düz metin görünür, kod çalışmaz', async ({ page, browser }) => {
  const html = '<img src=x onerror="window.__calisti=1"><script>window.__calisti=1</script>';
  const boss = await employer(await account('yonetici'), { description: `Ekibimizde React kullanan bir geliştirici arıyoruz, birlikte çalışacağız. ${html}` });
  const user = await account(); const cv = await withCv(user);
  must(await user.post('/experiences', { position: `Stajyer ${html}`, company: 'Örnek', employmentType: 'staj', workModel: 'hibrit', location: 'İzmir', startDate: '2025-06-01', endDate: null, description: html }));
  must(await user.post(`/jobs/${boss.job.id}/applications`, { cvFileId: cv.id, coverLetter: `Merhaba, bu ilana başvurmak istiyorum. ${html}` }));
  const open = async (target, who, screens) => { await signIn(target, who); for (const screen of screens) { await target.goto(`/${screen}`); await settled(target); await expect(target.locator('main').first()).toContainText('onerror'); expect(await target.evaluate(() => window.__calisti)).toBeUndefined(); expect(await target.locator('img[src="x"]').count()).toBe(0); } };
  await open(page, user, ['records-experiences', `candidate-jobs?job=${boss.job.id}`]);
  const context = await browser.newContext({ baseURL: process.env.WEB_URL ?? 'http://localhost:4173', locale: 'tr-TR' }); await localFonts(context); const work = await context.newPage(); await signIn(work, boss, { screen: 'employer-candidates' });
  await work.locator('main').getByText(user.details.ad).first().click(); await settled(work); await expect(work.locator('body')).toContainText('onerror'); expect(await work.evaluate(() => window.__calisti)).toBeUndefined(); expect(await work.locator('img[src="x"]').count()).toBe(0); await context.close();
});
