"""Rebuild original classroom animations and screenshot-aligned project documents.

No third-party video footage or student likenesses. Captioned films intentionally
have no generated audio; students can record their own dialogue in the game.
"""
from pathlib import Path
import json, math, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, A3, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from html import escape

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/project'
ART=ROOT/'artifacts/requirements-media'
ART.mkdir(parents=True,exist_ok=True)
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
pdfmetrics.registerFont(TTFont('ProjectSans',FONT))
pdfmetrics.registerFont(TTFont('ProjectBold',BOLD))
DATA=json.loads((ROOT/'src/language-interviews.json').read_text())
MANIFEST=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import{requirementSteps,historyMilestones}from'./src/project-requirements.mjs';process.stdout.write(JSON.stringify({requirementSteps,historyMilestones}));"],cwd=ROOT))
STYLES=getSampleStyleSheet()
for name in ['Normal','Title','Heading1','Heading2']:
 STYLES[name].fontName='ProjectSans'
STYLES['Normal'].fontSize=10;STYLES['Normal'].leading=15
STYLES['Title'].fontSize=24;STYLES['Title'].leading=30
STYLES['Heading2'].fontSize=14;STYLES['Heading2'].leading=20

def pdf(name,title,sections):
 story=[Paragraph(escape(title),STYLES['Title']),Spacer(1,15)]
 for heading,paragraphs in sections:
  story.extend([Paragraph(escape(heading),STYLES['Heading2']),Spacer(1,6)])
  for paragraph in paragraphs:
   story.extend([Paragraph(escape(paragraph),STYLES['Normal']),Spacer(1,9)])
 SimpleDocTemplate(str(OUT/name),title=title,author='Class 10E project',leftMargin=42,rightMargin=42,topMargin=42,bottomMargin=42).build(story)

def wrap_pixels(text,font,width):
 lines=[];line=''
 for word in text.split():
  candidate=(line+' '+word).strip()
  if font.getlength(candidate)>width and line:lines.append(line);line=word
  else:line=candidate
 if line:lines.append(line)
 return lines

def cues_for(data):
 cues=[];time=0
 font=ImageFont.truetype(FONT,30)
 for turn in data['turns']:
  lines=wrap_pixels(turn['text'],font,860)
  for i in range(0,len(lines),2):
   lines_now=lines[i:i+2];text=' '.join(lines_now);duration=max(2.8,len(text)/14)+.25
   cues.append({'start':time,'end':time+duration,'role':turn['role'],'text':text,'lines':lines_now})
   time+=duration
 return cues,time

def background():
 image=Image.new('RGB',(960,540));d=ImageDraw.Draw(image)
 for y in range(540):
  t=y/540;d.line((0,y,960,y),fill=(int(25+t*30),int(26+t*19),int(54+t*8)))
 d.polygon([(0,310),(960,310),(960,540),(0,540)],fill='#665147')
 for x,z,color in [(0,230,'#87434c'),(160,255,'#3b706a'),(750,245,'#a8683f'),(880,210,'#595b83')]:
  d.rectangle((x,z-140,x+140,330),fill=color)
  d.polygon([(x-8,z-140),(x+70,z-180),(x+148,z-140)],fill='#583a42')
  for xx in [x+20,x+85]:
   d.rounded_rectangle((xx,z-100,xx+30,z-48),radius=10,fill='#efbf74')
   d.line((xx+15,z-95,xx+15,z-50),fill='#4d3b43',width=4)
 # A fictional ofrenda, behind the interview; no documentary claim.
 for yy,ww in [(295,180),(270,140),(245,95)]:d.rectangle((480-ww/2,yy,480+ww/2,yy+25),fill='#9f4973')
 d.rectangle((458,195,502,242),fill='#dbb77c');d.rectangle((464,201,496,236),fill='#342e45')
 d.ellipse((476,207,488,219),fill='#c79b78');d.rounded_rectangle((471,219,493,235),5,fill='#50756e')
 for xx in [411,435,525,549]:
  d.rectangle((xx,250,xx+6,269),fill='#f3dfac');d.ellipse((xx-1,242,xx+7,252),fill='#ffc766')
 for i in range(50):
  x=325+i*6;angle=i*2.4;y=287+math.sin(angle)*5
  d.ellipse((x-5,y-5,x+5,y+5),fill='#efa23e')
 for i in range(18):
  x=32+i*53;y=112+math.sin(i*.42)*19
  d.line((x-30,y-9,x+25,y-9),fill='#bb9668',width=2)
  d.rectangle((x-13,y-8,x+16,y+12),fill=['#d57a9c','#e8aa57','#74b7a5'][i%3])
 return image

BASE=background()
def person(d,x,t,role,active):
 bob=math.sin(t*1.7+x)*1.2;y=222+bob;face='#b77c58' if role=='reporter' else '#d4a07b'
 coat='#397f79' if role=='reporter' else '#d49a48';hair='#302a30'
 # Human proportions, two articulated arms and two legs.
 for side in [-1,1]:
  d.line((x+side*17,314,x+side*21,390),fill='#323d50',width=20)
  d.rounded_rectangle((x+side*21-15,380,x+side*21+19,396),6,fill='#282630')
 d.rounded_rectangle((x-43,y+45,x+43,326),20,fill=coat)
 if role=='tourist':d.rounded_rectangle((x+32,y+53,x+58,315),9,fill='#7a4b3f');d.line((x+25,y+52,x+18,310),fill='#765445',width=7)
 d.line((x-35,y+67,x-49,y+112),fill=coat,width=19)
 d.line((x-49,y+112,x-42,y+139),fill=face,width=14)
 gesture=math.sin(t*2.1)*8 if active else 0
 elbow=(x+49,y+104);hand=(x+82,y+82+gesture) if role=='reporter' else (x-1,y+82+gesture)
 d.line((x+35,y+67,*elbow),fill=coat,width=19);d.line((*elbow,*hand),fill=face,width=14)
 if role=='reporter':d.line((*hand,hand[0]+15,hand[1]-26),fill='#34313e',width=8);d.ellipse((hand[0]+5,hand[1]-44,hand[0]+26,hand[1]-23),fill='#282a35')
 d.rectangle((x-13,y+27,x+13,y+61),fill=face)
 d.ellipse((x-35,y-45,x+35,y+42),fill=face)
 d.pieslice((x-38,y-50,x+37,y+25),180,355,fill=hair)
 if role=='reporter':d.ellipse((x-43,y-20,x-19,y+38),fill=hair)
 for side in [-1,1]:
  eye_x=x+side*13+(4 if role=='reporter' else -4)
  if int(t*6)%49==0:d.line((eye_x-5,y-4,eye_x+5,y-4),fill='#322b33',width=3)
  else:d.ellipse((eye_x-4,y-8,eye_x+4,y+1),fill='#322b33')
  d.line((eye_x-6,y-15,eye_x+5,y-16),fill=hair,width=3)
 mouth=3+int(abs(math.sin(t*9))*5) if active else 2
 d.ellipse((x-8,y+16-mouth/2,x+8,y+16+mouth/2),fill='#79433e')
 d.polygon([(x+1,y-2),(x+8,y+10),(x,y+10)],fill='#a26d50')

def film_frame(data,cue,t):
 im=BASE.copy();d=ImageDraw.Draw(im)
 person(d,275,t,'reporter',cue['role']=='reporter');person(d,670,t,'tourist',cue['role']=='tourist')
 title=ImageFont.truetype(BOLD,30);label=ImageFont.truetype(BOLD,20);subtitle=ImageFont.truetype(FONT,30)
 d.text((48,32),data['title'],font=title,fill='#ffedc9')
 for x,role in [(275,'reporter'),(670,'tourist')]:
  text=data[role];w=label.getlength(text);d.rounded_rectangle((x-w/2-14,132,x+w/2+14,164),10,fill='#28534e' if cue['role']==role else '#2e2a3f');d.text((x-w/2,136),text,font=label,fill='#fff0d4')
 d.rounded_rectangle((28,403,932,518),12,fill='#1c2030')
 for index,line in enumerate(cue['lines']):d.text((480-subtitle.getlength(line)/2,420+index*39),line,font=subtitle,fill='#fff3d9')
 return im

def timecode(t,separator='.'):
 millis=round(t*1000);return f'{millis//3600000:02}:{millis//60000%60:02}:{millis//1000%60:02}{separator}{millis%1000:03}'

def build_films():
 ledger={}
 for language,data in DATA.items():
  cues,duration=cues_for(data);fps=24;frames=math.ceil(duration*fps)
  output=OUT/'interviews'/f'{language}.mp4';output.parent.mkdir(exist_ok=True)
  process=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size','960x540','-framerate',str(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',str(output)],stdin=subprocess.PIPE)
  index=0
  for frame in range(frames):
   t=frame/fps
   while index<len(cues)-1 and t>=cues[index]['end']:index+=1
   image=film_frame(data,cues[index],t)
   if frame==0:image.save(OUT/'interviews'/f'{language}.jpg',quality=90)
   process.stdin.write(image.tobytes())
  process.stdin.close();code=process.wait()
  if code:raise RuntimeError(f'ffmpeg failed: {language}')
  vtt='WEBVTT\n\n'+'\n\n'.join(f"{timecode(c['start'])} --> {timecode(c['end'])}\n{data[c['role']]}: {c['text']}" for c in cues)+'\n'
  (OUT/'interviews'/f'{language}.vtt').write_text(vtt)
  ledger[language]={'duration':frames/fps,'fps':fps,'dimensions':[960,540],'audio':'none; captioned animation','timing':'authored reading intervals; not speech alignment','cues':cues,'listening_review':'not_applicable_no_audio','provenance':'Original AI-assisted Python-drawn characters and animation. No real student likeness or external footage.'}
  sections=[('The task',['A fictional journalist interviews a tourist visiting Mexico for Día de Muertos. Original AI-assisted classroom script and captioned animation. Record the roles yourselves and check Task Sheet 3.'])]
  sections.extend((data[turn['role']],[turn['text'],'English: '+turn['translation']]) for turn in data['turns'])
  pdf('french-interview.pdf' if language=='fr' else 'german-interview.pdf',data['title'],sections)
  print(language,'captioned film',frames/fps,'seconds',flush=True)
 (ART/'film-ledger.json').write_text(json.dumps(ledger,ensure_ascii=False,indent=2))

def text(c,text,x,y,width,size=10,leading=14,color='#382c35',bold=False):
 c.setFillColor(color);c.setFont('ProjectBold' if bold else 'ProjectSans',size)
 words=text.split();line=''
 for word in words:
  candidate=(line+' '+word).strip()
  if pdfmetrics.stringWidth(candidate,'ProjectBold' if bold else 'ProjectSans',size)>width and line:c.drawString(x,y,line);y-=leading;line=word
  else:line=candidate
 if line:c.drawString(x,y,line);y-=leading
 return y

def brochure():
 width,height=landscape(A4);panel=width/3;c=canvas.Canvas(str(OUT/'brochure.pdf'),pagesize=(width,height));c.setTitle('A cultural journey: illustrated travel brochure')
 illustrations=ROOT/'tools/requirement-assets'
 for side in range(2):
  c.setFillColor('#f5ead4');c.rect(0,0,width,height,fill=1,stroke=0)
  for i in [1,2]:c.setStrokeColor('#bca98c');c.line(panel*i,20,panel*i,height-20)
  if side==0:
   text(c,'Visit with care',24,height-48,panel-48,20,25,bold=True)
   y=text(c,'Ask before photographing people, private altars or graves. Leave offerings where they belong. Follow local guidance and check public programmes with organisers.',24,height-102,panel-48,11,17)
   text(c,'Family remembrance is personal. An ofrenda can include a portrait, water, candles, marigolds and a loved one’s favourite food. Customs vary across communities.',24,y-22,panel-48,11,17)
   text(c,'Class 10E · Original school-project brochure. Public-history sources and checked dates are on the reverse. This is not a travel booking.',24,110,panel-48,9,13)
   x=panel+24;text(c,'A story to carry',x,height-48,panel-48,20,25,bold=True)
   text(c,'In Paths of Remembrance, Elena carries a photograph through an imagined Mexican town. A moment of worry becomes a lesson in slowing down, listening and sharing a family story.',x,height-102,panel-48,11,17)
   text(c,'Try the game: explore homes, follow the marigold light, meet neighbours and discover questions at your own pace. The six-function course connects three lines and three parabolas.',x,height-240,panel-48,11,17)
   x=2*panel+24;text(c,'REMEMBER WITH MEXICO',x,height-50,panel-48,22,28,bold=True)
   text(c,'Día de Muertos',x,height-130,panel-48,18,23,color='#8e4557',bold=True)
   for name,xx,yy,ww,hh in [('avatar-original.png',x+65,230,100,150),('flower-original.png',x,220,75,75),('candle-original.png',x+165,220,60,95)]:
    c.drawImage(str(illustrations/name),xx,yy,width=ww,height=hh,preserveAspectRatio=True,mask='auto',anchor='c')
   text(c,'Portraits, marigolds and candlelight: discover the meanings behind the colour. November 1 and 2 are important dates, with local variations.',x,185,panel-48,11,17)
   text(c,'Original illustrations, not documentary photographs.',x,58,panel-48,8,11)
  else:
   for column,items in [(0,MANIFEST['historyMilestones'][:3]),(1,MANIFEST['historyMilestones'][3:])]:
    x=column*panel+24;y=height-45;y=text(c,'A US public-history timeline' if column==0 else 'Participation through 2021',x,y,panel-48,18,23,bold=True)-18
    for item in items:
     y=text(c,item['year']+' · '+item['title'],x,y,panel-48,12,17,color='#8e4557',bold=True)
     y=text(c,item['text'],x,y-6,panel-48,10,15)-18
    if column==1:text(c,'These are selected documented public-art milestones. Families and borderlands communities practised remembrance before modern festivals; 1973 is not asserted as the first-ever US observance.',x,y,panel-48,9,14)
   x=2*panel+24;text(c,'How cultures blend',x,height-45,panel-48,20,25,bold=True)
   for yy,title,body in [(height-150,'CAUSES','Family ties across borders; Indigenous and Catholic histories; community art spaces.'),(height-285,'PRACTICES','Family ofrendas continue alongside bilingual workshops, public art and locally adapted observances.'),(height-420,'EFFECTS','Intergenerational memory, wider public participation and cultural learning with local differences.')]:
    c.setFillColor('#e5d4b4');c.roundRect(x,yy-65,panel-48,100,10,fill=1,stroke=0);text(c,title,x+12,yy+12,panel-72,11,15,bold=True);text(c,body,x+12,yy-10,panel-72,10,14)
   for yy in [height-235,height-370]:text(c,'↓',x+(panel-48)/2-5,yy,panel-48,24,25)
   text(c,'Sources: Self Help Graphics history and 2021 programme; Mexic-Arte / Portal to Texas History; Mexic-Arte 2020 programme and November 2021 newsletter. Full URLs: history-sources.pdf.',24,39,width-48,7.5,10)
  c.showPage()
 c.save()

def poster():
 width,height=landscape(A3);c=canvas.Canvas(str(OUT/'science-poster.pdf'),pagesize=(width,height));c.setTitle('Bones, joints, muscles and preservation: illustrated school poster')
 c.setFillColor('#f8f0df');c.rect(0,0,width,height,fill=1,stroke=0)
 text(c,'BUILT TO MOVE',35,height-48,width-70,29,34,bold=True)
 text(c,'Sixteen labelled skeletal parts · joints and muscles · conceptual professional preservation',35,height-81,width-70,13,19)
 c.setStrokeColor('#765d49');c.setLineWidth(8)
 # Simplified skeleton with anatomically located labels, not a clinical chart.
 x=250;c.circle(x,610,35,fill=0,stroke=1);c.line(x,575,x,430);c.line(x-60,550,x+60,550)
 for yy in [532,516,500,484]:c.ellipse(x-48,yy-8,x+48,yy+12,fill=0,stroke=1)
 c.ellipse(x-43,410,x+43,450,fill=0,stroke=1)
 c.setLineWidth(3)
 # Separate paired bones and recognisable shoulder blades / sternum.
 for side in [-1,1]:
  c.line(x+side*76,473,x+side*84,412)
  c.line(x+side*46,318,x+side*52,237)
  path=c.beginPath();path.moveTo(x+side*22,540);path.lineTo(x+side*46,532);path.lineTo(x+side*32,511);path.close();c.drawPath(path,fill=0,stroke=1)
 for yy in range(440,565,12):c.roundRect(x-6,yy,12,8,2,fill=0,stroke=1)
 c.setLineWidth(7);c.line(x,535,x,493)
 c.setLineWidth(8)
 for side in [-1,1]:
  c.line(x+side*60,550,x+side*84,476);c.line(x+side*84,476,x+side*90,410);c.line(x+side*90,410,x+side*95,388)
  for finger in range(4):c.line(x+side*95+finger*5,388,x+side*95+finger*5,369-finger*2)
  c.line(x+side*28,415,x+side*37,330);c.circle(x+side*37,327,8,fill=0,stroke=1)
  c.line(x+side*37,319,x+side*43,234);c.line(x+side*43,234,x+side*70,225)
 labels=[('Skull',(250,620)),('Clavicle',(225,550)),('Scapula',(210,538)),('Sternum',(250,520)),('Ribs',(288,500)),('Vertebral column',(250,465)),('Pelvis',(250,425)),('Humerus',(320,510)),('Radius',(167,445)),('Ulna',(330,430)),('Carpals',(340,405)),('Phalanges',(350,380)),('Femur',(220,365)),('Patella',(287,327)),('Tibia',(211,280)),('Fibula',(300,280))]
 for index,(name,point) in enumerate(labels):
  left=index%2==0;y=650-(index//2)*52;lx=35 if left else 385
  c.setStrokeColor('#b19b78');c.setLineWidth(.7);c.line(point[0],point[1],lx+110 if left else lx-8,y+3);text(c,name,lx,y,150,10,14,bold=True)
 rx=550
 text(c,'THREE JOINT TYPES',rx,650,590,18,23,bold=True)
 for index,(title,body) in enumerate([('Hinge · elbow','Flexion and extension: the elbow bends and straightens.'),('Ball-and-socket · shoulder','A rounded head moves in a socket in several planes.'),('Pivot · forearm','The radius rotates relative to the ulna at the proximal radioulnar joint.')]):
  yy=595-index*96;c.setStrokeColor('#53837a');c.setLineWidth(8);c.line(rx+10,yy,rx+54,yy);c.circle(rx+57,yy,9,fill=0,stroke=1)
  if index==0:c.line(rx+64,yy,rx+90,yy+30)
  elif index==1:c.arc(rx+45,yy-17,rx+80,yy+17,60,240);c.line(rx+67,yy,rx+96,yy-20)
  else:c.line(rx+68,yy-22,rx+68,yy+22);c.arc(rx+53,yy-24,rx+84,yy+24,40,250)
  text(c,title,rx+112,yy+14,430,12,17,bold=True);text(c,body,rx+112,yy-7,430,10,15)
 text(c,'MUSCLES PULL',rx,292,550,15,20,bold=True)
 text(c,'Biceps and triceps work antagonistically at the elbow. Tendons transmit muscle force to bones; ligaments connect bone to bone. Bones act as levers.',rx,267,550,11,16)
 text(c,'PRESERVATION: A PROFESSIONAL OVERVIEW',35,184,width-70,17,22,bold=True)
 stages=[('Assess','Identity, consent and professional assessment.','clipboard'),('Prepare','Protective equipment and controlled preparation.','glove'),('Preserve','Regulated preservatives act on tissues.','molecule'),('Present','Restorative care and respectful final preparation.','cloth')]
 cell=(width-70)/4
 for i,(title,body,icon) in enumerate(stages):
  xx=35+i*cell;c.setStrokeColor('#90744e');c.setLineWidth(2);c.setFillColor('#e9d8b7');c.roundRect(xx+4,70,cell-15,92,10,fill=1,stroke=0)
  ix=xx+27;iy=129
  if icon=='clipboard':c.rect(ix-9,iy-18,28,35,fill=0,stroke=1);c.rect(ix-2,iy+13,14,6,fill=0,stroke=1);c.line(ix-2,iy+5,ix+12,iy+5);c.line(ix-2,iy-3,ix+12,iy-3)
  elif icon=='glove':
   for finger in range(4):c.roundRect(ix-10+finger*7,iy-4,6,25+(finger%2)*6,3,fill=0,stroke=1)
   c.roundRect(ix-10,iy-18,28,21,6,fill=0,stroke=1)
  elif icon=='molecule':
   for px,py in [(ix-14,iy+12),(ix+20,iy+9),(ix+10,iy-18)]:c.line(ix,iy,px,py);c.circle(px,py,5,fill=0,stroke=1)
   c.circle(ix,iy,8,fill=0,stroke=1)
  else:c.rect(ix-14,iy-15,35,28,fill=0,stroke=1);c.line(ix-14,iy+13,ix+21,iy-15);c.line(ix-14,iy-15,ix+21,iy+13)
  text(c,str(i+1)+' · '+title,xx+66,140,cell-83,11,15,bold=True);text(c,body,xx+66,121,cell-83,9,12)
 text(c,'Materials: preservatives such as formaldehyde can cross-link proteins; humectants limit drying; dyes may support appearance; PPE protects professionals. This is a conceptual school model, not a practical procedure or a defining Día de Muertos ritual. No chemicals are handled.',35,52,width-70,8,11)
 text(c,'Sources: OpenStax Anatomy & Physiology 2e; NIOSH formaldehyde profile. Skeleton and stage pictures are original simplified diagrams, not to scale.',35,19,width-70,7,10)
 c.save()

def guides():
 sections=[('How to use this guide',['The seven steps below follow the two supplied screenshots. Open Project tasks & files in the game to visit each activity, watch the language films, record the actual six-function course, open prepared files and keep your evidence links. The world-only and question entrances remain separate.'])]
 for step in MANIFEST['requirementSteps']:
  sections.append(('Step '+step['step']+' · '+step['title'],step['checks']+['Your next action: '+step['remaining']]))
 sections.append(('What is not certified',['The screenshots do not include the full rubric or official Task Sheets 2 and 3. Student participation, physical printing, native-mobile-app acceptance, authorised sponsors and actual school submission must be checked separately. Captioned French/German animations are included; generated voice tracks are not complete.']))
 pdf('requirements.pdf','The seven project steps: game and evidence',sections)
 pdf('teacher-guide.pdf','Teacher preview: screenshot-aligned project activities',sections[:1]+[('Where to find the work',['Story: open home. Maths: procession. History: lantern market. Chemistry: flower workshop. Persuasion: family kitchen. GIMP design: decorating home. Bones and joints: cemetery pavilion. French/German interviews: film courtyard. The optional map and Project tasks & files link to these places.'])]+sections[1:])
 update_research();group_script();update_presentation()
 pdf('history-sources.pdf','US public-celebration history: checked source notes',[(i['year']+' · '+i['title'],[i['text'],i['source']]) for i in MANIFEST['historyMilestones']]+[('Historical scope',['1973 is used as an early documented modern public-art celebration. Older family and borderlands observances existed. These sources do not establish one first-ever US observance. No unverified attendance totals are asserted. Sources checked 8 November 2026.'])])

def update_research():
 import fitz
 original=ROOT/'tools/requirement-assets/research-original.pdf'
 doc=fitz.open(original)
 page=doc[2]
 page.add_redact_annot(fitz.Rect(47,240,548,325),fill=(1,1,1));page.apply_redactions()
 page.insert_font(fontname='ProjectUpdate',fontfile=FONT)
 page.insert_textbox(fitz.Rect(49,242,545,263),'5 · Foreign languages — interviews and practice',fontname='ProjectUpdate',fontsize=14,color=(.25,.18,.23))
 result=page.insert_textbox(fitz.Rect(49,267,545,326),'French and German journalist/tourist scripts, English translations, captioned animated films and comprehension practice are now in the film courtyard. Record the dialogue yourselves using the in-game studio. Generated narration is not included. Check Task Sheet 3 and the full language rubric; real student speech and submission remain your group’s work.',fontname='ProjectUpdate',fontsize=9.5,lineheight=1.4,color=(.18,.16,.19))
 if result<0:raise RuntimeError('Updated research paragraph does not fit')
 doc.save(OUT/'research.pdf',garbage=4,deflate=True);doc.close()

def update_presentation():
 import fitz,zipfile
 old='Foreign-language tasks deferred by request.'
 new='French/German films ready; record your voices.'
 original=ROOT/'tools/requirement-assets'
 with zipfile.ZipFile(original/'presentation-original.pptx') as source,zipfile.ZipFile(OUT/'presentation.pptx','w',zipfile.ZIP_DEFLATED) as target:
  for item in source.infolist():
   content=source.read(item.filename)
   if item.filename.endswith('.xml'):content=content.replace(old.encode(),new.encode())
   target.writestr(item,content)
 doc=fitz.open(original/'presentation-original.pdf');page=doc[10]
 page.add_redact_annot(fitz.Rect(43,229,916,255),fill=(17/255,26/255,48/255));page.apply_redactions();page.insert_font(fontname='ProjectUpdate',fontfile=FONT)
 page.insert_text((45,247),new,fontname='ProjectUpdate',fontsize=21,color=(1,246/255,223/255))
 doc.save(OUT/'presentation.pdf',garbage=4,deflate=True);doc.close()

def group_script():
 scenes=[
 ('Ahmed Ramy Hammad · Introduce and invite','Can six equations help us carry a family story home? This is our class 10E project, Paths of Remembrance. It is a fictional town inspired by Día de Muertos. Explore at your own pace, meet neighbours and learn through the objects you discover. We walk, we learn, we remember.','Rhetorical question; inclusive language and repetition. Show your team and the actual entrance.'),
 ('Kareem Hazem · Show the mathematics','The playable course has six connected sections: three straight lines and three parabolas. Each function has an equation and a domain. Adjacent sections meet at matching heights. Watch the courier follow the formulas from zero, zero to twenty-four, two. The calculations and graph can be checked.','Evidence. Record the real six-function course, including equations and goal.'),
 ('Kareem Mokhles · Show the game','The world has two entrances: explore freely, or explore with questions. Questions are found during the journey and can be answered in any order. The map helps visitors find the home, parade, market and cemetery. The full tour and optional highlights tour offer different ways to visit.','Show current gameplay, not the earlier companion-game footage.'),
 ('Malek Wissam · Share the story','Elena carries a photograph of her grandfather. When the wrapping catches the wind, she fears losing it. She stops and finds the photograph in her basket lining. Her grandmother shares the story behind the picture. Keep a loved one’s memory close: this journey is about care and listening.','Emotive language. Show the story room and identify the family as fictional.'),
 ('Maya Tamer · Explain the design','The brochure introduces respectful visiting and selected public-history milestones through twenty twenty-one. A cause-and-effect diagram explains cultural blending. The CD package has editable GIMP front and back covers, a main character, three original pictures, complementary colours, a summary, a logo, a classroom barcode and credits.','Show the real prepared brochure and GIMP files. Confirm sponsor wording and print template.'),
 ('Sara Qadri · Address a concern','A fair concern is that a cultural game could reduce a living tradition to decoration. That concern matters. Our response is to explain meanings, acknowledge community differences and identify the invented town and route as fiction. Listen to local people and ask before photographing people, private altars or graves.','Counterclaim and reasoned refutation. This is an example response, not a claim of universal customs.'),
 ('Omar Hany · Explain the science and close','The science poster labels more than ten skeletal parts. The exhibits demonstrate hinge, ball-and-socket and pivot joints, and explain how muscles move bones. Preservation is described conceptually as professional work, not a holiday ritual or a classroom procedure. Explore, ask questions and discover what you can learn.','Close with an invitation. Show the poster, skeleton and three joint models.')
 ]
 practice=[
 ('Ahmed · French',['Voici notre jeu sur le Jour des morts.','Nous explorons une ville imaginaire.','Nous respectons les traditions des familles.']),
 ('Kareem Hazem · German',['Unser Parcours hat sechs Funktionen.','Drei Abschnitte sind Geraden.','Drei Abschnitte sind Parabeln.']),
 ('Kareem Mokhles · French',['Les coutumes varient selon les familles.','Les portraits rappellent des proches.','Il faut demander la permission avant de photographier.']),
 ('Malek · German',['Das Skelett hat viele verschiedene Knochen.','Das Ellenbogengelenk ist ein Scharniergelenk.','Muskeln bewegen die Knochen über Sehnen.']),
 ('Maya · French',['Notre couverture montre le personnage principal.','Les couleurs orange et bleu forment un contraste.','Les images restent modifiables dans GIMP.']),
 ('Sara · German',['Im Interview sprechen eine Journalistin und ein Tourist.','Der Tourist reist zum ersten Mal nach Mexiko.','Er möchte respektvoll lernen.']),
 ('Omar · French',['Ce jeu invite à apprendre et à se souvenir.','Les questions apparaissent pendant la visite.','Nous vous invitons à découvrir notre projet.'])
 ]
 sections=[('Recording plan',['This is a script for your real group, not a finished student video. All seven members record their own introductions and speaking parts. Aim for the teacher’s required 3–5 minute total; rehearse at natural speed and edit the plan to that limit. English, French and German provide three languages here; check any additional school language requirement.', 'Four persuasive techniques are explicitly used below: rhetorical question, emotive language, checkable evidence, and inclusive language/repetition. A counterclaim and refutation are in Scene 6. Choose clips from the actual current game.'])]
 sections.extend((f'Scene {i+1} · {name}',[speech,'Visual and technique: '+direction]) for i,(name,speech,direction) in enumerate(scenes))
 sections.append(('Foreign-language inserts',['Each person has three practice sentences below. Record them in your own voice, and ask your language teacher to review pronunciation and the assigned language combination. The complete French and German journalist/tourist dialogues are separate PDFs and captioned animations in the game. Rehearse and choose the inserts needed to keep the finished group film within its time limit.']))
 sections.extend((name,lines) for name,lines in practice)
 sections.append(('Before sharing',['Review the complete video for truthful claims, accurate equations, readable captions, credited artwork and real student participation. Upload from the authorised group account and have the group leader submit the required link. No upload or submission is performed by this game.']))
 pdf('video-script.pdf','Group video: current game, persuasion and languages',sections)

if __name__=='__main__':
 import sys
 if '--documents-only' not in sys.argv:build_films()
 brochure();poster();guides()
