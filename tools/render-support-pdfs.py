"""Build current print companions from the same data used by the website."""
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

import fitz

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'project'
FONT_DIR = Path('C:/Windows/Fonts')
PAGE = fitz.paper_rect('a4')
MARGIN = 44
WIDTH = PAGE.width - MARGIN * 2
INK = (0.16, 0.13, 0.18)
PLUM = (0.24, 0.17, 0.27)
MUTED = (0.40, 0.36, 0.39)
GOLD = (0.84, 0.49, 0.15)
TEAL = (0.24, 0.45, 0.43)
CREAM = (0.985, 0.966, 0.922)
PALE = (0.95, 0.925, 0.87)
LINE = (0.83, 0.79, 0.71)
FONTS = {
    'sans': ('arial.ttf', 'C:/Windows/Fonts/arial.ttf'),
    'bold': ('arialbd.ttf', 'C:/Windows/Fonts/arialbd.ttf'),
    'italic': ('ariali.ttf', 'C:/Windows/Fonts/ariali.ttf'),
    'serif': ('georgiab.ttf', 'C:/Windows/Fonts/georgiab.ttf'),
}
FONT_OBJECTS = {key: fitz.Font(fontfile=value[1]) for key, value in FONTS.items()}


def clean(text):
    return (str(text).replace('’', "'").replace('‘', "'").replace('“', '"')
            .replace('”', '"').replace('—', '-').replace('–', '-').replace('·', '/').replace('→', '->'))


def wrap(text, font, size, width):
    result = []
    for paragraph in clean(text).splitlines() or ['']:
        if not paragraph:
            result.append('')
            continue
        words = paragraph.split()
        line = ''
        for word in words:
            trial = f'{line} {word}'.strip()
            if line and font.text_length(trial, fontsize=size) > width:
                result.append(line)
                line = word
            else:
                line = trial
        result.append(line)
    return result


def add_text(page, text, x, y, width, size=9, font='sans', color=INK, leading=None):
    leading = leading or size * 1.38
    for line in wrap(text, FONT_OBJECTS[font], size, width):
        if line:
            page.insert_text((x, y), line, fontname=font, fontsize=size, color=color)
        y += leading
    return y


def top(page, eyebrow, title, number):
    page.draw_rect(page.rect, color=None, fill=(1, 1, 1))
    for name, (_, file) in FONTS.items():
        page.insert_font(fontname=name, fontfile=file)
    page.draw_rect(fitz.Rect(0, 0, PAGE.width, 7), color=None, fill=GOLD)
    page.insert_text((MARGIN, 26), eyebrow.upper(), fontname='bold', fontsize=7.6, color=MUTED)
    page.insert_text((MARGIN, 58), title, fontname='serif', fontsize=19, color=PLUM)
    page.draw_line((MARGIN, 69), (PAGE.width - MARGIN, 69), color=LINE, width=.6)
    page.draw_line((MARGIN, PAGE.height - 34), (PAGE.width - MARGIN, PAGE.height - 34), color=LINE, width=.6)
    page.insert_text((MARGIN, PAGE.height - 20), 'Paths of Remembrance  |  Class 10E Group 2', fontname='sans', fontsize=7.2, color=MUTED)
    page.insert_text((PAGE.width - MARGIN - 28, PAGE.height - 20), str(number), fontname='bold', fontsize=7.4, color=MUTED)


def new_page(doc, eyebrow, title, number):
    page = doc.new_page(width=PAGE.width, height=PAGE.height)
    top(page, eyebrow, title, number)
    return page


def add_bullets(page, items, x, y, width, size=8.2):
    for item in items:
        page.draw_circle((x + 3, y - 3), 2, color=GOLD, fill=GOLD, width=.5)
        y = add_text(page, item, x + 14, y, width - 14, size=size, color=INK, leading=size * 1.25)
        y += 3
    return y


def draw_guide_section(page, item, y, index):
    x = MARGIN
    width = WIDTH
    page.draw_rect(fitz.Rect(x, y, x + width, y + 1.5), color=None, fill=LINE)
    y += 14
    meta = f"{index}. {item['speaker']}  /  {item['seconds']} sec  /  {item['scene']}"
    page.insert_text((x, y), clean(meta), fontname='bold', fontsize=7.7, color=TEAL)
    y += 17
    for line in wrap(item['title'], FONT_OBJECTS['serif'], 12, width):
        page.insert_text((x, y), line, fontname='serif', fontsize=12, color=PLUM)
        y += 15
    y += 2
    page.insert_text((x, y), 'SAY', fontname='bold', fontsize=7, color=GOLD)
    y += 12
    y = add_text(page, item['script'], x + 28, y, width - 28, size=9, leading=12.2)
    y += 2
    page.insert_text((x, y), 'SHOW', fontname='bold', fontsize=7, color=GOLD)
    y += 11
    for point in item['points']:
        y = add_text(page, point, x + 28, y, width - 28, size=7.8, color=MUTED, leading=10.3)
    if item.get('transition'):
        y += 1
        page.insert_text((x + 28, y), 'Handover: ', fontname='bold', fontsize=7.3, color=TEAL)
        prefix_w = FONT_OBJECTS['bold'].text_length('Handover: ', fontsize=7.3)
        y = add_text(page, item['transition'], x + 28 + prefix_w, y, width - 28 - prefix_w, size=7.3, color=TEAL, leading=9.6)
    return y + 11


def make_team_guide(payload):
    guide = payload['guide']
    doc = fitz.open()

    page = new_page(doc, 'Presentation mode / live class talk', 'Paths of Remembrance', 1)
    page.insert_text((MARGIN, 95), 'Class 10E / Group 2', fontname='bold', fontsize=11, color=TEAL)
    page.draw_rect(fitz.Rect(MARGIN, 111, PAGE.width - MARGIN, 160), color=None, fill=PLUM)
    page.insert_text((MARGIN + 16, 132), 'A 2:45 prepared route', fontname='serif', fontsize=17, color=CREAM)
    page.insert_text((MARGIN + 16, 150), 'The school caps the live presentation at 3 minutes. Leave the remaining seconds for movement.', fontname='sans', fontsize=8.2, color=CREAM)
    y = 181
    y = add_text(page, 'This live class presentation is separate from the Step 7 YouTube promo, which needs its own 3-5 minute recording.', MARGIN, y, WIDTH, size=8.6, color=MUTED)
    y += 12
    page.insert_text((MARGIN, y), 'SPEAKER ORDER', fontname='bold', fontsize=8, color=GOLD)
    y += 13
    col_w = (WIDTH - 12) / 2
    row_h = 22
    for i, item in enumerate(guide):
        col = i % 2
        row = i // 2
        x = MARGIN + col * (col_w + 12)
        top_y = y + row * row_h
        page.insert_text((x, top_y + 8), f"{i+1:02d}  {clean(item['speaker'])}", fontname='bold', fontsize=7.4, color=PLUM)
        title = clean(item['title'])
        page.insert_text((x, top_y + 18), f"{item['seconds']} sec  /  {title[:48]}", fontname='sans', fontsize=6.8, color=MUTED)
    y += 5 * row_h + 13
    page.insert_text((MARGIN, y), 'GROUP 2 ROSTER', fontname='bold', fontsize=8, color=GOLD)
    y += 11
    names = payload['roster']
    chips_y = y
    chip_w = (WIDTH - 18) / 4
    for i, name in enumerate(names):
        row, col = divmod(i, 4)
        x = MARGIN + col * (chip_w + 6)
        rect = fitz.Rect(x, chips_y + row * 24, x + chip_w, chips_y + row * 24 + 19)
        page.draw_rect(rect, color=LINE, fill=CREAM, width=.55)
        page.insert_text((x + 7, chips_y + row * 24 + 12), clean(name), fontname='bold', fontsize=7, color=PLUM)
    y = chips_y + 2 * 24 + 8
    page.insert_text((MARGIN, y), 'REHEARSE TO THE SCHOOL CHECKLIST', fontname='bold', fontsize=8, color=GOLD)
    y += 13
    y = add_bullets(page, payload['classPresentation'], MARGIN, y, WIDTH, 8.2)
    y += 7
    add_text(page, 'Presentation habits: look up, speak clearly, keep a professional posture, and listen carefully during the peer questions.', MARGIN, y, WIDTH, size=7.8, color=MUTED)

    groups = [guide[0:3], guide[3:6], guide[6:9]]
    for pnum, group in enumerate(groups, start=2):
        page = new_page(doc, 'Prepared lines / show the matching project evidence', 'Speaking script', pnum)
        y = 88
        for offset, item in enumerate(group):
            idx = (pnum - 2) * 3 + offset + 1
            y = draw_guide_section(page, item, y, idx)
        if y > PAGE.height - 50:
            raise RuntimeError(f'Guide page {pnum} content overlaps its footer at y={y:.1f}')

    page = new_page(doc, 'Practice / teacher questions', 'Be ready to explain your choices', 5)
    y = 87
    for i, item in enumerate(guide):
        question, answer = item['qa'][0]
        page.insert_text((MARGIN, y), f"{i+1}. {clean(question)}", fontname='bold', fontsize=8, color=PLUM)
        y += 12
        y = add_text(page, answer, MARGIN + 14, y, WIDTH - 14, size=7.6, color=MUTED, leading=9.6)
        y += 5
    y += 2
    page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + 51), color=None, fill=CREAM)
    page.insert_text((MARGIN + 10, y + 16), 'SUBMISSION REMINDER', fontname='bold', fontsize=7.5, color=GOLD)
    add_text(page, 'The group leader submits each group product once. Each student submits individual work through the assigned Classroom activity. Keep the Maths Task Sheet 2 hard copy and mobile-game recording.', MARGIN + 10, y + 31, WIDTH - 20, size=7.5, color=INK, leading=9)
    doc.set_metadata({'title': 'Paths of Remembrance - Group 2 live presentation guide', 'author': 'Class 10E Group 2', 'subject': '2 minute 45 second classroom presentation plan'})
    target = OUT / 'team-guide.pdf'
    temp = target.with_suffix('.new.pdf')
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(target)


SOURCE_SUPPORT = {
    'unesco': 'Cultural context and UNESCO recognition; inscription in 2008, first proclaimed in 2003.',
    'inpi': 'Mexico National Institute of Indigenous Peoples, meanings of elements placed on ofrendas.',
    'shg': 'Self Help Graphics community arts and public remembrance in Los Angeles.',
    'galeria': 'A 1972 San Francisco altar and public art history at Galería de la Raza.',
    'sacramento': 'Local reporting on an early Sacramento procession in 1975.',
    'mexicarte': 'Austin Viva la Vida festival history and community programming.',
    'latimes': 'Hollywood Forever festival and contemporary context; use it as a secondary report.',
    'usps': 'The Postal Service 2021 Day of the Dead stamp release.',
    'openstax': 'Bone structure, joints, skeletal movement and anatomy.',
    'boneCounts': 'Adult bone count and the change in bone number during growth.',
    'niosh': 'Formaldehyde exposure limits, hazards and safety guidance.',
    'epaIncense': 'Indoor air-pollution research on candles and incense.',
    'gimp': 'Official GIMP editing, image, layer and colour documentation.',
    'censusMexican': '2024 ACS one-year B03001 detailed origin estimates, including Mexican origin.',
    'censusMexican5year': '2024 ACS five-year B03001 detailed origin estimates by geography.',
    'marigoldAg': 'Extension guidance on Tagetes varieties and nematode management conditions.',
    'marigold': 'Experimental evidence on alpha-terthienyl and nematode response; interpret the study scope carefully.',
    'incense': 'Measured particle emissions from incense combustion in an experimental house.',
    'desmos': 'Graphing tool reference for plotting and checking the six equations.',
}


def draw_source_card(page, source, y):
    x = MARGIN
    page.insert_text((x, y), f"{source['key']}  /  {source['label']}", fontname='bold', fontsize=8.1, color=PLUM)
    y += 11
    y = add_text(page, SOURCE_SUPPORT.get(source['key'], 'Reference for checking project content.'), x + 12, y, WIDTH - 12, size=7.35, color=MUTED, leading=9.2)
    url = source['url']
    host = urlsplit(url).netloc.replace('www.', '')
    display = (host + '  /  open source')[:100]
    link_y = y + 1
    page.insert_text((x + 12, link_y), display, fontname='sans', fontsize=7.1, color=TEAL)
    page.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(x + 11, link_y - 8, x + 11 + FONT_OBJECTS['sans'].text_length(display, fontsize=7.1), link_y + 2), 'uri': url})
    return link_y + 12


def make_sources(payload):
    sources = payload['sources']
    doc = fitz.open()
    chunks = [sources[:9], sources[9:]]
    page = new_page(doc, f"Source register / updated {payload['date']}", 'References and evidence limits', 1)
    y = 88
    y = add_text(page, 'This register follows the live academic pages and current school checklist. Select any source name to open the original or publisher page. Verify the official task-sheet rubric in Google Classroom before submission.', MARGIN, y, WIDTH, size=8.3, color=MUTED, leading=11.4)
    y += 10
    page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + 43), color=None, fill=CREAM)
    page.insert_text((MARGIN + 10, y + 15), 'HISTORY WORDING', fontname='bold', fontsize=7.3, color=GOLD)
    add_text(page, 'The school asks for the first year Día de Muertos was celebrated in the United States. The cited sources document early public arts events in California in 1972, but they do not establish a single first-ever observance.', MARGIN + 10, y + 30, WIDTH - 20, size=7.2, color=INK, leading=9)
    y += 56
    for source in chunks[0]:
        y = draw_source_card(page, source, y)
    if y > PAGE.height - 44:
        raise RuntimeError(f'Source register page 1 overlaps footer at y={y:.1f}')

    page = new_page(doc, 'School task citations / source register', 'Further reading', 2)
    y = 88
    for source in chunks[1]:
        y = draw_source_card(page, source, y)
    y += 8
    page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + 74), color=None, fill=CREAM)
    page.insert_text((MARGIN + 10, y + 17), 'HOW TO USE THE POPULATION TABLE', fontname='bold', fontsize=7.3, color=GOLD)
    add_text(page, 'B03001 is “Hispanic or Latino Origin by Specific Origin.” Compare its Mexican-origin state counts. Do not substitute the broader Hispanic or Latino total, and do not confuse population count with the percentage of a state.', MARGIN + 10, y + 33, WIDTH - 20, size=7.2, color=INK, leading=9)
    y += 87
    page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + 68), color=None, fill=PALE)
    page.insert_text((MARGIN + 10, y + 16), 'SCOPE AND RESPECT', fontname='bold', fontsize=7.3, color=GOLD)
    add_text(page, 'The family and town in the story are fictional. Practices vary between regions and families. Sources support the stated examples; they do not represent every community or belief.', MARGIN + 10, y + 32, WIDTH - 20, size=7.2, color=INK, leading=9)
    if y + 68 > PAGE.height - 43:
        raise RuntimeError(f'Source register page 2 overlaps footer at y={y+68:.1f}')
    doc.set_metadata({'title': 'Paths of Remembrance - source register', 'author': 'Class 10E Group 2', 'subject': 'Academic references for the integrated project'})
    target = OUT / 'sources.pdf'
    temp = target.with_suffix('.new.pdf')
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(target)


def draw_note(page, heading, body, y, *, size=8.1, fill=CREAM):
    heading_lines = wrap(heading, FONT_OBJECTS['bold'], 8.4, WIDTH - 24)
    body_lines = wrap(body, FONT_OBJECTS['sans'], size, WIDTH - 24)
    height = 14 + 10.5 * len(heading_lines) + 4 + size * 1.3 * len(body_lines) + 12
    page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + height), color=LINE, fill=fill, width=.5)
    page.draw_rect(fitz.Rect(MARGIN, y, MARGIN + 3, y + height), color=None, fill=GOLD)
    yy = y + 15
    for line in heading_lines:
        page.insert_text((MARGIN + 12, yy), line, fontname='bold', fontsize=8.4, color=PLUM)
        yy += 10.5
    add_text(page, body, MARGIN + 12, yy + 2, WIDTH - 24, size=size, color=INK, leading=size * 1.3)
    return y + height + 7


def make_teacher_guide(payload):
    doc = fitz.open()
    page = new_page(doc, f"Teacher and group preview / updated {payload['date']}", 'The academic journey', 1)
    y = 88
    y = add_text(page, 'Class 10E · Group 2 · Paths of Remembrance', MARGIN, y, WIDTH, size=9.3, font='bold', color=TEAL)
    y += 6
    y = draw_note(page, 'Begin at the skull entrance', 'From the home screen, choose Begin Academic Tour. The group introduction names all seven students, then Enter the Town takes visitors to the original skull entrance. The guided route opens each required learning stop in sequence; students cannot skip ahead during this route. The French/German theatre is placed beside the cemetery graves.', y, size=8.15, fill=PALE)
    y += 3
    page.insert_text((MARGIN, y + 8), 'GUIDED SUBJECT ROUTE', fontname='bold', fontsize=7.6, color=GOLD)
    y += 19
    row_h = 34
    for index, item in enumerate(payload['route'], 1):
        bg = CREAM if index % 2 else PALE
        page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + row_h - 2), color=None, fill=bg)
        page.insert_text((MARGIN + 9, y + 13), f"{index:02d}", fontname='bold', fontsize=8.3, color=GOLD)
        page.insert_text((MARGIN + 34, y + 13), clean(item['subject']), fontname='bold', fontsize=8.2, color=PLUM)
        page.insert_text((MARGIN + 154, y + 13), clean(item['title']), fontname='sans', fontsize=7.7, color=INK)
        meta = f"{item['stop']}  /  {item['speaker']}"
        page.insert_text((MARGIN + 34, y + 27), clean(meta), fontname='sans', fontsize=7.0, color=MUTED)
        y += row_h
    y += 5
    y = draw_note(page, 'What the world demonstrates', 'The Playroom animates the group’s artwork as a disc, then opens the embedded browser game on the virtual TV. The game is part of this website; the printed artwork is not a native PlayStation game disc. Mathematics content uses three lines and three parabolas. The player must finish all six route pieces in the guided academic run.', y, size=8.0)
    if y > PAGE.height - 43:
        raise RuntimeError(f'Teacher guide page 1 overlaps footer at y={y:.1f}')

    page = new_page(doc, 'Current school requirements / evidence still to verify', 'Ready in the site; work still needed', 2)
    y = 88
    notes = [
        ('Step 3 · mobile maths evidence', 'The browser game demonstrates the six equations. The group still needs teacher approval that this counts as the mobile app, or it must use the designated mobile app and record a complete phone playthrough with the equations visible.'),
        ('Step 4 · French and German interviews', 'The classroom films have scripts and timed captions. Check the full assigned-language dialogue, audio and captions.'),
        ('Step 5–6 · print and poster', 'The group still needs to confirm GIMP versus Photoshop with the teacher, then verify the correct template and print-ready work. Print and inspect the brochure, cover and Biology/Chemistry poster, including all required labelled parts, movements and embalming-process pictures.'),
        ('Step 7 · group YouTube promo', 'Record 3–5 minutes while the deck’s minimum-duration wording is clarified. All seven members must appear and speak in English and Arabic; each says at least three French or German sentences describing the festival and their opinion. Include four persuasive techniques, a counterclaim and a reasoned refutation.'),
        ('Step 8 and Step 10 · individual evidence', 'Each student submits their own assigned-language video. The student reports completing their own individual task, but the site cannot verify that video or its Classroom upload. Use the exact Science Reflection questions in Classroom; the PDF deck moves from Step 8 to Step 10 and may omit a separate Step 9.'),
        ('Dates, roles and hand-in', 'Group deadline: Tuesday 8 December 2026 at 8:30 a.m. The Step 8/10 slides say Tuesday 9 December, but 9 December 2026 is Wednesday. Confirm the intended date. The group must assign five roles. The group leader submits group work once; individual work goes to each student’s Classroom assignment.'),
    ]
    for heading, body in notes:
        y = draw_note(page, heading, body, y, size=7.65, fill=CREAM if int(y) % 2 else PALE)
    y += 1
    page.insert_text((MARGIN, y + 7), 'OPEN THE SOURCE MATERIALS', fontname='bold', fontsize=7.4, color=GOLD)
    labels = [('Latest school brief', 'school-brief-latest.pdf'), ('Full task checklist', 'requirements.pdf'), ('Research sources', 'sources.pdf')]
    x = MARGIN
    for label, path in labels:
        display = label + '  ↗'
        page.insert_text((x, y + 21), display, fontname='sans', fontsize=7.6, color=TEAL)
        width = FONT_OBJECTS['sans'].text_length(display, fontsize=7.6)
        page.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(x, y + 12, x + width, y + 24), 'uri': 'https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/project/' + path})
        x += width + 18
    if y + 24 > PAGE.height - 43:
        raise RuntimeError(f'Teacher guide page 2 overlaps footer at y={y+24:.1f}')
    doc.set_metadata({'title': 'Paths of Remembrance - teacher preview', 'author': 'Class 10E Group 2', 'subject': '3D academic route and current school evidence status'})
    target = OUT / 'teacher-guide.pdf'
    temp = target.with_suffix('.new.pdf')
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(target)


def make_reflection_guide(payload):
    doc = fitz.open()
    page = new_page(doc, 'Individual assignment / Step 10', 'Science reflection planner', 1)
    y = 88
    y = draw_note(page, 'Use the exact questions in Google Classroom', 'The updated school PDF names an individual Science Reflection but does not include its exact questions. This planner helps you collect evidence and think before answering. It is not the official question sheet, and it does not claim that any student completed or submitted a reflection.', y, size=8.35, fill=PALE)
    y = draw_note(page, 'A personal answer should show your own learning', 'Use examples you actually worked on or discussed. Mention a page, equation, poster detail, screenshot, source or recording when relevant. Describe your own contribution honestly; do not copy a model experience.', y, size=8.3)
    prompts = [
        ('What Biology idea did I understand or explain?', 'Choose a real example, such as bone structure, the biceps and triceps, or one of the joint models. Explain it in your own words.'),
        ('What Chemistry idea did I understand or explain?', 'Use a real example from the marigold research, bone composition, incense combustion or the professional preservation overview.'),
        ('How did the science change or support a project decision?', 'Name the part of the website, game, poster or explanation that used the science. Say which evidence helped you decide.'),
        ('What was difficult, and what would I improve?', 'Describe something that actually happened. Explain one next step, and how you would tell whether the change worked.'),
    ]
    for heading, body in prompts:
        y = draw_note(page, heading, body, y, size=7.8, fill=CREAM)
    if y > PAGE.height - 43:
        raise RuntimeError(f'Reflection planner page 1 overlaps footer at y={y:.1f}')

    page = new_page(doc, 'Individual assignment / evidence and submission', 'Plan with evidence', 2)
    y = 90
    y = add_text(page, 'Before opening the official reflection, make a small evidence list. Keep personal opinions and group observations separate.', MARGIN, y, WIDTH, size=8.7, color=MUTED)
    y += 16
    for heading, hint in [
        ('My contribution', 'What I personally made, checked, explained, recorded or revised'),
        ('Science evidence', 'Poster label, research note, source, diagram or project decision'),
        ('What I learned', 'One idea I can explain clearly now'),
        ('What I would change', 'A specific improvement and how I would check it'),
    ]:
        page.insert_text((MARGIN, y), heading, fontname='bold', fontsize=8.4, color=PLUM)
        y += 13
        page.draw_rect(fitz.Rect(MARGIN, y, PAGE.width - MARGIN, y + 58), color=LINE, fill=CREAM, width=.5)
        add_text(page, hint, MARGIN + 10, y + 15, WIDTH - 20, size=7.4, color=MUTED)
        y += 72
    y += 3
    y = draw_note(page, 'Submit individually', 'Answer the teacher’s exact questions and submit in the Step 10 Google Classroom assignment. The group leader’s group submission does not replace individual reflections. The deck labels Tuesday 9 December 2026, which is a Wednesday; confirm the intended date with the teacher.', y, size=7.8, fill=PALE)
    if y > PAGE.height - 43:
        raise RuntimeError(f'Reflection planner page 2 overlaps footer at y={y:.1f}')
    doc.set_metadata({'title': 'Paths of Remembrance - science reflection planner', 'author': 'Class 10E Group 2', 'subject': 'Step 10 preparation; official prompts remain in Google Classroom'})
    target = OUT / 'reflection.pdf'
    temp = target.with_suffix('.new.pdf')
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(target)


def update_brochure(payload):
    target = OUT / 'brochure.pdf'
    doc = fitz.open(target)
    fonts = {
        'Booker': str(FONT_DIR / 'georgia.ttf'),
        'Body': str(FONT_DIR / 'arial.ttf'),
        'Strong': str(FONT_DIR / 'arialbd.ttf'),
        'sans': str(FONT_DIR / 'arial.ttf'),
        'bold': str(FONT_DIR / 'arialbd.ttf'),
        'italic': str(FONT_DIR / 'ariali.ttf'),
    }
    cover = doc[0]
    cover.add_redact_annot(fitz.Rect(560, 449, 730, 472), fill=(0.025, 0.035, 0.085), cross_out=False)
    cover.apply_redactions(images=0, graphics=0)
    for name, file in fonts.items():
        cover.insert_font(fontname=name, fontfile=file)
    cover.insert_text((566, 466.1), 'Celebration  /  November 1 & 2', fontname='Strong', fontsize=8.7, color=(0.96, 0.64, 0.19))

    page = doc[1]
    page.add_redact_annot(fitz.Rect(317, 140, 537, 540), fill=(0.99, 0.98, 0.95), cross_out=False)
    page.apply_redactions(images=0, graphics=0)
    for name, file in fonts.items():
        page.insert_font(fontname=name, fontfile=file)
    # Keep the tri-fold's original vertical timeline treatment while correcting its first entry.
    page.draw_line((330, 150), (330, 517), color=(0.88, 0.57, 0.18), width=1.15)
    source_label = {
        'shg': 'SHG + KQED', 'sacramento': 'ABC10', 'mexicarte': 'Mexic-Arte',
        'latimes': 'Los Angeles Times', 'unesco': 'UNESCO', 'usps': 'USPS',
    }
    timeline = payload['timeline']
    brochure_copy = {
        '1972': 'Early public arts events in Los Angeles and San Francisco. Sources do not establish a first US observance.',
        '1975': 'ABC10 reports an early community procession in Sacramento.',
        '1984': "Mexic-Arte begins Austin's Viva la Vida festival.",
        'About 2000': "Hollywood Forever starts its annual public celebration.",
        '2008': "UNESCO lists Mexico's Indigenous festivity (proclaimed in 2003).",
        '2017': 'Coco brings its story of remembrance to wider audiences.',
        '2020': 'Organisers move altars online and to drive-through events.',
        '2021': 'USPS issues four Luis Fitch Day of the Dead stamp designs.',
    }
    y = 151.5
    for event in timeline:
        page.draw_circle((330, y - 2), 3.2, color=(0.88, 0.57, 0.18), fill=(0.93, 0.62, 0.2), width=.7)
        head = f"{event['year']}  /  {event['place']}"
        page.insert_text((342, y), clean(head), fontname='Strong', fontsize=7.6, color=(0.12, 0.14, 0.31))
        y += 10.4
        paragraph = brochure_copy[event['year']]
        y = add_text(page, paragraph, 342, y, 185, size=6.9, color=(0.14, 0.17, 0.31), leading=8.2)
        source = source_label.get(event['source'], event['source'])
        page.insert_text((342, y + .3), 'Source: ' + source, fontname='italic', fontsize=6.2, color=TEAL)
        y += 11
    if y > 542:
        raise RuntimeError(f'Brochure timeline exceeds the panel at y={y:.1f}')
    doc.set_metadata({'title': 'Día de Muertos - Paths of Remembrance travel brochure', 'author': 'Class 10E Group 2', 'subject': 'Updated cultural brochure and source-qualified US timeline'})
    temp = target.with_suffix('.new.pdf')
    doc.save(temp, garbage=4, deflate=True)
    doc.close()
    temp.replace(target)


payload = json.load(sys.stdin.buffer)
OUT.mkdir(parents=True, exist_ok=True)
make_team_guide(payload)
make_sources(payload)
make_teacher_guide(payload)
make_reflection_guide(payload)
update_brochure(payload)
print('Rebuilt brochure.pdf, team-guide.pdf, teacher-guide.pdf, reflection.pdf and sources.pdf from current school and academic data.')
