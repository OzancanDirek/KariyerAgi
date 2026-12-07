"""Idempotently import the shared mobile occupation and skill catalog.

Run on the CareerPath server; reads the existing Supabase secret from the server
environment file and never prints it. The data files contain no user records.
"""

import csv
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request


ROOT = pathlib.Path(__file__).resolve().parent / "catalog_data"


def settings():
    values = {}
    for line in pathlib.Path("/etc/careerpath/api.env").read_text().splitlines():
        if "=" not in line or line.lstrip().startswith("#"):
            continue
        key, value = line.split("=", 1)
        values[key] = value.strip().strip('"').strip("'")
    url = values.get("Supabase__Url", "").rstrip("/")
    key = values.get("Supabase__SecretKey", "")
    if not url.startswith("https://") or not key.startswith("sb_secret_"):
        raise RuntimeError("Supabase server configuration is missing")
    return url, key


BASE, KEY = settings()


def request(method, path, body=None):
    payload = None if body is None else json.dumps(body, ensure_ascii=False).encode()
    req = urllib.request.Request(
        f"{BASE}/rest/v1/{path}", data=payload, method=method,
        headers={"apikey": KEY, "Content-Type": "application/json", "Prefer": "return=representation"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            data = response.read()
            return json.loads(data) if data else None
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"Catalog request failed: {method} {path.split('?')[0]} HTTP {error.code}") from None


def load_csv(name):
    with (ROOT / name).open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream))


def main():
    role_rows = load_csv("roles_skills.csv")
    translation_rows = load_csv("skill_translations.csv")
    role_specs = {}
    for row in role_rows:
        role_specs[row["role_id"]] = row

    existing = request("GET", "meslekler?select=id,ad,ad_en,sektor_kodu")
    by_name = {row["ad"].casefold(): row for row in existing}
    new_roles = []
    updated_roles = 0
    for role in role_specs.values():
        old = by_name.get(role["role_tr"].casefold())
        if old is None:
            new_roles.append({"ad": role["role_tr"], "ad_en": role["role_en"],
                              "sektor_kodu": role["sector_id"], "aktif_mi": True})
        elif old.get("ad_en") != role["role_en"] or old.get("sektor_kodu") != role["sector_id"]:
            request("PATCH", "meslekler?id=eq." + old["id"],
                    {"ad_en": role["role_en"], "sektor_kodu": role["sector_id"]})
            updated_roles += 1

    if new_roles:
        created = request("POST", "meslekler?select=id,ad", new_roles)
        for row in created:
            by_name[row["ad"].casefold()] = row

    existing_links = request("GET", "meslek_becerileri?select=meslek_id,beceri_id")
    links = {(row["meslek_id"], row["beceri_id"]) for row in existing_links}
    new_links = []
    for row in role_rows:
        role_id = by_name[row["role_tr"].casefold()]["id"]
        skill_id = row["skill_id"]
        pair = (role_id, skill_id)
        if pair not in links:
            new_links.append({"meslek_id": role_id, "beceri_id": skill_id,
                              "onem": "temel" if row["importance"] == "core" else "istege_bagli"})
            links.add(pair)
    if new_links:
        request("POST", "meslek_becerileri", new_links)

    current_skills = {row["id"]: row for row in request("GET", "beceriler?select=id,ad_en")}
    updated_skills = 0
    for row in translation_rows:
        translation = row["ad_en_proposed"].strip()
        current = current_skills.get(row["skill_id"])
        if translation and current is not None and not current.get("ad_en"):
            request("PATCH", "beceriler?id=eq." + row["skill_id"], {"ad_en": translation})
            updated_skills += 1

    print(json.dumps({"roles_created": len(new_roles), "roles_updated": updated_roles,
                      "role_skill_links_created": len(new_links), "skill_translations_updated": updated_skills}))


if __name__ == "__main__":
    main()
