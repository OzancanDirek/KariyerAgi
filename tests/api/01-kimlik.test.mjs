import test from 'node:test';
import { account, assert, call, control, PASSWORD, phone, sql, unique } from '../lib/api.mjs';

const signup = (over) => call(null, 'POST', '/auth/register', { ad: 'Ayşe', soyad: 'Öztürk', telefon: phone(), email: `${unique('kayit')}@test.example`, password: PASSWORD, rol: 'aday', ...over });

test('API-AUT-001 [ziyaretçi] P1 Geçerli bilgilerle kayıt e-posta onayı ister', async () => {
  const made = await signup();
  assert.equal(made.status, 200); assert.equal(made.json.emailConfirmationRequired, true); assert.ok(!made.json.session);
});
test('API-AUT-002 [ziyaretçi] P1 Onaysız hesap giriş yapamaz, onaydan sonra girer', async () => {
  const email = `${unique('onay')}@test.example`; await signup({ email });
  assert.equal((await call(null, 'POST', '/auth/login', { email, password: PASSWORD })).code, 'AUTH-007');
  await control('confirm', { email });
  assert.equal((await call(null, 'POST', '/auth/login', { email, password: PASSWORD })).status, 200);
});
for (const [id, name, over, code] of [
  ['003', 'Boş ad', { ad: '' }, 'AUTH-001'], ['004', 'Yalnız boşluktan oluşan soyad', { soyad: '   ' }, 'AUTH-001'], ['005', 'Harf içermeyen ad', { ad: '1234' }, 'AUTH-001'],
  ['006', '101 karakterlik ad', { ad: 'a'.repeat(101) }, 'PRO-002'], ['007', 'Boş telefon', { telefon: '' }, 'AUTH-015'], ['008', 'Sabit hat numarası', { telefon: '02121234567' }, 'AUTH-016'],
  ['009', 'Biçimi bozuk e-posta', { email: 'deneme@@test' }, 'AUTH-003'], ['010', 'Boş e-posta', { email: '' }, 'AUTH-003'], ['011', '5 karakterlik şifre', { password: '12345' }, 'AUTH-004'],
  ['012', 'Yönetici rolüyle kayıt denemesi', { rol: 'yonetici' }, 'AUTH-002'], ['013', 'Rol verilmemesi', { rol: '' }, 'AUTH-002'], ['014', 'Görünmez karakterlerden oluşan ad', { ad: '\u200b\u200b' }, 'AUTH-001'],
]) test(`API-AUT-${id} [ziyaretçi] P2 Kayıt reddedilir: ${name}`, async () => { const made = await signup(over); assert.equal(made.code, code, `${made.buffer}`); assert.ok(made.status < 500); });
test('API-AUT-015 [ziyaretçi] P2 100 karakterlik ad, Türkçe harf ve boşluklu telefon kabul edilir', async () => {
  const made = await signup({ ad: 'Ğ'.repeat(100), telefon: `0${phone().replace(/(...)(...)(..)(..)/, '$1 $2 $3 $4')}` }); assert.equal(made.status, 200, `${made.buffer}`);
});
test('API-AUT-016 [ziyaretçi] P1 Aynı telefonla ikinci kayıt reddedilir (farklı yazımla bile)', async () => {
  const telefon = phone(); assert.equal((await signup({ telefon })).status, 200);
  assert.equal((await signup({ telefon: `+90 ${telefon}` })).code, 'AUTH-017');
});
test('API-AUT-017 [ziyaretçi] P1 Kayıtlı e-posta ile yeniden kayıt ikinci hesap açmaz', async () => {
  const email = `${unique('ayni')}@test.example`; await signup({ email }); await signup({ email: email.toUpperCase() });
  assert.equal((await sql('select count(*)::int n from auth.users where email=$1', [email]))[0].n, 1);
});
test('API-AUT-018 [ziyaretçi] P1 Yanlış şifre ve olmayan hesap aynı genel hatayı verir', async () => {
  const user = await account();
  const wrong = await call(null, 'POST', '/auth/login', { email: user.email, password: 'yanlis-sifre' });
  const none = await call(null, 'POST', '/auth/login', { email: `${unique('yok')}@test.example`, password: 'yanlis-sifre' });
  assert.equal(wrong.code, 'AUTH-006'); assert.deepEqual([none.status, none.json.message], [wrong.status, wrong.json.message]);
});
test('API-AUT-019 [aday] P1 Çıkıştan sonra eski oturum kullanılamaz', async () => {
  const user = await account(); assert.equal((await user.post('/auth/logout')).status, 204);
  assert.equal((await user.get('/session/me')).status, 401); assert.equal((await user.get('/skills')).status, 401);
});
test('API-AUT-020 [aday] P1 Oturum yenilenir, kullanılmış yenileme anahtarı ikinci kez çalışmaz', async () => {
  const user = await account();
  const next = await call(null, 'POST', '/session/refresh', { refreshToken: user.refreshToken });
  assert.equal(next.status, 200); assert.equal((await call(next.json.accessToken, 'GET', '/session/me')).status, 200);
  assert.ok([400, 401].includes((await call(null, 'POST', '/session/refresh', { refreshToken: user.refreshToken })).status));
});
test('API-AUT-021 [ziyaretçi] P2 Boş veya bozuk yenileme anahtarı 4xx döner', async () => {
  for (const refreshToken of ['', '   ', 'x', null]) { const answer = await call(null, 'POST', '/session/refresh', { refreshToken }); assert.ok(answer.status >= 400 && answer.status < 500, `${refreshToken}: ${answer.status}`); }
});
test('API-AUT-022 [aday] P1 Süresi dolmuş veya kurcalanmış oturum 401 döner', async () => {
  await control('state', { accessSeconds: -5 }); let expired; try { const email = `${unique('sure')}@test.example`; await signup({ email }); await control('confirm', { email }); expired = await call(null, 'POST', '/auth/login', { email, password: PASSWORD }); } finally { await control('state', { accessSeconds: 3600 }); }
  if (expired.json?.accessToken) assert.equal((await call(expired.json.accessToken, 'GET', '/skills')).status, 401); else assert.equal(expired.status, 401);
  assert.equal((await call('uydurma.token.deger', 'GET', '/skills')).status, 401);
});
test('API-AUT-023 [ziyaretçi] P1 Şifre sıfırlama isteği hesabın var olup olmadığını belli etmez', async () => {
  const user = await account();
  const known = await call(null, 'POST', '/auth/password-reset', { email: user.email }); const unknown = await call(null, 'POST', '/auth/password-reset', { email: `${unique('yok')}@test.example` });
  assert.deepEqual([known.status, `${known.buffer}`], [unknown.status, `${unknown.buffer}`]); assert.ok(known.status < 300);
  assert.equal((await call(null, 'POST', '/auth/password-reset', { email: 'x' })).code, 'AUTH-003');
});
test('API-AUT-024 [ziyaretçi] P1 Bağlantıdan gelen oturumla şifre değişir; eskisi geçersiz, aynı ve kısa şifre reddedilir', async () => {
  const user = await account(); const recovery = await control('recovery', { email: user.email });
  assert.equal((await call(recovery.access_token, 'PUT', '/auth/password', { password: '123' })).code, 'AUTH-004');
  assert.equal((await call(recovery.access_token, 'PUT', '/auth/password', { password: PASSWORD })).code, 'AUTH-018');
  assert.ok((await call(recovery.access_token, 'PUT', '/auth/password', { password: 'Yeni-Sifre-99' })).status < 300);
  assert.equal((await call(null, 'POST', '/auth/login', { email: user.email, password: PASSWORD })).code, 'AUTH-006');
  assert.equal((await call(null, 'POST', '/auth/login', { email: user.email, password: 'Yeni-Sifre-99' })).status, 200);
  assert.equal((await call(null, 'PUT', '/auth/password', { password: 'Yeni-Sifre-99' })).status, 401);
});
test('API-AUT-025 [aday] P1 Hesap kapatma: yanlış onay reddedilir, doğru onaydan sonra giriş ve eski oturum kapanır', async () => {
  const user = await account(); assert.equal((await user.post('/account/closure', { confirmation: 'evet' })).code, 'ACC-002');
  let closed; for (const word of ['HESABIMI KAPAT', 'KAPAT', 'hesabımı kapat']) { closed = await user.post('/account/closure', { confirmation: word }); if (closed.status === 200) break; }
  assert.equal(closed.status, 200, `${closed.buffer}`);
  assert.ok([401, 403].includes((await user.get('/skills')).status)); assert.ok([401, 403].includes((await call(null, 'POST', '/auth/login', { email: user.email, password: PASSWORD })).status));
});
test('API-AUT-026 [işveren] P1 Şirket sahibi sahipliği devretmeden hesabını kapatamaz', async () => {
  const user = await account('isveren'); await user.post('/companies', { name: 'Sahipli Şirket' });
  let answer; for (const word of ['HESABIMI KAPAT', 'KAPAT']) { answer = await user.post('/account/closure', { confirmation: word }); if (answer.code !== 'ACC-002') break; }
  assert.equal(answer.code, 'ACC-003', `${answer.buffer}`);
});
