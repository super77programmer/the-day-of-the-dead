#!/usr/bin/env python3
"""Refresh the names on existing project handouts without rebuilding their layout."""
from pathlib import Path
import io
import json
import re
import subprocess
import zipfile
import fitz

root = Path(__file__).resolve().parents[1]
cast = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {CAST} from './src/academics/cast.mjs'; console.log(JSON.stringify(CAST))",
], cwd=root))
variants = {
    'ahmad': ['Ahmed Ramy', 'Ahmad Ramy', 'Ahmad Rami', 'Ahmed'],
    'karimHazem': ['Kareem Hazem'],
    'karimMokhless': ['Kareem Mokhless', 'Kareem Mokhles', 'Karim Mokhles', 'Karim Mokhless'],
    'malek': ['Malek Wessam', 'Malek Wesam', 'Malek Wissam', 'Malek Wassam'],
    'sara': ['Sara Kadry', 'Sara Qadri', 'Sara Khadri'],
    'omar': ['Omar Hany'],
}
replacements = {v.lower(): (cast[k].split()[0] if v == 'Ahmed' else cast[k])
                for k, values in variants.items() for v in values}
replacements['kareem'] = cast['karimMokhless'].split()[0]
pattern = re.compile(r'\b(?:' + '|'.join(map(re.escape, sorted(replacements, key=len, reverse=True))) + r')\b', re.I)

def changed(m):
    return replacements[m[0].lower()]

def patch_pdf(path):
    doc = fitz.open(path)
    count = 0
    for page in doc:
        jobs = []
        for block in page.get_text('rawdict')['blocks']:
            for line in block.get('lines', []):
                if line['dir'] != (1, 0):
                    continue
                chars = [(char, span) for span in line['spans'] for char in span['chars']]
                text = ''.join(char['c'] for char, _ in chars)
                for m in pattern.finditer(text):
                    if changed(m) == m[0]:
                        continue
                    start, end = m.span()
                    first, span = chars[start]
                    rect = fitz.Rect(first['bbox'])
                    for c, _ in chars[start+1:end]:
                        rect.include_rect(fitz.Rect(c['bbox']))
                    # Touch only the matching character boxes, not artwork or overlapping lines.
                    mid = (rect.y0 + rect.y1) / 2
                    mark = fitz.Rect(rect.x0+.05, mid-.4, rect.x1-.05, mid+.4)
                    page.add_redact_annot(mark, fill=False, cross_out=False)
                    jobs.append((first['origin'], rect.width, span, changed(m)))
        if not jobs:
            continue
        page.apply_redactions(images=0, graphics=0)
        for pos, width, span, value in jobs:
            font = ('ti' if span['flags'] & 4 else 'he') + ('bo' if span['flags'] & 16 else 'lv')
            if font == 'tilv':
                font = 'tiro'
            rgb = fitz.sRGB_to_pdf(span['color'])
            length = fitz.get_text_length(value, fontname=font, fontsize=span['size'])
            stretch = min(1.0, width / length)
            point = fitz.Point(pos)
            page.insert_text(point, value, fontname=font, fontsize=span['size'], color=rgb,
                             morph=(point, fitz.Matrix(stretch, 1)), overlay=True)
        count += len(jobs)
    if count:
        out = doc.tobytes(garbage=4, deflate=True)
        doc.close()
        path.write_bytes(out)
        print(path.name, count, 'name corrections')
    else:
        doc.close()

def patch_pptx(path):
    out = io.BytesIO()
    with zipfile.ZipFile(path) as source, zipfile.ZipFile(out, 'w') as dest:
        count = 0
        for entry in source.infolist():
            body = source.read(entry)
            if entry.filename.endswith('.xml'):
                xml = body.decode('utf-8')
                updated = pattern.sub(changed, xml)
                count += updated != xml
                body = updated.encode('utf-8')
            dest.writestr(entry, body)
    if count:
        path.write_bytes(out.getvalue())
        print(path.name, count, 'name corrections')

for pdf in (root / 'public/project').glob('*.pdf'):
    patch_pdf(pdf)
patch_pptx(root / 'public/project/presentation.pptx')
