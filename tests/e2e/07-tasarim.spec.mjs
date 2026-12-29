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

for (const role of ['aday', 'isveren', 'yonetici']) test(`WEB-TAS-002-${role} [${role}] P1 Bütün ekranlar aynı çerçeveyle açılır: rota menüsü ve başlık`, async ({ page }) => {
  await signIn(page, await account(role), { screen: SCREENS[role][0] });
  for (const screen of SCREENS[role].slice(0, 4)) { await page.goto(`/${screen}`); await settled(page); await expect(page.locator('.side .route [aria-current=page]')).toHaveCount(1); await expect(page.locator('main h1').first()).toBeVisible(); }
});

test('WEB-TAS-005 [aday] P2 Kapanan ilanın başvurusunda başlık ve şirket görünür, teknik ilan kimliği görünmez, geri çekme bir düğmedir', async ({ page }) => {
  const boss = await employer(await account('yonetici')); const user = await account(); const cv = await withCv(user);
  must(await user.post(`/jobs/${boss.job.id}/applications`, { cvFileId: cv.id })); must(await boss.put(`/jobs/${boss.job.id}`, { ...boss.job, status: 'kapali' }));
  await signIn(page, user, { screen: 'candidate-jobs' }); await page.getByRole('tab', { name: /Başvurularım/ }).click();
  await expect(page.getByRole('heading', { name: boss.job.title })).toBeVisible(); await expect(page.getByText(`${boss.company.name} · İlan kapandı`)).toBeVisible(); expect(await page.locator('main').innerText()).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/);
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

test('WEB-TAS-009 [işveren] P1 Pano: aday sürüklenince aşaması değişir, bir aşama atlanamaz; duraklardaki sayılar doğrudur', async ({ page }) => {
  const boss = await employer(await account('yonetici')); const user = await account('aday', { ad: 'Ece', soyad: 'Yıldız' }); const cv = await withCv(user); const made = must(await user.post(`/jobs/${boss.job.id}/applications`, { cvFileId: cv.id }));
  const status = async () => (await user.get('/applications/mine')).json.find((item) => item.id === made.id).status;
  await signIn(page, boss, { screen: 'employer-candidates' }); const card = page.locator('.bcard').filter({ hasText: 'Ece Yıldız' });
  await card.dragTo(page.getByRole('region', { name: 'Mülakat' })); expect(await status()).toBe('gonderildi');
  await card.dragTo(page.getByRole('region', { name: 'İnceleniyor' })); await expect.poll(status).toBe('inceleniyor'); await expect(page.getByRole('status')).toContainText('İnceleniyor');
  await page.goto('/employer-home'); await settled(page); const stops = page.locator('.stops.hs button'); await expect(stops.nth(0)).toContainText('0'); await expect(stops.nth(1)).toContainText('1'); await stops.nth(1).click(); await expect(page).toHaveURL(/employer-candidates\?stage=inceleniyor/);
});

test('WEB-TAS-010 [işveren] P1 Ölçütler: toplam 100 değilken kaydedilemez, tamamlanınca kaydedilir ve kalır', async ({ page }) => {
  const boss = await employer(await account('yonetici')); await signIn(page, boss, { screen: `employer-jobs?criteria=${boss.job.id}` }); await page.getByRole('button', { name: 'Ölçüt öner' }).click();
  const save = page.getByRole('button', { name: 'Ölçütleri kaydet' }); await expect(save).toBeEnabled(); await page.getByLabel('Ölçüt 1 puanı').fill('70'); await expect(save).toBeDisabled(); await expect(page.getByText(/toplamı 100 olmalı/)).toBeVisible();
  await page.getByRole('button', { name: 'Puanları 100’e tamamla' }).click(); await expect(save).toBeEnabled(); const points = await page.getByLabel('Ölçüt 1 puanı').inputValue(); await save.click(); await expect(page.getByRole('status').filter({ hasText: 'Ölçütler kaydedildi' })).toBeVisible();
  await page.reload(); await settled(page); await expect(page.getByLabel('Ölçüt 1 puanı')).toHaveValue(points);
});

test('WEB-TAS-012 [yönetici] P1 Şirket onayı yeni ekranda çalışır; genel bakıştaki beceri sayıları kataloğun toplamına eşittir', async ({ page }) => {
  const admin = await account('yonetici'); const made = []; for (const name of ['Birinci Deneme', 'İkinci Deneme']) { const boss = await account('isveren'); made.push(must(await boss.post('/companies', { name: `${name} ${Date.now()}`, description: null, sector: 'Yazılım', location: 'İzmir', website: null }))); }
  await signIn(page, admin, { screen: 'company-review' }); await page.getByRole('button', { name: made[0].name }).click(); const card = page.locator('.revc'); await expect(card.locator('h2')).toHaveText(made[0].name); await expect(card).toContainText('Yazılmamış');
  await card.getByRole('button', { name: 'Onayla' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Onayla' }).click(); await expect(page.getByRole('status')).toContainText(`${made[0].name} onaylandı`);
  await page.getByRole('button', { name: made[1].name }).click(); await card.getByRole('button', { name: 'Reddet' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Reddet' }).click(); await expect(page.getByRole('status')).toContainText(`${made[1].name} reddedildi`);
  const pending = (await admin.get('/companies/pending')).json.map((item) => item.id); expect(pending).not.toContain(made[0].id); expect(pending).not.toContain(made[1].id);
  await page.goto('/admin-home'); await settled(page); const total = Number((await page.locator('#coverage-title').innerText()).match(/\d+/)[0]); const counts = await page.locator('.covr .covn').allInnerTexts(); expect(counts.reduce((sum, value) => sum + Number(value), 0)).toBe(total); expect(await page.locator('.cells i').count()).toBe(total);
});
