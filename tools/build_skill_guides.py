#!/usr/bin/env python3
"""Öğrenme rehberlerini ve incelenmiş bağlantıları üretir.

skill_guides.txt   -> apps/api/Content/skills/skill_guides.json
learning_links.txt -> sql/migrations/20261229_skill_resources.sql
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "tools" / "catalog_data"
TYPES = {"dokumantasyon", "kurs", "makale", "video", "uygulama"}


def rows(name, width):
    for number, line in enumerate((DATA / name).read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.startswith("#"):
            continue
        cells = [cell.strip() for cell in line.split("|")]
        if len(cells) != width or not all(cells):
            raise SystemExit(f"{name}:{number}: {width} dolu alan bekleniyor")
        yield cells


def quote(value):
    return "'" + value.replace("'", "''") + "'"


names = json.loads((ROOT / "apps/api/Content/skills/skill_names_en.json").read_text(encoding="utf-8"))
guides = {}
for skill, topics_tr, topics_en, exercise_tr, exercise_en in rows("skill_guides.txt", 5):
    tr, en = ([item.strip() for item in value.split(";")] for value in (topics_tr, topics_en))
    if skill not in names or skill in guides or len(tr) != 3 or len(en) != 3:
        raise SystemExit(f"Rehber hatalı: {skill}")
    guides[skill] = {"topics": [{"tr": a, "en": b} for a, b in zip(tr, en)], "exercise": {"tr": exercise_tr, "en": exercise_en}}
if missing := set(names) - set(guides):
    raise SystemExit(f"Rehberi olmayan beceri: {sorted(missing)}")
(ROOT / "apps/api/Content/skills/skill_guides.json").write_text(json.dumps(guides, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

values, seen = [], set()
for skills, title, url, provider, kind, language, level, paid, checked in rows("learning_links.txt", 9):
    if kind not in TYPES or language not in {"tr", "en"} or level not in {"baslangic", "orta", "ileri"} or not url.startswith("https://") or not 5 <= len(title) <= 160:
        raise SystemExit(f"Bağlantı hatalı: {url}")
    for skill in (item.strip() for item in skills.split(";")):
        if skill not in names or (skill, url) in seen:
            raise SystemExit(f"Beceri bilinmiyor veya bağlantı tekrarlı: {skill} {url}")
        seen.add((skill, url))
        values.append(f"  ({', '.join(map(quote, (skill, title, url, provider, kind, language, level)))}, {str(paid == '1').lower()}, {str(checked == '1').lower()})")

sql = """-- Katalogdaki becerilere öğrenme bağlantıları ekler. Tekrar çalıştırılabilir; var olan kayıtlara dokunmaz.
-- tools/build_skill_guides.py tarafından üretilir; elle değiştirme. Yönetici ekranından düzenlenebilir ve kapatılabilir.
insert into public.egitim_kaynaklari
  (beceri_id, baslik, url, saglayici, tur, dil, seviye, ucretli_mi, son_kontrol_tarihi)
select b.id, k.baslik, k.url, k.saglayici, k.tur, k.dil, k.seviye, k.ucretli, case when k.goruldu then date '2026-12-29' end
from (values
""" + ",\n".join(values) + """
) as k(beceri, baslik, url, saglayici, tur, dil, seviye, ucretli, goruldu)
join public.beceriler b on b.ad = k.beceri and b.aktif_mi = true
on conflict (beceri_id, url) do nothing;
"""
(ROOT / "sql/migrations/20261229_skill_resources.sql").write_text(sql, encoding="utf-8")
print(f"{len(guides)} rehber, {len(values)} bağlantı, {len({skill for skill, _ in seen})} beceri")
