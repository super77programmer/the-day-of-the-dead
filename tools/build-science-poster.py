"""Render the A3 poster using the same labels and conceptual figures as the website."""
from pathlib import Path
from subprocess import run, check_output
from tempfile import TemporaryDirectory
from xml.sax.saxutils import escape
import json
import re

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A3
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parent.parent
NAVY = '#231a31'
INK = '#302536'
TEAL = '#146a6c'
MARIGOLD = '#c57132'
PAPER = '#fcf5e9'
RULE = '#dcc5a7'
WIDTH, HEIGHT = A3
FONT_DIR = Path('/usr/share/fonts/truetype/dejavu')

SOURCE = """
import { bones, joints, boneChemistry, embalming } from './src/academics/data.mjs';
import { skeletonSVG } from './src/academics/skeleton-svg.mjs';
import { jointDiagram, muscleDiagram, preservationDiagram } from './src/academics/science-illustrations.mjs';
console.log(JSON.stringify({bones,joints,boneChemistry,embalming,
 skeleton:skeletonSVG({interactive:false}),jointArt:joints.map(j=>jointDiagram(j.id)),
 armArt:[muscleDiagram(true),muscleDiagram(false)],preservation:preservationDiagram()}));
"""
data = json.loads(check_output(['node', '--input-type=module', '-e', SOURCE], cwd=ROOT))

pdfmetrics.registerFont(TTFont('Body', str(FONT_DIR / 'DejaVuSans.ttf')))
pdfmetrics.registerFont(TTFont('BodyBold', str(FONT_DIR / 'DejaVuSans-Bold.ttf')))

def color(code):
    return HexColor(code)

def text(canvas, string, x, top, width, *, size=13, bold=False, fill=INK):
    style = ParagraphStyle('poster', fontName='BodyBold' if bold else 'Body',
                           textColor=color(fill), fontSize=size, leading=size * 1.34)
    wrapped = Paragraph(escape(string), style)
    _, height = wrapped.wrap(width, HEIGHT)
    wrapped.drawOn(canvas, x, HEIGHT - top - height)
    return top + height

def card(canvas, x, top, width, height, fill=PAPER):
    canvas.setFillColor(color(fill))
    canvas.setStrokeColor(color(RULE))
    canvas.roundRect(x, HEIGHT - top - height, width, height, 12, fill=1, stroke=1)

def entries(canvas, rows, x, top, width):
    for title, description in rows:
        top = text(canvas, title, x, top, width, size=12, bold=True, fill=TEAL)
        top = text(canvas, description, x, top + 2, width, size=12) + 8
    return top

skeleton_styles = re.findall(r'\.sk-[^{}]+\{[^}]+\}', (ROOT / 'src/academics/print.css').read_text())
figure_styles = (ROOT / 'src/academics/science-illustrations.css').read_text()
style = ''.join(skeleton_styles) + figure_styles

def graphic(canvas, temp, name, svg, x, top, width, height, background=None):
    # Put the art in a self-contained SVG so export uses the website's colours.
    head, content = svg.split('>', 1)
    bg = f'<rect width="100%" height="100%" fill="{background}"/>' if background else ''
    source = temp / (name + '.svg')
    target = temp / (name + '.png')
    source.write_text(head + ' xmlns="http://www.w3.org/2000/svg" style="width:auto">' +
                      '<style>' + style + '</style>' + bg + content, encoding='utf-8')
    run(['inkscape', str(source), '--export-width=1250', '--export-filename=' + str(target)], check=True, capture_output=True)
    canvas.drawImage(str(target), x, HEIGHT - top - height, width, height,
                     preserveAspectRatio=True, anchor='c', mask='auto')

def build():
    canvas = Canvas(str(ROOT / 'public/project/science-poster.pdf'), pagesize=A3, invariant=True)
    canvas.setTitle('Built to move | Biology and Chemistry poster')
    canvas.setFillColor(color(PAPER))
    canvas.rect(0, 0, WIDTH, HEIGHT, fill=1, stroke=0)
    canvas.setFillColor(color(NAVY))
    canvas.rect(0, HEIGHT - 130, WIDTH, 130, fill=1, stroke=0)
    text(canvas, 'PATHS OF REMEMBRANCE · CLASS 10E · SCIENCE', 34, 25, 740,
         bold=True, size=13, fill='#f4b365')
    text(canvas, 'Built to move', 34, 46, 740, bold=True, size=37, fill='#fff7e6')
    text(canvas, 'Bones, joint motion and the chemistry of preservation', 34, 101, 740,
         size=14, fill='#fff7e6')
    with TemporaryDirectory() as directory:
        temp = Path(directory)
        card(canvas, 32, 150, 405, 460, NAVY)
        text(canvas, 'The avatar’s 18 labelled skeletal parts', 50, 168, 364,
             bold=True, size=15, fill='#fff7e6')
        graphic(canvas, temp, 'skeleton', data['skeleton'], 40, 193, 389, 397, NAVY)

        card(canvas, 451, 150, 358, 460)
        text(canvas, 'The elbow’s opposing muscles', 465, 167, 328, bold=True, size=18)
        for index, (caption, meaning) in enumerate([
            ('Bend the elbow', 'Biceps contracts. Triceps relaxes.'),
            ('Straighten the elbow', 'Triceps contracts. Biceps relaxes.'),
        ]):
            top = 199 + 129 * index
            graphic(canvas, temp, f'arm-{index}', data['armArt'][index], 466, top, 150, 112)
            text(canvas, caption, 624, top + 16, 169, bold=True, size=14, fill=TEAL)
            text(canvas, meaning, 624, top + 49, 169, size=13)
        entries(canvas, [
            ('Muscles pull on bones', 'Tendons transmit the pull. Ligaments connect bone to bone and help stabilise joints.'),
            ('Bone is a composite', 'Mineral provides stiffness. Collagen adds toughness.'),
        ], 467, 464, 320)

        text(canvas, 'Three joint movements', 33, 624, 760, bold=True, size=20)
        for index, joint in enumerate(data['joints']):
            x = 32 + index * 262
            card(canvas, x, 655, 253, 127)
            graphic(canvas, temp, f'joint-{index}', data['jointArt'][index], x + 4, 666, 97, 90)
            top = text(canvas, joint['name'], x + 102, 666, 144, size=13, bold=True, fill=TEAL)
            text(canvas, joint['where'] + ' · ' + joint['move'], x + 102, top + 4, 143, size=11)

        evidence = data['embalming']
        text(canvas, 'Why preservation can slow decay', 33, 791, 772, bold=True, size=20)
        text(canvas, evidence['note'], 33, 815, 776, size=12)
        card(canvas, 32, 855, 378, 282)
        text(canvas, 'Protein cross-links', 46, 868, 342, size=15, bold=True, fill=TEAL)
        graphic(canvas, temp, 'preservation', data['preservation'], 44, 893, 354, 107)
        text(canvas, evidence['chemistry'], 46, 1005, 346, size=12)
        text(canvas, evidence['safety'], 46, 1070, 346, size=11.5)

        card(canvas, 423, 855, 386, 282)
        text(canvas, 'Material roles and professional stages', 436, 868, 358, size=15, bold=True, fill=TEAL)
        top = entries(canvas, evidence['materials'], 436, 894, 358)
        text(canvas, 'Assess and plan · prepare · specialist care · review', 436,
             top + 4, 358, size=11.5, bold=True, fill=TEAL)
    text(canvas, 'Sources: OpenStax Anatomy and Physiology 2e, chapters 6–9, and CDC / NIOSH, Formaldehyde.',
         33, 1155, 774, size=10)
    canvas.showPage()
    canvas.save()

if __name__ == '__main__':
    build()
