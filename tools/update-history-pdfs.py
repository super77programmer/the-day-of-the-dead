#!/usr/bin/env python3
"""One-time migration correcting the dated history wording in prior PDF exports.

The editable website/print sources remain authoritative. This updates the existing
print exports without regenerating unrelated artwork, dimensions, or documents.
"""
from pathlib import Path
import fitz

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'project'
INK = (34 / 255, 23 / 255, 28 / 255)
CREAM = (250 / 255, 241 / 255, 219 / 255)


def install_font(doc, page, xref, name):
    family = 'DejaVuSerif.ttf' if name == 'HistorySerif' else 'DejaVuSans-Oblique.ttf' if name == 'HistoryItalic' else 'DejaVuSans.ttf'
    page.insert_font(fontname=name, fontfile='/usr/share/fonts/truetype/dejavu/' + family)


def redact(page, rect, color):
    page.add_redact_annot(fitz.Rect(*rect), fill=color, cross_out=False)


def text(page, position, value, font, size, color=INK):
    page.insert_text(position, value, fontname=font, fontsize=size, color=color)


def save(doc, name):
    path = ROOT / name
    tmp = path.with_suffix('.updated.pdf')
    doc.save(tmp, garbage=4, deflate=True)
    doc.close()
    tmp.replace(path)


brochure = fitz.open(ROOT / 'brochure.pdf')
p = brochure[1]
assert 'The first public celebrations.' in p.get_text(), 'Unexpected brochure version'
redact(p, (317.5, 149.1, 531, 203.2), CREAM)
redact(p, (317.5, 234.4, 518, 254.0), CREAM)
p.apply_redactions(images=0, graphics=0)
install_font(brochure, p, 5, 'HistoryBody')
for y, line in zip((156.75, 167.25, 177.75, 189, 199.5), (
    'Early public arts events. During the Chicano Movement,',
    'Self Help Graphics in East Los Angeles and Galería de la',
    'Raza in San Francisco shared remembrance through art.',
    'Altars and exhibitions inspired later processions and',
    'community workshops.',
)):
    text(p, (317.64, y), line, 'HistoryBody', 7.4)
text(p, (317.64, 241.5), 'begins its annual celebration, which grows into a major', 'HistoryBody', 7.4)
text(p, (317.64, 252), 'public festival. Schools, museums and libraries across the', 'HistoryBody', 7.4)

p = brochure[0]
install_font(brochure, p, 5, 'HistorySources')
label = 'KQED, Galería de la Raza and the 1972 altar'
font = fitz.Font(fontfile='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
text(p, (420.96 - font.text_length(label, fontsize=6.4) / 2, 425.25), label,
     'HistorySources', 6.4, (205 / 255, 191 / 255, 174 / 255))
save(brochure, 'brochure.pdf')

guide = fitz.open(ROOT / 'team-guide.pdf')
p = guide[0]
assert 'The first public celebrations' in p.get_text(), 'Unexpected guide version'
redact(p, (44.5, 517.6, 545, 531.7), (1, 1, 1))
redact(p, (59.5, 590.6, 520, 604.7), (1, 1, 1))
p.apply_redactions(images=0, graphics=0)
install_font(guide, p, 7, 'HistorySerif')
install_font(guide, p, 6, 'HistorySans')
text(p, (45, 528.75), 'generations. Early public arts events took place in Los Angeles and San Francisco in 1972,', 'HistorySerif', 10.5)
text(p, (60, 600.75), 'Timeline: 1848 border change, 1972 early arts events, UNESCO 2008, Coco 2017, 2020 online, 2021', 'HistorySans', 9.2)
p = guide[4]
assert 'Ten stops, ten different activities.' in p.get_text(), 'Unexpected guide ending'
redact(p, (44.5, 102.9, 543, 116.9), (1, 1, 1))
redact(p, (44.5, 137.4, 505, 151.4), (1, 1, 1))
redact(p, (44, 211.3, 331, 226.1), (1, 1, 1))
redact(p, (59.5, 192.4, 198, 206.5), (1, 1, 1))
p.apply_redactions(images=0, graphics=0)
install_font(guide, p, 6, 'HistorySans')
install_font(guide, p, 7, 'HistorySerif')
install_font(guide, p, 6, 'HistoryItalic')
text(p, (45, 114), 'there are 15 activities inspired by remembrance: finding signs of care, keeping the beat with', 'HistorySerif', 10.5)
text(p, (45, 148.5), 'painting an alebrije and sharing a drink. Some are inspired by Lucía’s story.', 'HistorySerif', 10.5)
text(p, (45, 222), 'Hand over: “After the final activity, the bridge leads home.”', 'HistoryItalic', 9.8, (122 / 255, 45 / 255, 18 / 255))
text(p, (60, 202.5), 'Fifteen stops, fifteen different activities.', 'HistorySans', 9.2)
save(guide, 'team-guide.pdf')

sources = fitz.open(ROOT / 'sources.pdf')
p = sources[0]
assert 'https://www.selfhelpgraphics.com/day-of-the-dead' in p.get_text(), 'Unexpected source register version'
redact(p, (48.5, 571.5, 304, 581.5), (1, 1, 1))
p.apply_redactions(images=0, graphics=0)
install_font(sources, p, 9, 'HistoryLink')
text(p, (49, 579), 'https://www.selfhelpgraphics.com/dia-de-los-muertos', 'HistoryLink', 9, (0, 0, 0))

p = sources.new_page(width=595.28, height=841.89)
p.insert_text((48, 65), 'History source update: California, 1972', fontname='hebo', fontsize=16)
p.insert_textbox(fitz.Rect(48, 90, 548, 245),
    'Self Help Graphics & Art describes its first Los Angeles celebration in 1972. '
    'KQED documents the 1972 Galeria de la Raza altar in San Francisco. '
    'These sources support specific early public arts events; they do not by themselves establish '
    'a single first public celebration across the United States. The original classroom brief '
    'and source register should still be checked before submission.', fontsize=10, lineheight=1.4)
p.insert_text((48, 270), 'Self Help Graphics & Art:', fontname='hebo', fontsize=10)
p.insert_text((48, 286), 'https://www.selfhelpgraphics.com/dia-de-los-muertos', fontsize=10, color=(0, 0, 1))
p.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(48, 275, 350, 289), 'uri': 'https://www.selfhelpgraphics.com/dia-de-los-muertos'})
p.insert_text((48, 314), 'KQED: Rene Yanez and the 1972 San Francisco altar:', fontname='hebo', fontsize=10)
url = 'https://www.kqed.org/arts/13833740/rene-yanez-revered-chicano-artist-and-gallery-founder-dies'
p.insert_textbox(fitz.Rect(48, 321, 548, 360), url, fontsize=9, color=(0, 0, 1))
p.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(48, 321, 548, 350), 'uri': url})
save(sources, 'sources.pdf')
print('Updated brochure, team guide and source register.')
