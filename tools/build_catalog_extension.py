"""Katalog genişletmesini üretir: tekrar çalıştırılabilir SQL geçişi ve İngilizce ad dosyaları.

Kullanım: python3 tools/build_catalog_extension.py
Kaynak: tools/catalog_data/catalog_extension.txt (elle düzenlenir). Çıktıları elle düzenleme.
"""
import csv
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "tools" / "catalog_data"
MIGRATION = ROOT / "sql" / "migrations" / "20261229_catalog_extension.sql"
CATEGORIES_EN = {
    "programlama_dilleri": "Programming Languages", "frontend": "Frontend", "backend": "Backend", "mobil": "Mobile",
    "veritabanlari": "Databases", "devops_bulut": "DevOps and Cloud", "yapay_zeka_veri": "AI and Data", "test": "Testing",
    "ui_ux": "UI/UX", "araclar": "Tools", "metodolojiler": "Methodologies", "yabanci_diller": "Foreign Languages",
    "kisisel_beceriler": "Personal Skills", "diger": "Other", "proje_yonetimi": "Project Management",
    "isletme_strateji": "Business and Strategy", "satis_pazarlama": "Sales and Marketing", "finans_muhasebe": "Finance and Accounting",
    "insan_kaynaklari": "Human Resources", "musteri_hizmetleri": "Customer Service", "egitim_ogretim": "Education and Teaching",
    "tasarim_icerik": "Design and Content", "lojistik_operasyon": "Logistics and Operations", "uretim_kalite": "Manufacturing and Quality",
    "hukuk_uyum": "Legal and Compliance", "saglik_bakim": "Health and Care",
}


def fold(text):
    text = text.replace("İ", "i").replace("I", "ı").lower()
    for left, right in zip("çğıöşüâ", "cgiosua"):
        text = text.replace(left, right)
    return re.sub(r"\s+", " ", text).strip()


def quote(text):
    return "'" + text.replace("'", "''") + "'"


def read():
    sections, current = {}, None
    for line in (DATA / "catalog_extension.txt").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("["):
            current = sections.setdefault(line.strip("[]"), [])
        else:
            current.append([part.strip() for part in line.split("|")])
    return sections


def main():
    source = read()
    with (DATA / "skill_translations.csv").open(encoding="utf-8", newline="") as stream:
        existing = {row["name_tr"]: (row["category_code"], row["ad_en_proposed"]) for row in csv.DictReader(stream)}
    with (DATA / "roles_skills.csv").open(encoding="utf-8", newline="") as stream:
        old_roles = {}
        for row in csv.DictReader(stream):
            old_roles.setdefault(row["role_tr"], (row["role_en"], []))[1].append(row["skill_name_tr"])

    errors = []
    names = {fold(name): name for name in existing}
    english_names = {fold(english): name for name, (_, english) in existing.items()}
    skills = []
    for category, items in source["beceriler"]:
        for item in items.split(";"):
            turkish, english = (part.strip() for part in item.split("="))
            if fold(turkish) in names or fold(english) in english_names:
                errors.append(f"tekrarlı beceri: {turkish}")
            names[fold(turkish)] = turkish
            english_names[fold(english)] = turkish
            skills.append((category, turkish, english))

    known = set(names.values())
    links, roles = [], []

    def add_links(role, text, already=()):
        used = {fold(name) for name in already}
        for order, item in enumerate(part.strip() for part in text.split(",")):
            required = item.endswith("*")
            name = item.rstrip("*").strip()
            if name not in known:
                errors.append(f"{role}: bilinmeyen beceri {name}")
            if fold(name) in used:
                errors.append(f"{role}: tekrarlı ilişki {name}")
            used.add(fold(name))
            links.append((role, name, "temel" if required else "istege_bagli", (200 if already else 0) + order * 10))

    for sector, title, text in source["meslekler"]:
        turkish, english = (part.strip() for part in title.split("="))
        if turkish in old_roles:
            errors.append(f"tekrarlı meslek: {turkish}")
        roles.append((sector, turkish, english))
        add_links(turkish, text)
    for role, text in source["ek_beceriler"]:
        if role not in old_roles:
            errors.append(f"bilinmeyen meslek: {role}")
            continue
        add_links(role, text, old_roles[role][1])
    if errors:
        sys.exit("\n".join(errors))

    def values(rows):
        return ",\n".join("  (" + ", ".join(cell if isinstance(cell, str) and cell.isdigit() else quote(str(cell)) for cell in row) + ")" for row in rows)

    english_of = {**{name: english for name, (_, english) in existing.items()}, **{turkish: english for _, turkish, english in skills}}
    translations = [(name, english) for name, (_, english) in existing.items() if english]
    MIGRATION.write_text(f"""-- tools/build_catalog_extension.py tarafından üretildi; elle düzenleme.
-- Tekrar çalıştırılabilir: var olan satırları, aday seçimlerini ve yönetici düzenlemelerini değiştirmez.
begin;

insert into public.beceri_kategorileri (kod, ad, sira) values
{values([(code, turkish, order) for code, turkish, _, order in source["kategoriler"]])}
on conflict (kod) do nothing;

with yeni_beceri(kategori_kodu, ad, ad_en) as (values
{values(skills)}
)
insert into public.beceriler (kategori_id, ad, ad_en, aktif_mi)
select kategori.id, yeni.ad, yeni.ad_en, true
from yeni_beceri yeni
join public.beceri_kategorileri kategori on kategori.kod = yeni.kategori_kodu
where not exists (
  select 1 from public.beceriler mevcut
  where lower(mevcut.ad) = lower(yeni.ad) or lower(mevcut.ad_en) = lower(yeni.ad_en)
);

-- İngilizce adı boş olan eski beceriler.
update public.beceriler hedef set ad_en = ceviri.ad_en
from (values
{values(translations)}
) as ceviri(ad, ad_en)
where hedef.ad = ceviri.ad and coalesce(btrim(hedef.ad_en), '') = '';

with yeni_meslek(sektor_kodu, ad, ad_en) as (values
{values(roles)}
)
insert into public.meslekler (ad, ad_en, sektor_kodu, aktif_mi)
select yeni.ad, yeni.ad_en, yeni.sektor_kodu, true
from yeni_meslek yeni
where not exists (select 1 from public.meslekler mevcut where lower(mevcut.ad) = lower(yeni.ad));

with yeni_iliski(meslek, beceri, beceri_en, onem, sira) as (values
{values([(role, skill, english_of[skill], level, str(order)) for role, skill, level, order in links])}
)
insert into public.meslek_becerileri (meslek_id, beceri_id, onem, sira)
select distinct on (meslek.id, beceri.id) meslek.id, beceri.id, yeni.onem, yeni.sira
from yeni_iliski yeni
join public.meslekler meslek on lower(meslek.ad) = lower(yeni.meslek)
join public.beceriler beceri on (lower(beceri.ad) = lower(yeni.beceri)
  or lower(beceri.ad_en) = lower(yeni.beceri_en)) and beceri.aktif_mi
where not exists (
  select 1 from public.meslek_becerileri mevcut
  where mevcut.meslek_id = meslek.id and mevcut.beceri_id = beceri.id
);

commit;
""", encoding="utf-8")

    def dump(path, data):
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    skills_path = ROOT / "apps/api/Content/skills/skill_names_en.json"
    all_skills = json.loads(skills_path.read_text(encoding="utf-8"))
    all_skills.update(dict(translations))
    all_skills.update({turkish: english for _, turkish, english in skills})
    dump(skills_path, all_skills)
    categories = {**CATEGORIES_EN, **{code: english for code, _, english, _ in source["kategoriler"]}}
    dump(ROOT / "apps/api/Content/skills/category_names_en.json", categories)
    role_names = {name: english for name, (english, _) in old_roles.items()}
    role_names.update({turkish: english for _, turkish, english in roles})
    dump(ROOT / "apps/web/src/locales/en.catalog.json", {**role_names, **all_skills})
    for path in (ROOT / "apps/web/src/data/roles.json", ROOT / "apps/api/Content/roles/roles.json"):
        data = json.loads(path.read_text(encoding="utf-8"))
        known_groups = {group["id"] for group in data["groups"]}
        data["groups"] += [{"id": code, "tr": turkish, "en": english} for code, turkish, english in source["sektorler"] if code not in known_groups]
        for sector, turkish, english in roles:
            if not any(role["tr"] == turkish for role in data["roles"]):
                data["roles"].append({"id": f"r{len(data['roles']) + 1:03}", "group": sector, "tr": turkish, "en": english, "core": [], "rec": []})
        by_name = {role["tr"]: role for role in data["roles"]}
        for role, skill, level, _ in links:
            target = by_name[role]
            if skill not in target["core"] + target["rec"]:
                target["core" if level == "temel" else "rec"].append(skill)
        dump(path, data)
    print(f"{len(skills)} beceri, {len(roles)} meslek, {len(links)} meslek-beceri ilişkisi")


if __name__ == "__main__":
    main()
