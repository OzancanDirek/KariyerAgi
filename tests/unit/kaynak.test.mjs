// Kaynak kodu denetimleri: çeviri eksikleri, göç sırası, gizli anahtar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..'); const web = path.join(root, 'apps/web/src');
const walk = (folder) => fs.readdirSync(folder, { withFileTypes: true }).flatMap((item) => ['node_modules', 'bin', 'obj', 'dist'].includes(item.name) ? [] : item.isDirectory() ? walk(path.join(folder, item.name)) : [path.join(folder, item.name)]);
const json = (name) => JSON.parse(fs.readFileSync(path.join(web, 'locales', name)));

test('UNT-LNG-001 [web] P2 Koddaki her Türkçe çeviri anahtarının İngilizce karşılığı vardır', async () => {
  const { en } = await import(path.join(web, 'locales/en.js')); const known = { ...json('en.catalog.json'), ...json('en.generated.json'), ...json('en.dynamic.json'), ...json('en.remaining.json'), ...en }; const missing = new Set();
  for (const file of walk(web).filter((name) => /\.jsx?$/.test(name))) for (const [, quote, key] of fs.readFileSync(file, 'utf8').matchAll(/\bt\(\s*(["'])((?:\\.|(?!\1).)+)\1/g)) { void quote; const text = key.replace(/\\(.)/g, '$1'); if (!(text in known) && /[a-zçğıöşü]{3}/i.test(text)) missing.add(`${path.relative(web, file)}: ${text}`); }
  assert.deepEqual([...missing], []);
});
test('UNT-LNG-002 [API] P2 Her API hata kodunun İngilizce mesajı vardır', () => { const errors = json('en.errors.json'); const codes = [...fs.readFileSync(path.join(root, 'apps/api/Exceptions/ErrorCodes.cs'), 'utf8').matchAll(/new\("([A-Z]+-\d+)"/g)].map((match) => match[1]); assert.equal(new Set(codes).size, codes.length, 'tekrarlı hata kodu'); assert.deepEqual(codes.filter((code) => !errors[code]), []); });
test('UNT-DB-001 [veritabanı] P1 Her göç dosyası test kurulum sırasında yer alır', () => { const order = fs.readFileSync(path.join(root, 'tests/stack/migration_order.txt'), 'utf8').trim().split('\n'); assert.deepEqual([...order].sort(), fs.readdirSync(path.join(root, 'sql/migrations')).sort()); });
test('UNT-SEC-001 [web] P0 Web koduna ve depoya gizli anahtar girmemiştir', () => { const found = []; for (const file of walk(root).filter((name) => !name.includes('/.git/') && !name.includes(`${path.sep}results${path.sep}`) && fs.statSync(name).size < 2e6)) { const text = fs.readFileSync(file, 'utf8'); if (/AIza[0-9A-Za-z_-]{35}|sb_secret_[A-Za-z0-9_-]{20,}|eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|-----BEGIN (RSA |EC )?PRIVATE KEY/.test(text)) found.push(path.relative(root, file)); } for (const file of walk(web)) if (/Gemini__ApiKey|SecretKey|service_role/.test(fs.readFileSync(file, 'utf8'))) found.push(path.relative(root, file)); assert.deepEqual(found, []); });
