// API testlerinin ortak yardımcıları. Bütün hesaplar ve belgeler sentetiktir.
import assert from 'node:assert/strict';
import https from 'node:https';
import { cvPdf } from './pdf.mjs';

export const API = process.env.API_URL ?? 'http://127.0.0.1:5088/api';
export const PASSWORD = 'Deneme-1234';
let counter = 0;
const stamp = Date.now().toString(36);
export const unique = (prefix = 'k') => `${prefix}-${stamp}-${process.pid}-${++counter}`;
export const phone = () => `5${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;

/** Yalnız test ortamında bulunan durum hazırlama ucu. */
export function control(path, body = {}) {
  return new Promise((resolve, reject) => {
    const request = https.request({ host: 'localhost', port: 5999, path: `/__test/${path}`, method: 'POST', rejectUnauthorized: false, headers: { 'content-type': 'application/json' } }, (response) => {
      const chunks = []; response.on('data', (chunk) => chunks.push(chunk)).on('end', () => { const text = Buffer.concat(chunks).toString(); response.statusCode === 200 ? resolve(JSON.parse(text)) : reject(new Error(text)); });
    });
    request.on('error', reject); request.end(JSON.stringify(body));
  });
}
export const sql = (text, params) => control('sql', { sql: text, params });
export const gemini = (mode) => control('state', { gemini: { mode } });

export async function call(token, method, path, body, headers = {}) {
  const form = body instanceof FormData;
  const response = await fetch(API + path, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined && !form ? { 'content-type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : form || typeof body === 'string' ? body : JSON.stringify(body) });
  const buffer = Buffer.from(await response.arrayBuffer());
  let json; try { json = JSON.parse(buffer.toString()); } catch { json = undefined; }
  return { status: response.status, json, buffer, type: response.headers.get('content-type'), code: json?.code ?? json?.errorCode };
}

export async function account(role = 'aday', over = {}) {
  const email = `${unique(role)}@test.example`;
  const details = { ad: 'Deneme', soyad: 'Kişi', telefon: phone(), email, password: PASSWORD, rol: role === 'yonetici' ? 'aday' : role, ...over };
  const made = await call(null, 'POST', '/auth/register', details);
  assert.equal(made.status, 200, `kayıt: ${made.buffer}`);
  await control('confirm', { email });
  if (role === 'yonetici') await control('role', { email, role: 'yonetici' });
  const login = await call(null, 'POST', '/auth/login', { email, password: PASSWORD });
  assert.equal(login.status, 200, `giriş: ${login.buffer}`);
  const token = login.json.accessToken;
  const request = (method, path, body) => call(token, method, path, body);
  return { email, token, refreshToken: login.json.refreshToken, id: login.json.user.id, details, request,
    get: (path) => request('GET', path), post: (path, body) => request('POST', path, body), put: (path, body) => request('PUT', path, body), patch: (path, body) => request('PATCH', path, body), del: (path) => request('DELETE', path) };
}

export function file(bytes, name = 'cv.pdf', type = 'application/pdf') { const form = new FormData(); form.append('file', new Blob([bytes], { type }), name); return form; }
export async function withCv(user, bytes = cvPdf()) { const made = await user.post('/cv', file(bytes)); assert.equal(made.status, 201, `${made.buffer}`); return made.json; }

export const company = (over = {}) => ({ name: unique('Şirket'), description: 'Yazılım geliştiren bir ekip.', sector: 'Yazılım', location: 'İstanbul', website: 'https://ornek.com.tr', ...over });
export const job = (companyId, over = {}) => ({ companyId, title: 'React Geliştirici', description: 'Ekibimizde React ve SQL kullanan, iletişimi güçlü bir geliştirici arıyoruz. Docker bilgisi tercih sebebidir.', location: 'İstanbul', workModel: 'hibrit', employmentType: 'tam_zamanli', status: 'yayinda', applicationDeadline: new Date(Date.now() + 20 * 864e5).toISOString(), ...over });

/** Onaylı şirketi ve yayında ilanı olan işveren. */
export async function employer(admin, over = {}) {
  const owner = await account('isveren');
  const made = await owner.post('/companies', company());
  assert.equal(made.status, 201, `${made.buffer}`);
  const review = await admin.patch(`/companies/${made.json.id}/review`, { approved: true });
  assert.equal(review.status, 200, `${review.buffer}`);
  const posted = await owner.post('/jobs', job(made.json.id, over));
  assert.equal(posted.status, 201, `${posted.buffer}`);
  return { ...owner, company: made.json, job: posted.json };
}
export async function roleId(user, name) { const map = await user.get('/roadmap'); return map.json.roles.find((role) => role.name === name)?.id; }
export async function skillId(user, name) { const map = await user.get('/skills'); return map.json.skills.find((skill) => skill.name === name)?.id; }
export const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
export { assert };
