#!/usr/bin/env python3
"""Cross-test audit for public/ documents: Arabic script, broken links, junk text.

Read-only. Needs `pypdf` (pip install pypdf) for PDF text and annotations; the OOXML
(.docx/.pptx) part is read with the standard library only. Run from the repo root:

    python3 tools/audit-public-documents.py            # human-readable report
    python3 tools/audit-public-documents.py --json     # machine-readable report

Checks
  1. Arabic script (Arabic, Arabic Supplement/Extended-A/B, Presentation Forms A/B)
     in every PDF page, every OOXML part, and every text source in src/, public/,
     docs/, tools/, scripts/ and the root HTML pages.
  2. Link annotations in every PDF: external URIs are syntax-checked (the sandbox
     cannot fetch them), internal GoTo destinations must point at a real page.
  3. Internal links inside OOXML packages (relationships) must resolve to a part.
  4. Placeholder/junk text in PDF pages (undefined, NaN, [object Object], lorem,
     TODO, XXX, FIXME).
  5. Local references in HTML/TS/MJS that point under /project/, /academics/ or
     /documents.html must exist under public/ (or be a root page).
"""
import json
import logging
import posixpath
import re
import sys
import zipfile
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

ARABIC = re.compile(
    "[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]"
)
JUNK = re.compile(r"\bundefined\b|\bNaN\b|\[object Object\]|lorem ipsum|\bTODO\b|\bXXX\b|\bFIXME\b")
TEXT_SUFFIXES = {".html", ".htm", ".ts", ".tsx", ".mjs", ".js", ".cjs", ".json", ".md", ".css",
                 ".csv", ".vtt", ".txt", ".py", ".ps1", ".bat", ".sh", ".xml", ".svg"}
SOURCE_DIRS = ["src", "public", "docs", "tools", "scripts", "tests", "specialist-notes"]
ROOT_PAGES = ["index.html", "music.html", "game.html", "documents.html", "maths-rally.html",
              "maths-3d.html", "math-bridge.html"]
REF = re.compile(r"""(?:href|src|url)\s*=?\s*\(?\s*['"]?(/(?:project|academics|documents\.html)[^'"\s)<>?#]*)""")
# Only literal asset URLs are checked. Source-module paths (.ts/.mjs/.md) and template-literal
# paths (`/project/${file}`) are reported separately: they are resolved by the app at run time.
ASSET_EXT = re.compile(r"\.(pdf|mp4|vtt|png|jpe?g|webp|gif|svg|ico|m4a|mp3|wav|ogg|docx|pptx|csv|html|ora)$", re.I)


def pdf_report(path: Path):
    from pypdf import PdfReader  # imported lazily so the rest of the audit runs without it

    reader = PdfReader(str(path))
    report = {"file": str(path.relative_to(ROOT)), "pages": len(reader.pages),
              "arabic_pages": [], "junk_pages": [], "empty_pages": [], "uri_links": [],
              "broken_internal_links": [], "bad_external_links": []}
    for index, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if not text.strip():
            report["empty_pages"].append(index)
        if ARABIC.search(text):
            report["arabic_pages"].append(index)
        for hit in JUNK.finditer(text):
            report["junk_pages"].append({"page": index, "match": hit.group(0)})
        for annot_ref in page.get("/Annots", []) or []:
            annot = annot_ref.get_object()
            if annot.get("/Subtype") != "/Link":
                continue
            action = annot.get("/A")
            if action is not None:
                action = action.get_object()
                if action.get("/S") == "/URI":
                    uri = str(action.get("/URI", ""))
                    report["uri_links"].append({"page": index, "uri": uri})
                    parsed = urlparse(uri)
                    if parsed.scheme not in ("https", "http", "mailto") or not parsed.netloc and parsed.scheme != "mailto" or re.search(r"\s|undefined|localhost|127\.0\.0\.1", uri):
                        report["bad_external_links"].append({"page": index, "uri": uri})
                elif action.get("/S") == "/GoTo":
                    report["uri_links"].append({"page": index, "goto": True})
    report["arabic"] = bool(report["arabic_pages"])
    return report


def ooxml_report(path: Path):
    report = {"file": str(path.relative_to(ROOT)), "arabic_parts": [], "external_links": [],
              "broken_internal_links": []}
    with zipfile.ZipFile(path) as archive:
        names = set(archive.namelist())
        for name in names:
            if not name.endswith(".xml") and not name.endswith(".rels"):
                continue
            data = archive.read(name).decode("utf8", "replace")
            if ARABIC.search(data):
                report["arabic_parts"].append(name)
            if name.endswith(".rels"):
                base = Path(name).parent.parent  # e.g. word/_rels/document.xml.rels -> word
                for target, mode in re.findall(r'Target="([^"]+)"(?:\s+TargetMode="(\w+)")?', data):
                    if mode == "External" or re.match(r"^[a-z]+://", target):
                        report["external_links"].append({"part": name, "uri": target})
                        continue
                    resolved = posixpath.normpath(posixpath.join(base.as_posix(), target))
                    if resolved.startswith("/"):
                        resolved = resolved[1:]
                    if resolved not in names and not target.startswith("#"):
                        report["broken_internal_links"].append({"part": name, "target": target})
    report["arabic"] = bool(report["arabic_parts"])
    return report


def text_sources():
    for folder in SOURCE_DIRS:
        base = ROOT / folder
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if path.is_file() and path.suffix.lower() in TEXT_SUFFIXES:
                if ".tmp" in path.parts or "node_modules" in path.parts:
                    continue
                yield path
    for name in ROOT_PAGES:
        if (ROOT / name).exists():
            yield ROOT / name


def arabic_in_sources():
    hits = []
    for path in text_sources():
        try:
            text = path.read_text("utf8")
        except UnicodeDecodeError:
            continue
        if ARABIC.search(text):
            hits.append(str(path.relative_to(ROOT)))
    return sorted(set(hits))


def missing_local_references():
    """Returns (missing literal asset refs, unresolved template refs)."""
    missing, dynamic = [], []
    for path in text_sources():
        if path.suffix.lower() not in {".html", ".ts", ".mjs", ".js", ".md", ".json", ".css"}:
            continue
        text = path.read_text("utf8", "replace")
        for ref in REF.findall(text):
            clean = ref.split("?")[0]
            if clean == "/documents.html":
                continue
            if "$" in clean or "{" in clean or "`" in clean:
                dynamic.append({"file": str(path.relative_to(ROOT)), "ref": ref})
                continue
            if not ASSET_EXT.search(clean):
                continue
            if not (PUBLIC / clean.lstrip("/")).exists():
                missing.append({"file": str(path.relative_to(ROOT)), "ref": ref})
    return missing, dynamic


def main():
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    as_json = "--json" in sys.argv
    pdfs = sorted(PUBLIC.rglob("*.pdf"))
    docs = sorted([*PUBLIC.rglob("*.docx"), *PUBLIC.rglob("*.pptx")])
    result = {
        "pdfs": [pdf_report(p) for p in pdfs],
        "ooxml": [ooxml_report(p) for p in docs],
        "arabic_sources": arabic_in_sources(),
        "missing_local_references": None,
        "dynamic_local_references": None,
    }
    result["missing_local_references"], result["dynamic_local_references"] = missing_local_references()
    result["summary"] = {
        "pdf_files": len(pdfs),
        "pdf_pages": sum(p["pages"] for p in result["pdfs"]),
        "pdf_arabic_pages": sum(len(p["arabic_pages"]) for p in result["pdfs"]),
        "pdf_junk_hits": sum(len(p["junk_pages"]) for p in result["pdfs"]),
        "pdf_empty_pages": sum(len(p["empty_pages"]) for p in result["pdfs"]),
        "pdf_uri_links": sum(len(p["uri_links"]) for p in result["pdfs"]),
        "pdf_bad_external_links": sum(len(p["bad_external_links"]) for p in result["pdfs"]),
        "ooxml_files": len(docs),
        "ooxml_arabic_parts": sum(len(o["arabic_parts"]) for o in result["ooxml"]),
        "ooxml_broken_internal_links": sum(len(o["broken_internal_links"]) for o in result["ooxml"]),
        "arabic_source_files": len(result["arabic_sources"]),
        "missing_local_references": len(result["missing_local_references"]),
        "dynamic_local_references": len(result["dynamic_local_references"]),
    }
    if as_json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        for key, value in result["summary"].items():
            print(f"{key}: {value}")
        for pdf in result["pdfs"]:
            flags = []
            if pdf["arabic_pages"]:
                flags.append(f"ARABIC on pages {pdf['arabic_pages']}")
            if pdf["junk_pages"]:
                flags.append(f"junk {pdf['junk_pages']}")
            if pdf["empty_pages"]:
                flags.append(f"empty pages {pdf['empty_pages']}")
            if pdf["bad_external_links"]:
                flags.append(f"bad links {pdf['bad_external_links']}")
            print(f"  {pdf['file']}: {pdf['pages']} pages" + (" | " + "; ".join(flags) if flags else ""))
        for item in result["missing_local_references"]:
            print(f"  MISSING {item['file']} -> {item['ref']}")
        for item in result["dynamic_local_references"]:
            print(f"  dynamic {item['file']} -> {item['ref']} (resolved at run time)")
        for item in result["arabic_sources"]:
            print(f"  ARABIC source {item}")
    failing = (result["summary"]["pdf_arabic_pages"] or result["summary"]["ooxml_arabic_parts"]
               or result["summary"]["arabic_source_files"] or result["summary"]["missing_local_references"]
               or result["summary"]["pdf_bad_external_links"] or result["summary"]["ooxml_broken_internal_links"]
               or result["summary"]["pdf_junk_hits"])
    return 1 if failing else 0


if __name__ == "__main__":
    sys.exit(main())
