"""Render the French and German interview, comic and student-prompt PDFs."""
import json
import sys
from pathlib import Path

import fitz

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'project'
PAGE=fitz.paper_rect('a4')
M=43
W=PAGE.width-2*M
NAVY=(.16,.13,.21)
PLUM=(.25,.17,.31)
GOLD=(.84,.49,.15)
TEAL=(.18,.43,.42)
MUTED=(.42,.39,.42)
PALE=(.97,.95,.91)
CREAM=(.99,.98,.95)
LINE=(.85,.81,.74)
FONTS={'sans':'C:/Windows/Fonts/arial.ttf','bold':'C:/Windows/Fonts/arialbd.ttf','serif':'C:/Windows/Fonts/georgiab.ttf','italic':'C:/Windows/Fonts/ariali.ttf'}
if not Path(FONTS['sans']).exists():
 FONTS={'sans':'/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf','bold':'/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf','serif':'/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf','italic':'/usr/share/fonts/truetype/liberation/LiberationSans-Italic.ttf'}
FONT={k:fitz.Font(fontfile=v) for k,v in FONTS.items()}
BASE='https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/project/'

def clean(v):
 return str(v).replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('—','-').replace('–','-').replace('·','/').replace('→','->').replace('≈','~')

def lines(value,font,size,width):
 result=[]
 for para in clean(value).splitlines() or ['']:
  if not para:result.append('');continue
  row=''
  for word in para.split():
   test=f'{row} {word}'.strip()
   if row and FONT[font].text_length(test,fontsize=size)>width:
    result.append(row);row=word
   else:row=test
  result.append(row)
 return result

def write(page,value,x,y,width,size=8.7,font='sans',color=NAVY,leading=None):
 leading=leading or size*1.33
 for row in lines(value,font,size,width):
  if row:page.insert_text((x,y),row,fontname=font,fontsize=size,color=color)
  y+=leading
 return y

def start(doc,section,title,num,total):
 page=doc.new_page(width=PAGE.width,height=PAGE.height)
 page.draw_rect(page.rect,color=None,fill=(1,1,1))
 page.draw_rect(fitz.Rect(0,0,PAGE.width,7),color=None,fill=GOLD)
 for name,path in FONTS.items():page.insert_font(fontname=name,fontfile=path)
 page.insert_text((M,27),clean(section.upper()),fontname='bold',fontsize=7.4,color=MUTED)
 yy=57
 for row in lines(title,'serif',19,W):
  page.insert_text((M,yy),row,fontname='serif',fontsize=19,color=PLUM);yy+=22
 page.draw_line((M,yy+1),(PAGE.width-M,yy+1),color=LINE,width=.6)
 page.draw_line((M,PAGE.height-34),(PAGE.width-M,PAGE.height-34),color=LINE,width=.6)
 page.insert_text((M,PAGE.height-20),'Paths of Remembrance  /  Class 10E Group 2',fontname='sans',fontsize=7.1,color=MUTED)
 page.insert_text((PAGE.width-M-32,PAGE.height-20),f'{num} / {total}',fontname='bold',fontsize=7.1,color=MUTED)
 return page,yy+18

def note(page,title,body,y,size=8.4,fill=PALE):
 h=12+11+size*1.34*len(lines(body,'sans',size,W-24))+12
 page.draw_rect(fitz.Rect(M,y,PAGE.width-M,y+h),color=LINE,fill=fill,width=.5)
 page.draw_rect(fitz.Rect(M,y,M+3,y+h),color=None,fill=GOLD)
 page.insert_text((M+12,y+15),clean(title.upper()),fontname='bold',fontsize=7.1,color=TEAL)
 write(page,body,M+12,y+30,W-24,size,leading=size*1.34)
 return y+h+7

def pair_card(page,label,original,translation,y,language,size=8.4):
 a=lines(original,'sans',size,W-28)
 b=lines(translation,'italic',size-0.35,W-28) if translation else []
 height=13+10+len(a)*size*1.3+(3+len(b)*(size-.35)*1.28 if b else 0)+10
 page.draw_rect(fitz.Rect(M,y,PAGE.width-M,y+height),color=LINE,fill=CREAM,width=.5)
 page.insert_text((M+12,y+15),clean(label),fontname='bold',fontsize=8.2,color=PLUM)
 yy=y+29
 for row in a:
  page.insert_text((M+12,yy),row,fontname='sans',fontsize=size,color=NAVY);yy+=size*1.3
 if b:
  yy+=3
  for row in b:
   page.insert_text((M+12,yy),row,fontname='italic',fontsize=size-.35,color=MUTED);yy+=(size-.35)*1.28
 return y+height+6

def qas(page,items,y,language,size=8.25):
 for question,answer,translation in items:
  y=pair_card(page,question,answer,f'English: {translation}',y,language,size)
 return y

def linkline(page,labels,sources,y):
 x=M
 page.insert_text((x,y),'SOURCES  /',fontname='bold',fontsize=6.8,color=GOLD);x+=49
 for key in labels:
  src=sources.get(key)
  if not src:continue
  label=clean(src['label'].split(',')[0])
  sep='  ·  ' if x>M+49 else ''
  piece=sep+label
  width=FONT['sans'].text_length(piece,fontsize=6.8)
  if x+width>PAGE.width-M:
   y+=10;x=M+49;piece=label;width=FONT['sans'].text_length(piece,fontsize=6.8)
  page.insert_text((x,y),piece,fontname='sans',fontsize=6.8,color=TEAL)
  page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(x,y-8,x+width,y+2),'uri':src['url']})
  x+=width+2
 return y+11

def finalize(doc,name,title,subject):
 doc.set_metadata({'title':title,'author':'Class 10E Group 2','subject':subject})
 target=OUT/name
 tmp=target.with_suffix('.new.pdf')
 doc.save(tmp,garbage=4,deflate=True);doc.close();tmp.replace(target)

def french(payload):
 d=fitz.open();items=payload['interviews']['fr']; p,y=start(d,'Step 4 / French animated interview','Reportage : le Jour des morts',1,3)
 p.insert_text((M,y),'Camille / Alex / 8 speaking turns / 10 sentences',fontname='bold',fontsize=8.7,color=TEAL);y+=18
 y=note(p,'Check the finished film',"Task Sheet 3 asks for a TV interview with introductions, the reason for the trip, impressions and a farewell. This script matches the spoken French and captions in the classroom film. Step 8 is a separate student recording.",y,size=8.0)
 for i,t in enumerate(items['turns'],1):
  role='La journaliste' if t['role']=='reporter' else 'Le touriste'
  y=pair_card(p,f'{i:02d}  /  {role}',t['text'],t['translation'],y,'fr',8.45)
 if y>PAGE.height-45:raise RuntimeError(f'French dialogue page overflow at y={y:.1f}')
 linkline(p,['unesco','inpi'],payload['sources'],y+1)

 p,y=start(d,'Step 4 / Visual plan','Storyboard and language points',2,3)
 y=write(p,'Follow each visual beat with the matching dialogue. Keep the voices clear over music and use the French spoken lines as the caption source.',M,y,W,size=8.5,color=MUTED);y+=7
 for i,item in enumerate(payload['storyboard'],1):
  row_h=77
  if y+row_h>PAGE.height-45:raise RuntimeError(f'French storyboard page overflow at scene {i}.')
  p.draw_rect(fitz.Rect(M,y,PAGE.width-M,y+row_h-5),color=LINE,fill=CREAM,width=.5)
  image=ROOT/'public'/'academics'/item['image']
  p.insert_image(fitz.Rect(M+7,y+7,M+95,y+70),filename=str(image),keep_proportion=True)
  x=M+105
  p.insert_text((x,y+17),f"{i:02d}  /  {clean(item['shot'])}",fontname='bold',fontsize=8.0,color=PLUM)
  yy=write(p,item['action'],x,y+30,W-120,size=7.7,leading=9.5)
  turn_text=' '.join(payload['interviews']['fr']['turns'][n]['text'] for n in item['turns'])
  write(p,'French: '+turn_text,x,yy+1,W-120,size=7.2,font='italic',color=TEAL,leading=9.1)
  y+=row_h
 if y>PAGE.height-45:raise RuntimeError('French storyboard has insufficient footer clearance.')
 p.insert_text((M,y+1),'SOUND DESIGN',fontname='bold',fontsize=6.8,color=GOLD)
 write(p,'Keep music and atmosphere below dialogue. Ask permission before showing real people, graves or private altars.',M+78,y+1,W-78,size=7.5,color=MUTED)

 p,y=start(d,'Task Sheet 1 and Step 8 / French','Questions & individual video prompt',3,3)
 y=note(p,'Task Sheet 1 · Questions et réponses','Answer in French and use your own words. The English meaning helps you check your answer; it is not a replacement for the French response.',y,size=8.15)
 y=qas(p,payload['frenchTask1'],y,'fr',8.25)
 y+=5
 y=note(p,'Step 8 · Individual video',"Each student records their own assigned-language video on camera, explains the celebration and its traditions in Mexico, then shares a personal opinion and favourite aspect. Submit individually in Classroom.",y,size=8.0,fill=PALE)
 for item in payload['frenchIndividualPrompts']:
  y=pair_card(p,item['members'],item['script'],item['translation'],y,'fr',8.05)
 if y>PAGE.height-45:raise RuntimeError('French individual prompt page overflows.')
 linkline(p,['unesco','inpi'],payload['sources'],y+1)
 finalize(d,'french-interview.pdf','French Step 4 interview, Task Sheet 1 and Step 8 prompt','Current school-language reference')

def german(payload):
 d=fitz.open();comic=payload['germanComic']
 p,y=start(d,'German / Group 2 comic companion','Eine Zitrone für Oma',1,7)
 p.insert_text((M,y),clean(comic['authors']),fontname='sans',fontsize=8.3,color=TEAL);y+=18
 p.insert_text((M,y),'Interactive 8-panel comic companion. It does not replace the separate Step 4 animated TV interview.',fontname='italic',fontsize=7.8,color=MUTED)
 y+=12
 image=ROOT/'public'/'academics'/'german-comic.jpg'
 p.insert_image(fitz.Rect(M,y,PAGE.width-M,PAGE.height-42),filename=str(image),keep_proportion=True)

 interviews=payload['interviews']['de']
 p,y=start(d,'Step 4 / German animated interview','Reportage: Der Tag der Toten',2,7)
 p.insert_text((M,y),'Journalistin  /  Tourist  /  8 spoken turns',fontname='bold',fontsize=8.7,color=TEAL);y+=18
 y=note(p,'Check the finished film',"This is the full written script for the Step 4 animated interview. Check each German line against the audio and timed captions.",y,size=8.0)
 for i,t in enumerate(interviews['turns'],1):
  role=interviews['reporter'] if t['role']=='reporter' else interviews['tourist']
  y=pair_card(p,f'{i:02d}  /  {role}',t['text'],t['translation'],y,'de',8.25)
 if y>PAGE.height-45:raise RuntimeError(f'German interview page overflow at y={y:.1f}')
 linkline(p,['unesco','inpi'],payload['sources'],y+1)

 rows=[]
 for panel in comic['panels']:
  if panel.get('stage'):
   rows.append((panel['panel'],'Regie',f"[{panel['stage']}]",f"[{panel['stageEn']}]"))
  for turn in panel['lines']:rows.append((panel['panel'],turn['speaker'],turn['de'],turn['en']))
 for first,last,page_num in ((1,4,3),(5,8,4)):
  if page_num==3:
   p,y=start(d,'German / Comic transcript / panels 1-4','Dialog · Panels 1-4',page_num,7)
  else:
   p,y=start(d,'German / Comic transcript / panels 5-8','Dialog · Panels 5-8',page_num,7)
  for index,(panel_no,speaker,de,en) in enumerate((row for row in rows if first<=row[0]<=last),1):
   body=f"Deutsch: {de}\nEnglish: {en}"
   y=pair_card(p,f"Panel {panel_no}  /  {speaker}",body,'',y,'de',7.0)
  if y>PAGE.height-45:raise RuntimeError(f'German comic transcript page {page_num} overflow at y={y:.1f}')

 p,y=start(d,'Task Sheet 1 / German','Fragen, Antworten & Wortschatz',5,7)
 y=note(p,'Task Sheet 1 · Fragen & Antworten','Answer in German and use your own words. The English meaning helps you check the answer.',y,size=8.15)
 for question,answer,translation in comic['taskSheet1']:
  y=pair_card(p,question,f'Antwort: {answer}',f'English: {translation}',y,'de',7.9)
 y+=5
 p.insert_text((M,y),'VOCABULARY',fontname='bold',fontsize=7.2,color=GOLD);y+=14
 for i in range(0,len(payload['germanVocabulary']),2):
  left=payload['germanVocabulary'][i]
  right=payload['germanVocabulary'][i+1] if i+1<len(payload['germanVocabulary']) else ('','')
  p.insert_text((M,y),clean(left[0]),fontname='bold',fontsize=7.1,color=PLUM)
  p.insert_text((M+155,y),clean(left[1]),fontname='sans',fontsize=7.1,color=NAVY)
  p.insert_text((M+280,y),clean(right[0]),fontname='bold',fontsize=7.1,color=PLUM)
  p.insert_text((M+390,y),clean(right[1]),fontname='sans',fontsize=7.1,color=NAVY)
  y+=11
 if y>PAGE.height-45:raise RuntimeError(f'German Task Sheet 1 and vocabulary overflow at y={y:.1f}')
 linkline(p,['unesco','inpi'],payload['sources'],y+1)

 p,y=start(d,'German / Step 8 individual video prompts','Persönliche Videos',6,7)
 y=note(p,'Step 8 · Individual video',"Each student records their own assigned-language video on camera. Explain the celebration and traditions in Mexico, then give a personal opinion and favourite aspect. These are individual starting prompts; speak naturally and submit your own recording in Classroom.",y,size=8.2)
 for item in comic['individualPrompts']:
  y=pair_card(p,f"{item['student']}  /  {item['role']}",item['de'],item['en'],y,'de',8.15)
 if y>PAGE.height-45:raise RuntimeError(f'German Step 8 page overflow at y={y:.1f}')
 linkline(p,['unesco','inpi'],payload['sources'],y+1)

 p,y=start(d,'German / Grammar reference','Useful grammar from the comic',7,7)
 for heading,description in payload['germanGrammar']:
  y=pair_card(p,heading,description,'',y,'de',8.4)
 y=note(p,'A companion resource, not a completion claim','The comic, scripts and speaking prompts are prepared materials. They do not prove that the full Step 4 videos have complete audio and captions, or that students submitted their individual Step 8 recordings.',y,size=8.3,fill=PALE)
 if y>PAGE.height-45:raise RuntimeError('German grammar page overflows.')
 finalize(d,'german-interview.pdf','German Step 4 interview, comic, Task Sheet 1 and Step 8 prompts','Current school-language reference')

payload=json.load(sys.stdin.buffer)
OUT.mkdir(parents=True,exist_ok=True)
if '--german-only' not in sys.argv:french(payload)
if '--french-only' not in sys.argv:german(payload)
print('Rebuilt the requested school-language PDFs.')
