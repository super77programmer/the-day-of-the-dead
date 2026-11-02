"""Convert the project's OFL Fraunces subset to a small Three.js typeface."""
import json
import re
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

root = Path(__file__).resolve().parents[1]
font = TTFont(root / 'node_modules/@fontsource/fraunces/files/fraunces-latin-500-normal.woff')
glyph_set = font.getGlyphSet()
scale = 1000 / font['head'].unitsPerEm

class Outline(BasePen):
    def __init__(self):
        super().__init__(glyph_set)
        self.commands = []
        self.start = None
    def point(self, p):
        return [str(round(p[0] * scale)), str(round(p[1] * scale))]
    def _moveTo(self, p):
        self.start = p
        self.commands += ['m', *self.point(p)]
    def _lineTo(self, p):
        self.commands += ['l', *self.point(p)]
    def _qCurveToOne(self, c, end):
        self.commands += ['q', *self.point(end), *self.point(c)]
    def _curveToOne(self, c1, c2, end):
        self.commands += ['b', *self.point(end), *self.point(c1), *self.point(c2)]
    def _closePath(self):
        if self.start:
            self._lineTo(self.start)

cmap = font.getBestCmap()
glyphs = {}
source = (root / 'src/world/lettering.ts').read_text(encoding='utf-8')
phrases = re.findall(r"(?:english|spanish):'((?:\\.|[^'])*)'", source)
characters = ''.join(sorted(set((' ?' + ''.join(phrases)).replace('\\n', '').replace("\\'", "'"))))
for char in characters:
    if ord(char) not in cmap:
        continue
    name = cmap[ord(char)]
    pen = Outline()
    glyph_set[name].draw(pen)
    glyphs[char] = {'ha': round(font['hmtx'][name][0] * scale, 2), 'x_min': 0, 'x_max': 1000, 'o': ' '.join(pen.commands)}
data = {'glyphs': glyphs, 'familyName': 'Remembrance Display', 'ascender': round(font['hhea'].ascent * scale), 'descender': round(font['hhea'].descent * scale), 'underlinePosition': -100, 'underlineThickness': 50, 'boundingBox': {'xMin': round(font['head'].xMin * scale), 'xMax': round(font['head'].xMax * scale), 'yMin': round(font['head'].yMin * scale), 'yMax': round(font['head'].yMax * scale)}, 'resolution': 1000, 'original_font_information': {'source': 'Fraunces 500, Fontsource', 'copyright': 'Copyright 2020 The Fraunces Project Authors', 'license': 'SIL Open Font License 1.1; see /fonts/Fraunces-OFL.txt'}, 'cssFontWeight': 'normal', 'cssFontStyle': 'normal'}
target = root / 'src/world/remembrance-font.json'
target.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
license_target = root / 'public/fonts/Fraunces-OFL.txt'
license_target.parent.mkdir(parents=True, exist_ok=True)
license_target.write_text((root / 'node_modules/@fontsource/fraunces/LICENSE').read_text(encoding='utf-8'), encoding='utf-8')
print(f'{len(glyphs)} glyphs, {target.stat().st_size} bytes')
