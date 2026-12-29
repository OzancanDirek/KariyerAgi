// Yalnız yerel testler için: API'nin dışarıya açtığı bütün bağlantıları karşılar.
//  - Supabase Auth ve Storage'ın sade karşılıkları (gerçek PostgreSQL ve gerçek RLS kurallarıyla)
//  - /rest/v1 → gerçek PostgREST
//  - Gemini ve Arbeitnow'un sahte yanıtları (gemini.mjs)
// API, HTTPS_PROXY ile buraya yönlenir; testlerde hiçbir istek internete çıkmaz.
import https from 'node:https';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import crypto from 'node:crypto';
import pg from 'pg';
import { answerGemini, geminiState, jobFeed } from './gemini.mjs';

const env = process.env;
const PORT = Number(env.GATEWAY_PORT ?? 5999);
const PROXY = Number(env.GATEWAY_PROXY_PORT ?? 5998);
const REST = Number(env.POSTGREST_PORT ?? 5997);
const SECRET = env.TEST_JWT_SECRET;
const run = env.STACK_DIR;
const pool = new pg.Pool({ database: env.TEST_DB ?? 'pathora_test', max: 10 });
const files = `${run}/files`;
fs.mkdirSync(files, { recursive: true });
const state = { accessSeconds: 3600, down: null, delay: 0, log: [] };

const b64 = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
const hmac = (text) => crypto.createHmac('sha256', SECRET).update(text).digest('base64url');
const sign = (claims) => { const head = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}`; return `${head}.${hmac(head)}`; };
const now = () => Math.floor(Date.now() / 1000);
const serviceToken = () => sign({ role: 'service_role', exp: now() + 600 });
function verify(header) {
  const token = (header ?? '').replace(/^Bearer /, '');
  const [head, body, signature] = token.split('.');
  if (!signature || hmac(`${head}.${body}`) !== signature) return null;
  const claims = JSON.parse(Buffer.from(body, 'base64url'));
  return claims.exp > now() ? claims : null;
}
const hash = (password, salt = crypto.randomBytes(8).toString('hex')) => `${salt}:${crypto.scryptSync(password, salt, 32, { N: 1024 }).toString('hex')}`;
const matches = (password, stored) => stored === hash(password, stored.split(':')[0]);
const publicUser = (user) => ({ id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email, email_confirmed_at: user.email_confirmed_at, user_metadata: user.raw_user_meta_data });

async function createSession(user, sessionId) {
  const sid = sessionId ?? (await pool.query('insert into auth.sessions(user_id) values($1) returning id', [user.id])).rows[0].id;
  const refresh = crypto.randomBytes(12).toString('hex');
  await pool.query('insert into auth.refresh_tokens(token,user_id,session_id) values($1,$2,$3)', [refresh, user.id, sid]);
  return { access_token: sign({ sub: user.id, role: 'authenticated', email: user.email, session_id: sid, exp: now() + state.accessSeconds }), token_type: 'bearer', expires_in: state.accessSeconds, refresh_token: refresh, user: publicUser(user) };
}

async function auth(path, url, method, headers, body) {
  const fail = (status, code, message = code) => ({ status, json: { code: status, error_code: code, msg: message } });
  const find = async (email) => (await pool.query('select * from auth.users where email=lower($1)', [email])).rows[0];
  if (path === 'signup') {
    if (!body.password || body.password.length < 6) return fail(422, 'weak_password');
    if (await find(body.email)) return { status: 200, json: { ...publicUser({ id: crypto.randomUUID(), email: body.email, raw_user_meta_data: {} }), identities: [] } };
    try {
      const { rows } = await pool.query('insert into auth.users(email,encrypted_password,raw_user_meta_data) values(lower($1),$2,$3) returning *', [body.email, hash(body.password), body.data ?? {}]);
      return { status: 200, json: { ...publicUser(rows[0]), identities: [{}] } };
    } catch (error) { return { status: 500, json: { code: 500, error_code: 'unexpected_failure', msg: `Database error saving new user: ${error.message}` } }; }
  }
  if (path === 'token' && url.searchParams.get('grant_type') === 'password') {
    const user = await find(body.email);
    if (!user || !matches(body.password, user.encrypted_password)) return fail(400, 'invalid_credentials');
    if (!user.email_confirmed_at) return fail(400, 'email_not_confirmed');
    if (user.banned_until && user.banned_until > new Date()) return fail(400, 'user_banned');
    return { status: 200, json: await createSession(user) };
  }
  if (path === 'token') {
    const { rows } = await pool.query('update auth.refresh_tokens set revoked=true where token=$1 and not revoked returning *', [body.refresh_token]);
    if (!rows[0]) return fail(400, 'refresh_token_not_found');
    const user = (await pool.query('select * from auth.users where id=$1::uuid', [rows[0].user_id])).rows[0];
    return { status: 200, json: await createSession(user, rows[0].session_id) };
  }
  if (path === 'recover') return { status: 200, json: {} };
  const claims = verify(headers.authorization);
  if (!claims?.sub) return fail(403, 'bad_jwt');
  if (!(await pool.query('select 1 from auth.sessions where id=$1', [claims.session_id])).rowCount) return fail(403, 'session_not_found');
  const user = (await pool.query('select * from auth.users where id=$1', [claims.sub])).rows[0];
  if (path === 'logout') { await pool.query('delete from auth.sessions where user_id=$1', [user.id]); return { status: 204 }; }
  if (path === 'user' && method === 'GET') return { status: 200, json: publicUser(user) };
  if (path === 'user' && method === 'PUT') {
    if (matches(body.password, user.encrypted_password)) return fail(422, 'same_password');
    await pool.query('update auth.users set encrypted_password=$2 where id=$1', [user.id, hash(body.password)]);
    return { status: 200, json: publicUser(user) };
  }
  return fail(404, 'not_found');
}

/** Depolama istekleri de veritabanındaki RLS kurallarından geçer. */
async function asUser(claims, work) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query(`set local role ${claims.role === 'service_role' ? 'service_role' : 'authenticated'}`);
    await client.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(claims)]);
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) { await client.query('rollback'); throw error; } finally { client.release(); }
}

async function storage(path, method, headers, raw) {
  const [, bucket, name] = path.match(/^object\/(?:authenticated\/)?([^/]+)\/(.+)$/) ?? [];
  const claims = verify(headers.authorization);
  if (!claims) return { status: 401, json: { error: 'Unauthorized' } };
  const file = `${files}/${crypto.createHash('sha1').update(`${bucket}/${name}`).digest('hex')}`;
  try {
    if (method === 'POST') {
      const type = headers['content-type'];
      const rule = (await pool.query('select * from storage.buckets where id=$1', [bucket])).rows[0];
      if (!rule) return { status: 404, json: { error: 'Bucket not found' } };
      if (rule.file_size_limit && raw.length > Number(rule.file_size_limit)) return { status: 413, json: { error: 'Payload too large' } };
      if (rule.allowed_mime_types && !rule.allowed_mime_types.includes(type)) return { status: 415, json: { error: 'invalid_mime_type' } };
      await asUser(claims, (db) => db.query('insert into storage.objects(bucket_id,name,owner,metadata) values($1,$2,$3,$4)', [bucket, name, claims.sub, { mimetype: type, size: raw.length }]));
      fs.writeFileSync(file, raw);
      return { status: 200, json: { Key: `${bucket}/${name}` } };
    }
    if (method === 'DELETE') {
      const { rowCount } = await asUser(claims, (db) => db.query('delete from storage.objects where bucket_id=$1 and name=$2', [bucket, name]));
      return rowCount ? { status: 200, json: { message: 'Successfully deleted' } } : { status: 400, json: { error: 'not_found' } };
    }
    const { rows } = await asUser(claims, (db) => db.query('select metadata from storage.objects where bucket_id=$1 and name=$2', [bucket, name]));
    return rows[0] ? { status: 200, raw: fs.readFileSync(file), type: rows[0].metadata.mimetype } : { status: 400, json: { error: 'not_found' } };
  } catch (error) { return { status: error.code === '42501' ? 403 : 400, json: { error: error.message } }; }
}

function rest(request, response, raw) {
  const headers = { ...request.headers, host: `127.0.0.1:${REST}` };
  delete headers['transfer-encoding'];
  headers['content-length'] = raw.length;
  if (headers.apikey?.startsWith('sb_secret_')) headers.authorization = `Bearer ${serviceToken()}`;
  else if (!headers.authorization) headers.authorization = `Bearer ${sign({ role: 'anon', exp: now() + 60 })}`;
  const upstream = http.request({ port: REST, host: '127.0.0.1', method: request.method, path: request.url.replace('/rest/v1', ''), headers }, (answer) => { response.writeHead(answer.statusCode, answer.headers); answer.pipe(response); });
  upstream.on('error', () => { response.writeHead(503); response.end('{}'); });
  upstream.end(raw);
}

/** Testlerin durum hazırladığı uçlar; gerçek Supabase'te yoktur. */
async function control(path, body) {
  if (path === 'confirm') return pool.query('update auth.users set email_confirmed_at=now() where email=lower($1)', [body.email]);
  if (path === 'role') await pool.query('delete from kullanici_roller where kullanici_id=(select id from auth.users where email=lower($1))', [body.email]);
  if (path === 'role') return pool.query("insert into kullanici_roller(kullanici_id,rol_id) select u.id,r.id from auth.users u, roller r where u.email=lower($1) and r.kod=$2 on conflict do nothing", [body.email, body.role]);
  if (path === 'recovery') { const user = (await pool.query('select * from auth.users where email=lower($1)', [body.email])).rows[0]; return createSession(user); }
  if (path === 'sql') return (await pool.query(body.sql, body.params ?? [])).rows;
  if (path === 'state') { Object.assign(state, body); if (body.gemini) Object.assign(geminiState, body.gemini); if (body.clear) { state.log.length = 0; geminiState.calls.length = 0; } return { calls: geminiState.calls, log: state.log }; }
  return null;
}

const server = https.createServer({ key: fs.readFileSync(`${run}/server.key`), cert: fs.readFileSync(`${run}/server.crt`) }, (request, response) => {
  const chunks = [];
  request.on('data', (chunk) => chunks.push(chunk)).on('end', async () => {
    const raw = Buffer.concat(chunks);
    const url = new URL(request.url, 'https://x');
    const host = (request.headers.host ?? '').split(':')[0];
    const send = ({ status, json, raw: bytes, type }) => { response.writeHead(status, { 'content-type': type ?? 'application/json' }); response.end(bytes ?? (json === undefined ? '' : JSON.stringify(json))); };
    const body = () => { try { return JSON.parse(raw.toString() || '{}'); } catch { return {}; } };
    try {
      if (url.pathname.startsWith('/__test/')) return send({ status: 200, json: (await control(url.pathname.slice(8), body())) ?? null });
      if (host === 'generativelanguage.googleapis.com') return send(await answerGemini(body()));
      if (host === 'www.arbeitnow.com') return send(jobFeed(url));
      state.log.push(`${request.method} ${request.url.split('?')[0]}`);
      if (state.down && request.url.includes(state.down)) return request.socket.destroy();
      if (state.delay) await new Promise((done) => setTimeout(done, state.delay));
      if (url.pathname.startsWith('/auth/v1/')) return send(await auth(url.pathname.slice(9), url, request.method, request.headers, body()));
      if (url.pathname.startsWith('/storage/v1/')) return send(await storage(decodeURIComponent(url.pathname.slice(12)), request.method, request.headers, raw));
      if (url.pathname.startsWith('/rest/v1/')) return rest(request, response, raw);
      return send({ status: 404, json: { error: `beklenmeyen istek: ${host}${request.url}` } });
    } catch (error) { console.error(error); send({ status: 500, json: { error: String(error) } }); }
  });
});
server.listen(PORT);
// HTTPS vekili: hedef ne olursa olsun bağlantı bu sunucuya gelir.
http.createServer().on('connect', (request, socket, head) => {
  const target = net.connect(PORT, '127.0.0.1', () => { socket.write('HTTP/1.1 200 OK\r\n\r\n'); target.write(head); target.pipe(socket); socket.pipe(target); });
  target.on('error', () => socket.destroy()); socket.on('error', () => target.destroy());
}).listen(PROXY);
