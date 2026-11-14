#!/usr/bin/env python3
"""Writes public/project/story.docx from the story used by the website.

    pip install python-docx
    node tools/export-academics.mjs > /tmp/academics.json
    python3 tools/build-story-docx.py /tmp/academics.json
"""
import json, re, sys
from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, Cm, RGBColor

data = json.load(open(sys.argv[1], encoding="utf-8"))
out = Path(__file__).resolve().parent.parent / "public" / "project" / "story.docx"
doc = Document()
for section in doc.sections:
    section.top_margin = section.bottom_margin = Cm(2.3)
    section.left_margin = section.right_margin = Cm(2.6)
normal = doc.styles["Normal"]
normal.font.name = "Georgia"
normal.font.size = Pt(12)
normal.paragraph_format.line_spacing = 1.5
normal.paragraph_format.space_after = Pt(6)
doc.core_properties.title = data["title"]
doc.core_properties.author = "Class 10E project group"
doc.core_properties.subject = "English Language Arts short story"

def run(paragraph, text, size=None, bold=False, italic=False, colour=None):
    r = paragraph.add_run(text)
    r.bold, r.italic = bold, italic
    if size: r.font.size = Pt(size)
    if colour: r.font.color.rgb = RGBColor(*colour)
    return r

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run(p, "English Language Arts · Short story", 10, colour=(0xA8, 0x55, 0x2A))
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run(p, data["title"], 24, bold=True, italic=True, colour=(0x7A, 0x2D, 0x12))
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run(p, f"An original story by the Class 10E project group · {data['words']} words", 10, colour=(0x66, 0x55, 0x50))

chapter = None
for part in data["parts"]:
    first = part["chapter"] != chapter
    if first:
        chapter = part["chapter"]
        h = doc.add_paragraph(); h.alignment = WD_ALIGN_PARAGRAPH.CENTER
        h.paragraph_format.space_before = Pt(14); h.paragraph_format.keep_with_next = True
        run(h, chapter.upper(), 9.5, bold=True, colour=(0xA8, 0x55, 0x2A))
    para = doc.add_paragraph(part["text"])
    para.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    if not first: para.paragraph_format.first_line_indent = Cm(0.8)

doc.add_page_break()
h = doc.add_paragraph(); run(h, "Story elements", 18, bold=True, colour=(0x7A, 0x2D, 0x12))
strip = lambda html: re.sub(r"<[^>]+>", "", html)
for title, rows in (("", data["elements"]), ("Literary devices", data["devices"])):
    if title:
        h = doc.add_paragraph(); h.paragraph_format.space_before = Pt(12)
        run(h, title, 15, bold=True, colour=(0x7A, 0x2D, 0x12))
    for name, text in rows:
        para = doc.add_paragraph(); para.paragraph_format.line_spacing = 1.25
        run(para, name + ": ", bold=True, colour=(0x7A, 0x2D, 0x12)); run(para, strip(text))
doc.save(out)
print("wrote", out)
