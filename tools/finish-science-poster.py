"""Add clear material and process illustrations to the current A3 science poster."""
from pathlib import Path
import fitz

ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / 'public/project/science-poster.pdf'
TEMP = PDF.with_name('science-poster.finished.pdf')
PAPER = (252 / 255, 245 / 255, 233 / 255)
INK = (48 / 255, 37 / 255, 54 / 255)
TEAL = (20 / 255, 106 / 255, 108 / 255)
RULE = (220 / 255, 197 / 255, 167 / 255)
WHITE = (1, 1, 1)
FONT = Path(r'C:\Windows\Fonts\arial.ttf')
BOLD = Path(r'C:\Windows\Fonts\arialbd.ttf')

def text(page, label, x, y, width, height, size, *, bold=False, color=INK):
    page.insert_textbox(fitz.Rect(x, y, x + width, y + height), label,
                        fontfile=str(BOLD if bold else FONT), fontsize=size,
                        color=color, lineheight=1.16, overlay=True)

def card(page, rect, fill=PAPER):
    page.draw_rect(fitz.Rect(*rect), color=RULE, fill=fill, width=0.8, overlay=True)

def check_icon(page, cx, cy, radius=8):
    page.draw_circle((cx, cy), radius, color=TEAL, fill=PAPER, width=1.5, overlay=True)
    page.draw_polyline([(cx - 4, cy), (cx - 1, cy + 4), (cx + 5, cy - 5)],
                       color=TEAL, width=1.7, overlay=True)

def material_icon(page, kind, cx, cy):
    if kind == 'bottle':
        page.draw_rect(fitz.Rect(cx - 6, cy - 10, cx + 6, cy + 10), color=TEAL,
                       fill=(0.95, 0.87, 0.73), width=1.4, overlay=True)
        page.draw_rect(fitz.Rect(cx - 3.5, cy - 14, cx + 3.5, cy - 10), color=TEAL,
                       fill=(0.95, 0.87, 0.73), width=1.2, overlay=True)
        page.draw_line((cx - 4, cy + 3), (cx + 4, cy + 3), color=TEAL, width=1, overlay=True)
    elif kind == 'shield':
        page.draw_polyline([(cx, cy - 14), (cx + 12, cy - 8), (cx + 9, cy + 6),
                            (cx, cy + 14), (cx - 9, cy + 6), (cx - 12, cy - 8),
                            (cx, cy - 14)], color=TEAL, width=1.5, overlay=True)
        page.draw_polyline([(cx - 5, cy), (cx - 1, cy + 4), (cx + 6, cy - 5)],
                           color=TEAL, width=1.5, overlay=True)
    else:
        page.draw_polyline([(cx, cy - 15), (cx - 10, cy + 1), (cx - 8, cy + 9),
                            (cx, cy + 13), (cx + 8, cy + 9), (cx + 10, cy + 1),
                            (cx, cy - 15)], color=TEAL, width=1.5, overlay=True)

def stage_icon(page, kind, cx, cy):
    if kind == 'plan':
        page.draw_rect(fitz.Rect(cx - 10, cy - 13, cx + 10, cy + 13), color=TEAL,
                       fill=PAPER, width=1.3, overlay=True)
        for offset in (-5, 0, 5):
            page.draw_line((cx - 5, cy + offset), (cx + 5, cy + offset), color=TEAL,
                           width=1, overlay=True)
    elif kind == 'protect':
        page.draw_polyline([(cx, cy - 14), (cx + 11, cy - 8), (cx + 8, cy + 5),
                            (cx, cy + 14), (cx - 8, cy + 5), (cx - 11, cy - 8),
                            (cx, cy - 14)], color=TEAL, width=1.4, overlay=True)
        check_icon(page, cx, cy)
    elif kind == 'care':
        page.draw_rect(fitz.Rect(cx - 9, cy - 11, cx + 9, cy + 12), color=TEAL,
                       fill=PAPER, width=1.4, overlay=True)
        page.draw_rect(fitz.Rect(cx - 4, cy - 15, cx + 4, cy - 10), color=TEAL,
                       fill=PAPER, width=1.1, overlay=True)
        page.draw_line((cx - 5, cy + 1), (cx + 5, cy + 1), color=TEAL, width=1, overlay=True)
    else:
        check_icon(page, cx, cy, 12)

def build():
    with fitz.open(PDF) as doc:
        page = doc[0]
        if abs(page.rect.width - 841.89) > 2 or abs(page.rect.height - 1190.55) > 2:
            raise ValueError(f'Unexpected science-poster size: {page.rect}')

        panel = fitz.Rect(423, 855, 809, 1147)
        page.draw_rect(panel, color=RULE, fill=PAPER, width=0.8, overlay=True)
        text(page, 'For the avatar: materials and professional steps', 436, 867, 356, 20,
             13.2, bold=True, color=TEAL)
        text(page, 'Illustrated examples of material roles', 436, 893, 356, 15,
             9.2, bold=True)

        materials = [
            ('bottle', 'Preservatives', 'Some formulations change tissue proteins.'),
            ('shield', 'Antimicrobials', 'Help limit microbial growth.'),
            ('drop', 'Moisture control', 'Help manage tissue moisture.'),
        ]
        for index, (kind, title, description) in enumerate(materials):
            x = 436 + index * 117
            card(page, (x, 910, x + 111, 970), (1, 0.98, 0.93))
            material_icon(page, kind, x + 16, 941)
            text(page, title, x + 33, 920, 76, 15, 8.5, bold=True, color=TEAL)
            text(page, description, x + 33, 938, 74, 28, 7.2)

        text(page, 'Illustrated overview of the professional process', 436, 980, 356, 14,
             9.2, bold=True)
        stages = [
            ('plan', 'Assess and plan', 'Trained staff assess needs and plan care.'),
            ('protect', 'Prepare safely', 'The setting is prepared to protect people.'),
            ('care', 'Specialist care', 'Qualified professionals follow regulated standards.'),
            ('review', 'Review respectfully', 'Review and arrange respectful care.'),
        ]
        for index, (kind, title, description) in enumerate(stages):
            x = 436 + index * 91
            card(page, (x, 999, x + 85, 1102), (1, 0.98, 0.93))
            cx = x + 42.5
            stage_icon(page, kind, cx, 1023)
            text(page, title, x + 3, 1043, 79, 23, 8.0, bold=True, color=TEAL)
            text(page, description, x + 4, 1067, 77, 32, 7.0)

        text(page, 'Classroom overview only. This is not a procedure to copy.',
             436, 1110, 356, 18, 8.0, bold=True, color=TEAL)
        doc.save(TEMP, garbage=4, deflate=True, clean=True)
    TEMP.replace(PDF)

if __name__ == '__main__':
    build()
