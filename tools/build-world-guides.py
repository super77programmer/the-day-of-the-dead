"""Build current game notes without claiming a completed school submission."""
from pathlib import Path
from html import escape
from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer
from reportlab.lib.styles import getSampleStyleSheet,ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
root=Path(__file__).resolve().parents[1]
pdfmetrics.registerFont(TTFont('ProjectSans','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
styles=getSampleStyleSheet()
for key in ('Normal','Title','Heading1','Heading2'):
 styles[key].fontName='ProjectSans'
styles['Normal'].fontSize=10;styles['Normal'].leading=15
styles['Title'].fontSize=23;styles['Title'].leading=30
styles['Heading2'].fontSize=14;styles['Heading2'].leading=20;styles['Heading2'].textColor=colors.HexColor('#753e4c')
def make(name,title,sections):
 story=[Paragraph(escape(title),styles['Title']),Paragraph('Class 10E · Working project draft · Review and personalise before submission',styles['Normal']),Spacer(1,18)]
 for heading,paragraphs in sections:
  story.append(Paragraph(escape(heading),styles['Heading2']))
  for paragraph in paragraphs:story.extend([Paragraph(escape(paragraph),styles['Normal']),Spacer(1,9)])
 SimpleDocTemplate(str(root/'public/project'/name),title=title,author='10E project',leftMargin=45,rightMargin=45,topMargin=44,bottomMargin=44).build(story)
make('requirements.pdf','The town learning collection: project status',[
 ('What is now inside the 3D game',[
  'Nine inspectable learning objects are placed at real town stations. The story room contains the complete fictional story and story-craft notes. The history market covers Mexican and Mexican-American context, selected US milestones through 2021, and cause and effect.',
  'The raised course at the procession contains three lines and three parabolas. Elena is a Three.js character whose position follows the same six equations used in the graph and calculations. Walk all six pieces before answering the maths discovery. This course is a playable part of the town; it does not redefine every town street.',
  'The flower workshop covers marigolds, bone chemistry, professional preservation concepts and incense combustion. The anatomy pavilion has sixteen selectable skeletal parts and hinge, ball-and-socket and pivot models. The design studio displays the original GIMP cover proofs and explains image quality and colour modes.',
  'The speaking table explains four persuasive techniques and a counterclaim/refutation. The film courtyard and reflection garden prepare the team for their own recording, presentation and reflection. The primary adventure connects all nine stations in order through 103 playable tasks: story, film planning, mathematics, culture/history, chemistry, persuasion, design, anatomy and reflection. Incorrect answers can be retried. The real six-piece course and sixteen bone identifications are checked in the game. Progress and the student’s own journal save in this browser. The six-discovery notebook remains an optional alternate route.']),
 ('Evening world and music',[
  'Journey also opens the Cathedral of the Lanterns, the room of memories, the candle maker’s home and the musicians’ home. They are walkable original scenes with living relatives keeping vigil. Gentle mist and candle motes are fictional game atmosphere, not claims about Mexican religious practice.',
  'Six original scores are selectable in the listening room, including eerie bells and an orchestral overture. Music begins after an entry click, with previous/next, pause and volume controls. No YouTube launch panel covers the world.']),
 ('Prepared files are drafts, not proof of submission',[
  'The reading shelves provide the story, research, brochure, mathematics calculations and graph, GIMP files, science poster, video script, presentation and reflection prompts. Some files originated in the earlier companion-game package and need review for current game-specific references. No student filming, classroom participation, teacher approval or hand-in is claimed.',
  'The browser game works through an HTML website. A teacher must confirm acceptance if a particular native mobile application is mandatory. A recording from the earlier companion game is not evidence of playing the current 3D course.']),
 ('Work still requiring the students or teacher',[
  'French and German journalist/tourist scripts and captioned silent animations are available. Students must record their own voices and verify the brief’s exact language combination with the teacher. The final group video must show all seven students and include their own required spoken contributions.',
  'Add real, appropriately credited photographs for the three everyday quadratic examples. Confirm early US history with sources; no single first US observance has been established in this draft. Verify sponsor information before adding any endorsement.',
  'Complete personal science reflections using the teacher’s exact questions, rehearse the presentation, print the required maths and brochure copies, check printer templates, and submit through the authorised school accounts.']),
 ('Limits of the supplied brief',[
  'The uploaded .opdownload PDF was incomplete. Main task text was recovered, but page 1 and later pages/resources were missing. Official task sheets and full Google Classroom rubrics were not supplied. The website cannot certify compliance with unseen requirements.',
  'Source URLs are pointers for checking; this environment previously blocked live requests to some cultural sources. Consult the source register. Cultural practices vary, the family and story are fictional, and the sky-lantern ending is an invented website gesture.'])])
source=root.parent/'death-zone-project/documents/03-Math-Task-Sheet-2.md'
if source.exists():
 text=source.read_text().split('## Mobile application and recording')[0]
 sections=[]
 for block in text.split('\n## ')[1:]:
  title,body=block.split('\n',1);sections.append((title,[p.replace('\n',' ') for p in body.strip().split('\n\n')]))
 sections.append(('Current 3D course and recording',[
  'Open the main Day of the Dead website. Choose Journey, then The six-function crossing, or reach it in Game 3 of the nine-game adventure. Inspect the physical exhibit and choose Walk, or hold W / Right Arrow. The character follows the raised Three.js course directly from the six formulas. Choose Check crossing after completing all six pieces, then finish the mathematics questions.',
  'The displayed model coordinates run from (0,0) to (24,2). The course uses an affine scale to place those coordinates in the 3D exhibit. The same equations and domains govern the courier’s height; this is constrained path-following rather than a ballistic jump simulation.',
  'A current automated desktop-browser recording is included as current-3d-course.mp4. It shows all six pieces and the equations. It is not student filming or physical-phone evidence. Record your own required demonstration if the teacher asks for that. The earlier companion-game recording is a separate draft. Physical-phone evidence and teacher approval of a browser application remain open if required. Print these calculations and the graph, and transfer them to official Task Sheet 2 when supplied.']))
 make('math.pdf','The playable six-function 3D course',sections)
make('teacher-guide.pdf','Teacher preview: a walk through the project',[
 ('Begin the adventure',[
  'Open the website and choose Begin project adventure. The nine games are placed at different stations in the 3D town. Progress saves in this browser. Journey opens the project progress and PDF requirements map; Read provides a complete reading alternative.',
  'The order is story craft, production planning, mathematics, culture/history, chemistry, persuasion, design, anatomy and reflection. There are 103 tasks. Incorrect choices explain the concept and can be retried. The mathematics game checks the real six-piece crossing; the anatomy game checks sixteen bone identifications.']),
 ('See the new evening interiors',[
  'Choose Journey, then After dark. Enter the cathedral, room of memories, candle maker’s home or musicians’ home. On a laptop use WASD and drag to look. On a phone or tablet use the walking arrows and drag to look. Done or Escape returns to the guided route.',
  'Families keep vigil, sit in pews and rest beside the cemetery. These are living visitors. The town, family portraits and mysterious mist are fictional artistic scenes. Family customs vary; these scenes do not represent every Mexican community.']),
 ('Listen and adjust the visit',[
  'The listening room offers six original tracks, including gentle eerie music and an orchestral piece. Choose a track, change volume, or use Previous/Next. Music begins after a visitor interaction because browsers restrict autoplay. Turn it off at any time. No floating YouTube launch panel is needed.',
  'Ambient motion can be turned off. Automatic graphics quality limits rendering cost on smaller devices. The complete reading view works when WebGL is unavailable.']),
 ('Review the evidence',[
  'Each learning object offers Aa for its reading shelf and source/download links. Mathematics includes the current 3D course browser demonstration, equations and graph. Design includes editable GIMP drafts. The PDF requirements map distinguishes prepared drafts, in-game tasks and work still requiring the students or teacher.',
  'The upload was an incomplete PDF. Missing pages, full rubrics and official task sheets remain unverified. Student filming, personal photos/reflections, student language recordings, classroom presentation, printing and submission are not certified by completing browser games.'])])
