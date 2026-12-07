"""Render the current six-subject research reference as a linked, classroom-ready PDF."""
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

import fitz

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'project'
PAGE=fitz.paper_rect('a4')
MARGIN=43
WIDTH=PAGE.width-2*MARGIN
INK=(.16,.14,.18)
PLUM=(.25,.17,.31)
GOLD=(.84,.49,.15)
TEAL=(.18,.43,.42)
MUTED=(.42,.39,.42)
PALE=(.97,.95,.91)
CREAM=(.99,.98,.95)
LINE=(.85,.81,.74)
FONT_DIR=Path('C:/Windows/Fonts')
FONTS={
 'sans':FONT_DIR/'arial.ttf',
 'bold':FONT_DIR/'arialbd.ttf',
 'italic':FONT_DIR/'ariali.ttf',
 'serif':FONT_DIR/'georgiab.ttf',
}
FONT={key:fitz.Font(fontfile=str(path)) for key,path in FONTS.items()}
BASE='https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/project/'
SOURCE_SHORT={
 'unesco':'UNESCO','inpi':'Mexico INPI','shg':'Self Help Graphics','galeria':'KQED','sacramento':'ABC10',
 'mexicarte':'Mexic-Arte','latimes':'LA Times','usps':'USPS','openstax':'OpenStax','boneCounts':'Cleveland Clinic',
 'niosh':'CDC/NIOSH','epaIncense':'US EPA','gimp':'GIMP Manual','censusMexican':'2024 Census ACS',
 'censusMexican5year':'2024 Census ACS 5-year','marigoldAg':'UF/IFAS','marigold':'Primary marigold study',
 'incense':'Incense emissions study','desmos':'Desmos Graphing Calculator',
}

def safe(text):
 return str(text).replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('—','-').replace('–','-').replace('·','/').replace('→','->').replace('≈','~').replace('α','alpha').replace('²','^2').replace('³','^3').replace('≤','<=').replace('≥','>=').replace('×','x').replace('₁','1').replace('₀','0').replace('₂','2').replace('₃','3').replace('₄','4').replace('₆','6').replace('₁₀','10').replace('ₙ','n').replace('₅','5').replace('₇','7').replace('₂₆','26')

def wrapped(text,font,size,width):
 lines=[]
 for paragraph in safe(text).splitlines() or ['']:
  if not paragraph:
   lines.append('');continue
  current=''
  for word in paragraph.split():
   trial=f'{current} {word}'.strip()
   if current and FONT[font].text_length(trial,fontsize=size)>width:
    lines.append(current);current=word
   else:current=trial
  lines.append(current)
 return lines

def text(page,content,x,y,width,size=8.5,font='sans',color=INK,leading=None):
 leading=leading or size*1.34
 for line in wrapped(content,font,size,width):
  if line:page.insert_text((x,y),line,fontname=font,fontsize=size,color=color)
  y+=leading
 return y

def start_page(doc,section,title,index,total=8):
 page=doc.new_page(width=PAGE.width,height=PAGE.height)
 for name,path in FONTS.items():page.insert_font(fontname=name,fontfile=str(path))
 page.draw_rect(page.rect,color=None,fill=(1,1,1))
 page.draw_rect(fitz.Rect(0,0,PAGE.width,7),color=None,fill=GOLD)
 page.insert_text((MARGIN,27),safe(section.upper()),fontname='bold',fontsize=7.4,color=MUTED)
 title_lines=wrapped(title,'serif',19,WIDTH)
 y=57
 for line in title_lines:
  page.insert_text((MARGIN,y),line,fontname='serif',fontsize=19,color=PLUM);y+=22
 rule_y=y+1
 page.draw_line((MARGIN,rule_y),(PAGE.width-MARGIN,rule_y),color=LINE,width=.6)
 page.draw_line((MARGIN,PAGE.height-34),(PAGE.width-MARGIN,PAGE.height-34),color=LINE,width=.6)
 page.insert_text((MARGIN,PAGE.height-20),'Paths of Remembrance  /  Class 10E Group 2',fontname='sans',fontsize=7.1,color=MUTED)
 page.insert_text((PAGE.width-MARGIN-35,PAGE.height-20),f'{index} / {total}',fontname='bold',fontsize=7.1,color=MUTED)
 return page,rule_y+19

def panel(page,label,body,y,*,size=8.1,width=WIDTH,fill=PALE,x=MARGIN,body_color=INK):
 lines=wrapped(body,'sans',size,width-24)
 height=14+size*1.3*len(lines)+12
 rect=fitz.Rect(x,y,x+width,y+height)
 page.draw_rect(rect,color=None,fill=fill)
 page.draw_rect(fitz.Rect(x,y,x+3,y+height),color=None,fill=GOLD)
 page.insert_text((x+12,y+14),safe(label.upper()),fontname='bold',fontsize=7.1,color=TEAL)
 text(page,body,x+12,y+29,width-24,size=size,color=body_color,leading=size*1.3)
 return y+height+8

def card(page,title,body,y,*,size=8.15):
 heading=wrapped(title,'bold',8.7,WIDTH-24)
 bodylines=wrapped(body,'sans',size,WIDTH-24)
 height=12+10.5*len(heading)+5+size*1.34*len(bodylines)+11
 page.draw_rect(fitz.Rect(MARGIN,y,PAGE.width-MARGIN,y+height),color=LINE,fill=CREAM,width=.5)
 yy=y+15
 for line in heading:
  page.insert_text((MARGIN+12,yy),line,fontname='bold',fontsize=8.7,color=PLUM);yy+=10.5
 yy+=3
 for line in bodylines:
  if line:page.insert_text((MARGIN+12,yy),line,fontname='sans',fontsize=size,color=INK)
  yy+=size*1.34
 return y+height+7

def citation(page,keys,sources,y):
 page.insert_text((MARGIN,y),'SOURCES  /',fontname='bold',fontsize=6.7,color=GOLD)
 first_x=MARGIN+49
 x=first_x
 limit=PAGE.width-MARGIN
 for key in keys:
  source=sources.get(key)
  if not source:continue
  label=SOURCE_SHORT.get(key,source['label'].split(',')[0])
  rendered=(' · ' if x>first_x else '')+safe(label)
  length=FONT['sans'].text_length(rendered,fontsize=6.7)
  if x+length>limit and x>first_x:
   y+=10
   x=first_x
   rendered=safe(label)
   length=FONT['sans'].text_length(rendered,fontsize=6.7)
  page.insert_text((x,y),rendered,fontname='sans',fontsize=6.7,color=TEAL)
  page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(x,y-8,x+length,y+2),'uri':source['url']})
  x+=length+2
 return y+12

def ensure(page,y,required=38):
 if y+required>PAGE.height-43:
  raise RuntimeError(f'Content would overlap the footer on page {len(page.parent)} at y={y:.1f}; reduce copy or font size.')

def build(payload):
 OUT.mkdir(parents=True,exist_ok=True)
 doc=fitz.open()

 # 1 / Mathematics: three equations, appropriate domains and working.
 p,y=start_page(doc,'Individual Task Sheet 1 / Mathematics','Three real-world quadratic models',1)
 y=text(p,'Group 2  /  '+', '.join(payload['roster']),MARGIN,y,WIDTH,size=7.4,font='bold',color=TEAL)+5
 y=panel(p,'How to use these examples',f"Research reference prepared {payload['date']}. Rewrite the explanations in your own words. The school's individual task asks for three real photographed situations with equations and explanations. The small site diagrams are illustrations, not the required photographs; add your own or appropriately credited images.",y,size=8.2,fill=PALE)
 for item in payload['math']:
  body=f"{item['situation']}\nEquation: {item['equation']}\nDomain: {item['domain']}\nWhy the model fits: {item['explanation']}"
  y=card(p,item['title'],body,y,size=7.85)
 ensure(p,y,55)
 citation(p,['desmos'],payload['sources'],y+2)

 # 2 / Social Studies and cultural context.
 p,y=start_page(doc,'Individual Task Sheet 1 / Social Studies','Roots, dates and documented history',2)
 y=panel(p,'What the celebration is',"Día de Muertos is a Mexican celebration of remembrance. Families and communities may honour people who have died with photographs, food, flowers, candles, music and stories. It is not simply Mexican Halloween. Customs vary by place, family and belief.",y,size=8.4)
 y=panel(p,'Cultural context',"Indigenous Mesoamerican peoples, including Nahua, Maya and Purépecha communities, have diverse histories of honouring the dead. Over time, Indigenous practices interacted with Spanish Catholic observances around All Saints' and All Souls' days. November 1 and 2 are central dates; local practices and calendars vary.",y,size=8.25,fill=CREAM)
 y=card(p,'US public-history timeline: describe the evidence carefully',"The cited sources document public Día de Muertos arts events in California in 1972, followed by community events in other US cities. They do not establish one first-ever US observance. The brochure timeline continues through 2021 and cites each milestone. Ask the teacher whether this earliest documented evidence meets the wording of the task.",y,size=8.1)
 y=card(p,'US states with the largest Mexican-origin populations',"The 2024 American Community Survey's B03001 detailed-origin table reports Mexican origin separately from the wider Hispanic or Latino category. California and Texas have the largest counts, followed by Arizona, Illinois and Colorado. This is a ranking by number of residents, not by share of each state's population. Use the linked Census table when quoting a year or figures.",y,size=8.1)
 ensure(p,y,65)
 citation(p,['unesco','inpi','shg','galeria','censusMexican5year'],payload['sources'],y+1)

 # 3 / English Language Arts.
 p,y=start_page(doc,'Individual Task Sheet 1 / English Language Arts','Persuasive techniques and fair response',3)
 for title,description in payload['persuasion']['techniques']:
  y=card(p,title,description,y,size=8.35)
 y=panel(p,'Counterclaim',payload['persuasion']['counterclaim'],y,size=8.35,fill=PALE)
 y=panel(p,'Reasoned refutation',payload['persuasion']['refutation'],y,size=8.35,fill=CREAM)
 ensure(p,y,50)
 y=panel(p,'Use persuasion responsibly',"The project invites visitors to learn about a living tradition. It explains cultural context, identifies the story as fictional, and treats community differences with respect. Avoid turning grief or cultural practice into a sales claim.",y,size=8.1)

 # 4 / Biology.
 p,y=start_page(doc,'Individual Task Sheet 1 / Biology','Bones, joints and movement',4)
 for title,description in payload['boneCounts']:
  y=card(p,title,description,y,size=8.05)
 y=panel(p,'Three joint types and the movement they allow',"\n".join(f"{j['name']} ({j['where']}): {j['move']}" for j in payload['joints']),y,size=8.05,fill=CREAM)
 y=panel(p,'How the arm bends and straightens',"Muscles pull; they do not push. To bend the elbow, the biceps contracts while the triceps relaxes. To straighten it, they switch roles. Tendons attach muscle to bone; ligaments connect bone to bone. Cartilage and synovial fluid reduce friction at movable joints.",y,size=8.0)
 y=panel(p,'Why bones are strong',"Bone combines mineral, mainly hydroxyapatite, with collagen and other living tissues. Mineral gives stiffness; collagen helps bone resist tension. Bone is durable but still changes and can break down. Dense regions may preserve longer under some conditions, but no bone is immune to decay.",y,size=7.95,fill=PALE)
 ensure(p,y,40)
 citation(p,['boneCounts','openstax'],payload['sources'],y+1)

 # 5 / Chemistry.
 p,y=start_page(doc,'Individual Task Sheet 1 / Chemistry','Flowers, preservation and combustion',5)
 y=card(p,'Marigold compounds and pest management',payload['marigoldChemistry']+" These effects depend on the species and growing conditions. The evidence does not mean every marigold repels every insect or pest.",y,size=8.0)
 y=card(p,'Professional preservation: materials and stages',"Purpose: slow decomposition temporarily by limiting microbial growth and changing some tissue proteins. Materials can include preservatives, antimicrobial agents and moisture-regulating agents. Professionals assess and plan, prepare a safe workspace, carry out specialist preservation, then review and arrange respectful care. Formaldehyde is hazardous; this is a classroom explanation, not a procedure. Embalming is not a defining Día de Muertos ritual.",y,size=8.0)
 y=panel(p,'Bone chemistry',"Bone mineral is modelled as hydroxyapatite, Ca10(PO4)6(OH)2; collagen provides a flexible protein framework. Real bone includes water, cells and other constituents, and its mineral composition is not perfectly represented by one ideal formula.",y,size=8.0,fill=CREAM)
 y=card(p,'A simplified incense-combustion equation',payload['incenseReaction'],y,size=7.9)
 y=panel(p,'Interpretation and safety',"The equation is an idealised cellulose model, not a complete formula for copal or wood incense. Real smouldering can release fine particles, carbon monoxide and other products. Fragrance does not mean smoke is harmless or disinfecting; ventilate rooms and do not perform indoor burning for this project.",y,size=7.9)
 ensure(p,y,45)
 citation(p,['marigoldAg','marigold','niosh','epaIncense','incense','openstax'],payload['sources'],y+1)

 # 6 / French.
 p,y=start_page(doc,'Individual Task Sheet 1 / French','Questions et réponses en français',6)
 y=panel(p,'Consigne',"Réponds en français avec tes propres mots. Les traductions anglaises ci-dessous aident à vérifier le sens; elles ne remplacent pas la réponse française.",y,size=8.3,fill=PALE)
 for question,answer,translation in payload['french']:
  y=card(p,question,f"Réponse : {answer}\nEnglish meaning: {translation}",y,size=8.1)
 ensure(p,y,65)
 citation(p,['unesco','inpi'],payload['sources'],y+1)

 # 7 / German.
 p,y=start_page(doc,'Individual Task Sheet 1 / German','Fragen und Antworten auf Deutsch',7)
 y=panel(p,'Hinweis',"Antworte auf Deutsch und formuliere die Antworten in deinen eigenen Worten. Die englischen Übersetzungen helfen dir, die Bedeutung zu prüfen.",y,size=8.3,fill=PALE)
 for question,answer,translation in payload['german']:
  y=card(p,question,f"Antwort: {answer}\nEnglish meaning: {translation}",y,size=7.95)
 y=panel(p,'German comic companion',f"{payload['germanComic']['title']} is the interactive illustrated journalist-and-tourist story by {payload['germanComic']['authors']}. It has {payload['germanComic']['panels']} panels. The German comic and the Step 4 animated interview are separate resources; use the full interview script and confirm the teacher's exact checklist.",y,size=7.7,fill=CREAM)
 ensure(p,y,52)
 citation(p,['unesco','inpi'],payload['sources'],y+1)

 # 8 / ICT + submission map.
 p,y=start_page(doc,'Individual Task Sheet 1 / ICT','Image editing, resolution and colour',8)
 for title,description in payload['ict']:
  y=card(p,title,description,y,size=8.0)
 y=panel(p,'Latest school brief and source files',f"Use the website's School project requirements checklist for every group step, the new school brief PDF ({payload['schoolBriefFile']}), and the clickable source register. The research, brochure and guide PDFs are prepared references; they are not evidence that individual photographs, printing, recordings or Classroom submissions are complete.",y,size=7.8,fill=PALE)
 y=panel(p,'Tasks that still need people or teacher confirmation',"The full French and German animated interviews still need every assigned-language line, checked audio and matching captions. The maths browser game still needs teacher approval as the required mobile app, or the designated app plus a phone-screen recording. The group video, individual recordings/reflections, role assignments, print proofs and Classroom hand-in must be verified by the students and teacher. See the school checklist for the complete status and date/software clarifications.",y,size=7.7,fill=CREAM)
 ensure(p,y,60)
 p.insert_text((MARGIN,y+1),'OPEN THE CLICKABLE SOURCE REGISTER',fontname='bold',fontsize=7.2,color=GOLD)
 label1='Full source register  ↗'
 label2='Latest school brief  ↗'
 x2=MARGIN+FONT['sans'].text_length(label1,fontsize=7.6)+16
 p.insert_text((MARGIN,y+14),label1,fontname='sans',fontsize=7.6,color=TEAL)
 p.insert_text((x2,y+14),label2,fontname='sans',fontsize=7.6,color=TEAL)
 p.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(MARGIN,y+4,MARGIN+FONT['sans'].text_length(label1,fontsize=7.6),y+16),'uri':BASE+'sources.pdf'})
 p.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(x2,y+4,x2+FONT['sans'].text_length(label2,fontsize=7.6),y+16),'uri':BASE+payload['schoolBriefFile']})
 citation(p,['gimp'],payload['sources'],y+30)

 doc.set_metadata({'title':'Paths of Remembrance - Task Sheet 1 research reference','author':'Class 10E Group 2','subject':'Current subject reference draft aligned with the latest school brief','keywords':'Group 2, Task Sheet 1, mathematics, social studies, English, science, French, German, ICT'})
 target=OUT/'research.pdf'
 temp=target.with_suffix('.new.pdf')
 doc.save(temp,garbage=4,deflate=True)
 doc.close()
 temp.replace(target)
 print(f'Rebuilt {target} from live subject data.')

payload=json.load(sys.stdin.buffer)
build(payload)
