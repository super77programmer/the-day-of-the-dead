#!/usr/bin/env python3
"""Bring the presentation and group recording PDFs into line with the latest brief."""
from pathlib import Path
import fitz

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'project'
FONT = Path('C:/Windows/Fonts/arial.ttf')
NAVY = (17/255, 26/255, 47/255)
AQUA = (1, 245/255, 223/255)


def save(doc, target):
    temp = target.with_suffix('.updated.pdf')
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(target)


def update_presentation():
    target = ROOT / 'presentation.pdf'
    doc = fitz.open(target)
    page = doc[10]
    text = page.get_text()
    if 'Check the Step 4 dialogue, audio and captions.' not in text:
        page.add_redact_annot(fitz.Rect(43, 161, 905, 224), fill=NAVY, cross_out=False)
        page.apply_redactions(images=0, graphics=0)
        page.insert_font(fontname='CurrentBody', fontfile=str(FONT))
        page.insert_text((45, 184), 'Still needed: complete language videos, mobile-app evidence,', fontname='CurrentBody', fontsize=17, color=AQUA)
        page.insert_text((45, 207), 'group recording, role assignments, print checks and hand-in.', fontname='CurrentBody', fontsize=17, color=AQUA)
        page.add_redact_annot(fitz.Rect(43, 225, 905, 260), fill=NAVY, cross_out=False)
        page.apply_redactions(images=0, graphics=0)
        page.insert_text((45, 247), 'Check the Step 4 dialogue, audio and captions.', fontname='CurrentBody', fontsize=15.6, color=AQUA)
    save(doc, target)


def update_recording_pack():
    target = ROOT / 'group-recording-pack.pdf'
    doc = fitz.open(target)
    page = doc[3]
    old = next((block for block in page.get_text('blocks') if 'Check the two Task Sheet 3' in block[4].replace('ﬁ', 'fi')), None)
    if old:
        rect = fitz.Rect(old[0]-2, old[1]-1, old[2]+2, old[3]+2)
        page.add_redact_annot(rect, fill=(1, 1, 1), cross_out=False)
        page.apply_redactions(images=0, graphics=0)
        page.insert_font(fontname='PackText', fontfile=str(FONT))
        replacement = ('Check both Step 4 animated interviews. Verify the complete French and German dialogue, audible sound, '
                       'and matching captions from start to end.')
        result = page.insert_textbox(rect, replacement, fontname='PackText', fontsize=8.3, lineheight=1.23, color=(.13, .13, .16))
        if result < 0:
            raise RuntimeError('The updated Step 4 interview note does not fit its handout area.')
    save(doc, target)


update_presentation()
update_recording_pack()
print('Updated the presentation and group recording pack for the current language-video requirements.')
