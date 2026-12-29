"""tools/catalog_data içindeki meslek ve beceri kataloğunu test veritabanına yazan SQL'i üretir.

Canlıya tools/import_catalog.py ile aktarılan verinin aynısıdır. Hazır testler becerilere sabit
kimlikle bağlandığı için beceri kimlikleri de katalog dosyasındaki değerlere getirilir.
"""
import csv
import pathlib

DATA = pathlib.Path(__file__).resolve().parents[2] / "tools" / "catalog_data"


def rows(name):
    with (DATA / name).open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream))


def text(value):
    return "null" if not value else "'" + value.replace("'", "''") + "'"


skills = {row["skill_id"]: row for row in rows("skill_translations.csv")}
links = rows("roles_skills.csv")
for row in links:
    skills.setdefault(row["skill_id"], {"category_code": "", "name_tr": row["skill_name_tr"], "ad_en_proposed": "", "ad_en_current": ""})
roles = {row["role_id"]: row for row in links}
print("begin; set local session_replication_role = replica;")
print("create temp table k(id uuid, kategori text, ad text, ad_en text) on commit drop;")
print("insert into k values " + ",".join(f"('{key}',{text(s['category_code'])},{text(s['name_tr'])},{text(s['ad_en_current'] or s['ad_en_proposed'])})" for key, s in skills.items()) + ";")
print("""
create temp table m on commit drop as select b.id eski, k.id yeni from beceriler b join k on lower(k.ad)=lower(b.ad) and k.id<>b.id;
do $$ declare c record; begin
  for c in select conrelid::regclass t, a.attname s from pg_constraint f join pg_attribute a on a.attrelid=f.conrelid and a.attnum=f.conkey[1]
           where f.contype='f' and f.confrelid='public.beceriler'::regclass loop
    execute format('update %s x set %I=m.yeni from m where x.%I=m.eski', c.t, c.s, c.s);
  end loop;
end $$;
update beceriler b set id=m.yeni from m where b.id=m.eski;
insert into beceriler(id,kategori_id,ad,ad_en) select k.id,(select id from beceri_kategorileri order by (kod=k.kategori) desc, sira limit 1),k.ad,k.ad_en
  from k where not exists(select 1 from beceriler b where b.id=k.id);
update beceriler b set ad_en=k.ad_en from k where b.id=k.id and b.ad_en is null;
create temp table r(ad text, ad_en text, sektor text) on commit drop;
create temp table l(meslek text, beceri uuid, zorunlu boolean) on commit drop;""")
print("insert into r values " + ",".join(f"({text(r['role_tr'])},{text(r['role_en'])},{text(r['sector_id'])})" for r in roles.values()) + ";")
print("insert into l values " + ",".join(f"({text(r['role_tr'])},'{r['skill_id']}',{str(r['importance'] == 'core').lower()})" for r in links) + ";")
print("""
insert into meslekler(ad,ad_en,sektor_kodu) select distinct on (ad) ad,ad_en,sektor from r where not exists(select 1 from meslekler m where m.ad=r.ad);
update meslekler m set ad_en=r.ad_en, sektor_kodu=r.sektor from r where m.ad=r.ad;
insert into meslek_becerileri(meslek_id,beceri_id,onem) select distinct on (m.id,l.beceri) m.id,l.beceri,case when l.zorunlu then 'temel' else 'istege_bagli' end from l join meslekler m on m.ad=l.meslek
  where not exists(select 1 from meslek_becerileri x where x.meslek_id=m.id and x.beceri_id=l.beceri);
commit;""")
