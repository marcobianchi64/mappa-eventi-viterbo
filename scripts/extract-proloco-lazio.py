#!/usr/bin/env python3
"""Estrae Pro Loco attive dall'Albo regionale Lazio (PDF Regione).

Uso:
  curl -fsSL -o /tmp/albo-proloco-lazio.pdf \\
    'https://www.regione.lazio.it/sites/default/files/2026-10/Albo-regionale-pro-loco-lazio-Allegato1.pdf'
  python3 scripts/extract-proloco-lazio.py /tmp/albo-proloco-lazio.pdf
"""
from __future__ import annotations

import csv
import re
import sys
import unicodedata
from pathlib import Path

from pypdf import PdfReader

SOURCE_KEY = "albo-regione-lazio-2026-10"
TERRITORY_BY_PROVINCE = {"VT": "IT-VT"}

PROVINCES = ("FR", "RM", "LT", "RI", "VT", "AQ")

STREET_PREFIX = (
    r"(?:Via|Viale|Vicolo|Vicoletto|Piazza|P\.?\s*za\.?|Piazzale|Corso|Largo|Loc\.?|"
    r"Borgo|Contrada|Strada|Lungomare|Salita|Rione)"
)


def normalize_email(email: str) -> str:
    if not email:
        return ""
    email = unicodedata.normalize("NFKC", email).lower().strip()
    email = email.replace("ɵ", "i").replace("Ɵ", "i").replace("ŋ", "n")
    email = "".join(c for c in email if ord(c) < 128)
    if not re.match(r"^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$", email):
        return ""
    return email


def extract_email_before(before_provvedimento: str) -> str:
    ascii_tail = re.sub(r"[^\x20-\x7E]", "", before_provvedimento)
    matches = re.findall(
        r"[a-z0-9][a-z0-9._%+-]*@(?:pec\.it|legalmail\.it|messaggipec\.it|arubapec\.it)",
        ascii_tail.lower(),
    )
    return normalize_email(matches[-1]) if matches else ""


def slugify(text: str, max_len: int = 48) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return text[:max_len] or "x"


def parse_pdf(path: Path) -> list[dict]:
    reader = PdfReader(str(path))
    raw = "\n".join((p.extract_text() or "") for p in reader.pages)
    # Mantieni newline per spezzare record; normalizza spazi orizzontali
    raw = re.sub(r"[ \t]+", " ", raw)
    raw = re.sub(r"\n+", "\n", raw)

    end_re = re.compile(
        r"(?P<email>[a-zA-Z0-9._%+-]+@(?:[a-zA-Z0-9.-]+\.)*"
        r"(?:pec\.it|legalmail\.it|messaggipec\.it|arubapec\.it|[a-zA-Z0-9.-]+))?"
        r"\s*(?P<provvedimento>G\d{5,6})\s+(?P<anno>20\d{2})",
        re.I,
    )

    rows: list[dict] = []
    for m_end in end_re.finditer(raw):
        provvedimento = m_end.group("provvedimento")
        anno = int(m_end.group("anno"))
        before_g = raw[max(0, m_end.start() - 200) : m_end.start()]
        # L'email può essere spezzata dal PDF tra before_g e il gruppo regex
        email = extract_email_before(before_g + (m_end.group("email") or ""))

        # Blocco record: da ultimo newline prima di almeno 40 char indietro
        start = raw.rfind("\n", max(0, m_end.start() - 1200), m_end.start())
        if start < 0:
            start = max(0, m_end.start() - 800)
        chunk = raw[start : m_end.start()].strip()
        chunk_one = re.sub(r"\s+", " ", chunk)

        m_num = re.search(r"(?:^|\n)\s*(\d{1,4})\s+(?:(\d{1,4})\s+)?", chunk)
        if not m_num:
            continue
        source_row_number = int(m_num.group(1))
        rest = chunk_one[m_num.start() if m_num.start() >= 0 else 0 :].strip()
        # togli numero iniziale
        rest = re.sub(r"^\d{1,4}\s+(?:\d{1,4}\s+)?", "", rest).strip()

        pm = re.search(
            rf"\b({'|'.join(PROVINCES)})\s+(?:Pro Loco|Ente Proloco|ASSOCIAZIONE)",
            rest,
            re.I,
        )
        if not pm:
            pm = re.search(rf"\b({'|'.join(PROVINCES)})\s+", rest)
        if not pm:
            continue

        province_code = pm.group(1).upper()
        comune = rest[: pm.start()].strip()
        comune = re.sub(r"^(?:\d{1,4}\s+)+", "", comune).strip()
        if len(comune) > 80:
            comune = " ".join(comune.split()[:6])

        denom = rest[pm.start() :].strip()
        denom = re.sub(rf"^{province_code}\s+", "", denom).strip()

        addr = rest
        if email:
            addr = re.sub(re.escape(email), "", addr, flags=re.I).strip()
            denom = re.sub(re.escape(email), "", denom, flags=re.I).strip()
            denom = re.sub(r"prolocosan\w*$", "", denom, flags=re.I).strip()

        web_m = re.search(r"(https?://\S+|www\.\S+)", denom)
        website_url = ""
        if web_m:
            website_url = web_m.group(1).rstrip(".,;")
            denom = denom.replace(web_m.group(0), "").strip()

        # Indirizzo: parte di denom dopo nome ente (euristica "Via ")
        addr_m = re.search(rf"\b{STREET_PREFIX}\b", denom, re.I)
        if addr_m:
            name_part = denom[: addr_m.start()].strip()
            addr = denom[addr_m.start() :].strip()
            denom = name_part
        else:
            addr = ""

        territory_id = TERRITORY_BY_PROVINCE.get(province_code, "")
        org_id = f"org-proloco-lazio-{source_row_number:04d}"

        rows.append(
            {
                "id": org_id,
                "kind": "pro_loco",
                "name": denom[:200],
                "municipality": comune[:120],
                "province_code": province_code,
                "territory_id": territory_id,
                "address": addr[:250],
                "email": email,
                "website_url": website_url[:500],
                "source_key": SOURCE_KEY,
                "source_row_number": source_row_number,
                "registry_provvedimento": provvedimento,
                "registry_year": anno,
            }
        )

    by_num: dict[int, dict] = {}
    for r in rows:
        by_num[r["source_row_number"]] = r
    return sorted(by_num.values(), key=lambda r: (r["province_code"], r["municipality"], r["source_row_number"]))


def sql_escape(s: str) -> str:
    return s.replace("'", "''")


def write_csv(rows: list[dict], path: Path) -> None:
    fields = [
        "id",
        "kind",
        "name",
        "municipality",
        "province_code",
        "territory_id",
        "address",
        "email",
        "website_url",
        "source_key",
        "source_row_number",
        "registry_provvedimento",
        "registry_year",
    ]
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def write_seed_sql(rows: list[dict], path: Path) -> None:
    lines = [
        "-- Seed Pro Loco — Albo regionale Lazio (associazioni attive)",
        "-- Fonte: https://www.regione.lazio.it/sites/default/files/2026-10/Albo-regionale-pro-loco-lazio-Allegato1.pdf",
        "-- Rigenerare: python3 scripts/extract-proloco-lazio.py <pdf>",
        "-- Idempotente: ON CONFLICT (source_key, source_row_number) DO UPDATE",
        "",
        "INSERT INTO public.organizers (",
        "  id, kind, name, municipality, province_code, territory_id,",
        "  address, email, website_url, source_key, source_row_number,",
        "  registry_provvedimento, registry_year, external_refs, notes",
        ") VALUES",
    ]
    value_lines = []
    for r in rows:
        tid = f"'{sql_escape(r['territory_id'])}'" if r["territory_id"] else "NULL"
        web = f"'{sql_escape(r['website_url'])}'" if r["website_url"] else "NULL"
        email = f"'{sql_escape(r['email'])}'" if r["email"] else "NULL"
        addr = f"'{sql_escape(r['address'])}'" if r["address"] else "NULL"
        refs = f"'{{\"pdf_allegato\": \"Allegato1\"}}'::jsonb"
        value_lines.append(
            "  ("
            f"'{sql_escape(r['id'])}', '{sql_escape(r['kind'])}', "
            f"'{sql_escape(r['name'])}', '{sql_escape(r['municipality'])}', "
            f"'{r['province_code']}', {tid}, {addr}, {email}, {web}, "
            f"'{sql_escape(r['source_key'])}', {r['source_row_number']}, "
            f"'{sql_escape(r['registry_provvedimento'])}', {r['registry_year']}, "
            f"{refs}, 'Import albo Regione Lazio ottobre 2026')"
        )
    lines.append(",\n".join(value_lines))
    lines.append(
        "ON CONFLICT (source_key, source_row_number) DO UPDATE SET\n"
        "  id = EXCLUDED.id,\n"
        "  name = EXCLUDED.name,\n"
        "  municipality = EXCLUDED.municipality,\n"
        "  province_code = EXCLUDED.province_code,\n"
        "  territory_id = EXCLUDED.territory_id,\n"
        "  address = EXCLUDED.address,\n"
        "  email = EXCLUDED.email,\n"
        "  website_url = EXCLUDED.website_url,\n"
        "  registry_provvedimento = EXCLUDED.registry_provvedimento,\n"
        "  registry_year = EXCLUDED.registry_year,\n"
        "  updated_at = now();"
    )
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    pdf = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/albo-proloco-lazio.pdf")
    if not pdf.is_file():
        print(f"File non trovato: {pdf}", file=sys.stderr)
        return 1

    rows = parse_pdf(pdf)
    root = Path(__file__).resolve().parents[1]
    csv_path = root / "fixtures" / "proloco-lazio-albo-2026-10.csv"
    seed_path = root / "supabase" / "seed_organizers_proloco_lazio.sql"

    from collections import Counter

    write_csv(rows, csv_path)
    write_seed_sql(rows, seed_path)

    c = Counter(r["province_code"] for r in rows)
    print(f"Estratte {len(rows)} Pro Loco. Per provincia: {dict(c)}")
    print(f"CSV: {csv_path}")
    print(f"Seed: {seed_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())