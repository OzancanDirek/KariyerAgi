// Son test sonuçlarından docs/QA_MASTER_CHECKLIST.md dosyasını üretir.
// Önce: node --test --test-reporter=tap "unit/*.test.mjs" "api/*.test.mjs" > results/node.tap ve npm run e2e
import fs from 'node:fs';
const manual = JSON.parse(fs.readFileSync('checklist-ek.json', 'utf8'));
const modules = { AUT: 'Giriş ve hesap', REC: 'Profil kayıtları', PRF: 'Profil', CV: 'CV dosyası ve analiz', CVB: 'CV hazırlama', SKL: 'Beceriler', QUZ: 'Ders ve test', ROL: 'Meslek ilişkileri', RDM: 'Yol haritası', COM: 'Şirket', TEM: 'Şirket ekibi', JOB: 'İlan', APP: 'Başvuru', MAT: 'İlan uyumu', PRE: 'İlana hazırlık', INT: 'Mülakat provası', WRT: 'Yazı yardımı', FBK: 'Öneri geri bildirimi', ADM: 'Yönetici', SEC: 'Yetki ve veri yalıtımı', FUZ: 'Beklenmedik veri', DWN: 'Servis kesintisi', SCR: 'Ekran taraması', FRM: 'Formlar', NAV: 'Gezinme', LNG: 'Dil', NET: 'Bağlantı', JRY: 'Jüri provası', YUK: 'Yükleme göstergesi', TAS: 'Tasarım', DAT: 'Tarih kuralları', URL: 'Bağlantı kuralları', DB: 'Veritabanı' };
const rows = [];
const add = (title, ok, evidence) => { const match = title.match(/^(\S+) \[([^\]]+)\] (P\d) (.+)$/); if (!match) return; const [, id, role, priority, text] = match; const fix = manual.duzeltmeler[id]; rows.push({ id, module: modules[id.split('-')[1]] ?? id, role, text, priority, ok, evidence, fix }); };
for (const [, state, title] of fs.readFileSync('results/node.tap', 'utf8').matchAll(/^(ok|not ok) \d+ - (.+)$/gm)) add(title.replace(/\\#/g, '#'), state === 'ok', title.startsWith('UNT') ? '`npm run unit`' : '`npm run api`');
const visit = (suite, file) => { for (const spec of suite.specs ?? []) add(spec.title, spec.ok, `\`e2e/${file}\``); for (const inner of suite.suites ?? []) visit(inner, file); };
for (const suite of JSON.parse(fs.readFileSync('results/e2e.json')).suites) visit(suite, suite.file);
const clean = (text) => String(text).replace(/\|/g, '\\|');
const passed = rows.filter((row) => row.ok).length;
const line = (row) => `| ${row.id} | ${row.module} | ${row.role} | ${clean(row.text)} | Senaryoda yazılan davranış | ${row.ok ? 'Beklenen gibi' : 'Beklenenden farklı'} | ${row.ok ? 'PASS' : 'FAIL'} | ${row.priority} | ${row.evidence} | ${row.fix ? `${row.fix.hata}: ${row.fix.dosya}` : '—'} | ${row.fix ? (row.ok ? 'PASS' : 'FAIL') : '—'} |`;
const extra = (row) => `| ${row.id} | ${row.modul} | ${row.rol} | ${clean(row.senaryo)} | ${clean(row.beklenen)} | ${clean(row.gercek)} | ${row.durum} | ${row.oncelik} | — | — | — |`;
const head = '| Test ID | Modül | Kullanıcı rolü | Test senaryosu | Beklenen sonuç | Gerçek sonuç | Durum | Öncelik | Kanıt | Düzeltme | Retest |\n|---|---|---|---|---|---|---|---|---|---|---|';
const count = (state) => manual.ek.filter((row) => row.durum === state).length;
fs.writeFileSync('../docs/QA_MASTER_CHECKLIST.md', `# Test envanteri ve sonuçlar

Bu dosyayı \`tests/report.mjs\` son test sonuçlarından üretir; elle düzenlenmez. Otomatik testler canlıda değil, canlının
izole kopyasında çalışır (bkz. \`tests/README.md\`). Otomatikleştirilemeyen maddeler \`tests/checklist-ek.json\` dosyasındadır.

| Durum | Sayı |
|---|---|
| PASS | ${passed} |
| FAIL | ${rows.length - passed} |
| BLOCKED | ${count('BLOCKED')} |
| NOT TESTED | ${count('NOT TESTED')} |
| **Toplam** | **${rows.length + manual.ek.length}** |

## Otomatik testler

${head}
${rows.map(line).join('\n')}

## Otomatik çalışmayan maddeler

${head}
${manual.ek.map(extra).join('\n')}

## 7 Aralık listesindeki 28 açık madde

| # | Eski madde | Yeni karşılığı | Durum |
|---|---|---|---|
${manual.eski.map((row, index) => `| ${index + 1} | ${clean(row[0])} | ${clean(row[1])} | ${row[2]} |`).join('\n')}
`);
console.log({ toplam: rows.length, gecen: passed, kalan: rows.filter((row) => !row.ok).map((row) => row.id) });
