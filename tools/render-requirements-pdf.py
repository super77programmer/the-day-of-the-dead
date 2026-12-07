"""Render the school brief checklist from the site's authoritative task data."""
import json
import sys
from pathlib import Path
import fitz

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'project'/'requirements.pdf'
FONT=Path('C:/Windows/Fonts')
PALETTE={'ink':(0.18,0.14,0.18),'muted':(0.38,0.34,0.37),'cream':(0.98,0.96,0.91),'paper':(1,1,1),'plum':(0.20,0.14,0.23),'gold':(0.91,0.63,0.31),'teal':(0.34,0.58,0.54),'line':(0.86,0.82,0.75),'link':(0.39,0.28,0.62)}
PAGE=fitz.paper_rect('a4')
MARGIN=42
WIDTH=PAGE.width-MARGIN*2

def setup_page(doc,index):
    page=doc.new_page(width=PAGE.width,height=PAGE.height)
    for name,file in {'sans':'arial.ttf','sansbold':'arialbd.ttf','serifbold':'georgiab.ttf','italic':'ariali.ttf'}.items():
        page.insert_font(fontname=name,fontfile=str(FONT/file))
    page.draw_rect(page.rect,color=None,fill=PALETTE['paper'])
    page.draw_rect(fitz.Rect(0,0,PAGE.width,7),color=None,fill=PALETTE['gold'])
    page.insert_text((MARGIN,27),'CLASS 10E  -  GROUP 2',fontname='sansbold',fontsize=8,color=PALETTE['muted'])
    page.draw_line((MARGIN,39),(PAGE.width-MARGIN,39),color=PALETTE['line'],width=.6)
    page.draw_line((MARGIN,PAGE.height-35),(PAGE.width-MARGIN,PAGE.height-35),color=PALETTE['line'],width=.6)
    page.insert_text((MARGIN,PAGE.height-21),'Paths of Remembrance  |  Current school task checklist',fontname='sans',fontsize=7.5,color=PALETTE['muted'])
    page.insert_text((PAGE.width-MARGIN-45,PAGE.height-21),f'{index}',fontname='sansbold',fontsize=8,color=PALETTE['muted'])
    return page

def wrap(text,font,size,width):
    lines=[]
    normalized=str(text).replace('·',' / ').replace('–','-').replace('—','-').replace('’',"'").replace('“','"').replace('”','"').replace('→','->')
    for para in normalized.splitlines() or ['']:
        if not para:
            lines.append('');continue
        words=para.split();line=''
        for word in words:
            trial=f'{line} {word}'.strip()
            if line and font.text_length(trial,fontsize=size)>width:
                lines.append(line);line=word
            else:line=trial
        lines.append(line)
    return lines

def text_block(page,text,x,y,width,size=9.1,font='sans',color=None,leading=None):
    color=color or PALETTE['ink'];font_obj=FONTS[font];leading=leading or size*1.38
    lines=wrap(text,font_obj,size,width)
    for line in lines:
        if line:page.insert_text((x,y),line,fontname=font,fontsize=size,color=color)
        y+=leading
    return y

def linked_text(page,label,url,x,y,width):
    size=8.2;lines=wrap(label,FONTS['sans'],size,width);line_height=11
    for line in lines:
        page.insert_text((x,y),line,fontname='sans',fontsize=size,color=PALETTE['link'])
        used=min(width,FONTS['sans'].text_length(line,fontsize=size))
        page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(x,y-size,x+used,y+2),'uri':url})
        y+=line_height
    return y

def heading(page,label,y,size=16):
    page.insert_text((MARGIN,y),label,fontname='serifbold',fontsize=size,color=PALETTE['plum'])
    return y+size*1.65

def draw_list(page,items,x,y,width,size=8.8,gap=2.5):
    for item in items:
        lines=wrap(item,FONTS['sans'],size,width-15)
        page.draw_rect(fitz.Rect(x,y-size+2,x+5,y-size+7),color=PALETTE['gold'],width=1)
        for line in lines:
            page.insert_text((x+13,y),line,fontname='sans',fontsize=size,color=PALETTE['ink']);y+=size*1.3
        y+=gap
    return y

def role_cards(page,roles,y):
    gap=8;card_w=(WIDTH-gap*2)/3;card_h=68
    for i,role in enumerate(roles):
        row,col=divmod(i,3);x=MARGIN+col*(card_w+gap);top=y+row*(card_h+8)
        page.draw_rect(fitz.Rect(x,top,x+card_w,top+card_h),color=PALETTE['line'],fill=PALETTE['cream'],width=.6)
        page.insert_text((x+10,top+17),role['title'],fontname='sansbold',fontsize=8.5,color=PALETTE['plum'])
        text_block(page,role['detail'],x+10,top+32,card_w-20,size=7.4,color=PALETTE['muted'],leading=9.5)
    return y+2*(card_h+8)

def step_card(page,step,y):
    title=step['title'];label=step['step'];top=y
    page.insert_text((MARGIN,top+12),label.upper(),fontname='sansbold',fontsize=7.2,color=PALETTE['teal'])
    y=top+27
    title_lines=wrap(title,FONTS['serifbold'],11.2,WIDTH-4)
    for line in title_lines:page.insert_text((MARGIN,y),line,fontname='serifbold',fontsize=11.2,color=PALETTE['plum']);y+=14
    y+=2
    y=draw_list(page,step['checks'],MARGIN+3,y,WIDTH-6,size=8.35,gap=1.6)
    y+=1;page.insert_text((MARGIN,y),'NEXT',fontname='sansbold',fontsize=7.3,color=PALETTE['gold']);y+=11
    y=text_block(page,step['remaining'],MARGIN+29,y,WIDTH-32,size=8,color=PALETTE['muted'],leading=10.5)
    y+=2
    for file_label,path in step['files']:
        if path.startswith('https://'):url=path
        elif path.startswith('/'):url='https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site'+path
        else:url='https://the-day-of-the-dead-semester.ahmedramy-713.chatgpt.site/project/'+path
        y=linked_text(page,file_label+'  ->',url,MARGIN+29,y,WIDTH-35)
    page.draw_line((MARGIN,y+3),(PAGE.width-MARGIN,y+3),color=PALETTE['line'],width=.45)
    return y+10

payload=json.load(sys.stdin.buffer)
FONTS={name:fitz.Font(fontfile=str(FONT/file)) for name,file in {'sans':'arial.ttf','sansbold':'arialbd.ttf','serifbold':'georgiab.ttf','italic':'ariali.ttf'}.items()}
doc=fitz.open()

# Page 1 - individual research, group roles and ambiguities that need a teacher's answer.
page=setup_page(doc,1)
page.draw_rect(fitz.Rect(0,40,PAGE.width,143),color=None,fill=PALETTE['plum'])
page.insert_text((MARGIN,77),wrap(payload['title'],FONTS['serifbold'],23,WIDTH)[0],fontname='serifbold',fontsize=23,color=PALETTE['cream'])
page.insert_text((MARGIN,100),wrap(payload['subtitle'],FONTS['sans'],10,WIDTH)[0],fontname='sans',fontsize=10,color=PALETTE['cream'])
page.insert_text((MARGIN,121),'Use this checklist with the official task sheets and submission links in Google Classroom.',fontname='sans',fontsize=8.5,color=(0.93,0.87,0.77))
y=165;page.insert_text((MARGIN,y),'Latest school brief',fontname='sansbold',fontsize=8.5,color=PALETTE['muted']);y+=13
y=linked_text(page,'Open the exact PDF supplied by the school  ->',payload['briefUrl'],MARGIN,y,WIDTH)
y=heading(page,'Individual task sheet 1',y+10,14)
page.insert_text((MARGIN,y-4),'The student reports this sheet complete. Keep the original evidence and Classroom submission; this checklist cannot verify them.',fontname='italic',fontsize=8,color=PALETTE['muted']);y+=14
for group in payload['taskSheet1']:
    page.insert_text((MARGIN,y),group['subject'],fontname='sansbold',fontsize=8.6,color=PALETTE['plum']);y+=12
    y=draw_list(page,group['checks'],MARGIN,y,WIDTH,size=8.1,gap=1)
    y+=3
y=heading(page,'Group roles - agree who covers each',y+4,13)
y=role_cards(page,payload['roles'],y)
y=heading(page,'Calendar and teacher checks',y+6,13)
draw_list(page,payload['notes'],MARGIN,y,WIDTH,size=8.3,gap=2)

# Page 2 - story and Steps 1-3.
page=setup_page(doc,2);y=62;y=heading(page,'School tasks - group work and first steps',y,16)
for step in payload['steps'][:4]:y=step_card(page,step,y)

# Page 3 - Steps 4-6.
page=setup_page(doc,3);y=62;y=heading(page,'School tasks - languages, design and science',y,16)
for step in payload['steps'][4:7]:y=step_card(page,step,y)

# Page 4 - Steps 7-8 and Step 10.
page=setup_page(doc,4);y=62;y=heading(page,'Group showcase and individual submissions',y,16)
for step in payload['steps'][7:]:y=step_card(page,step,y)

# Page 5 - academic route and evidence checklist.
page=setup_page(doc,5);y=62;y=heading(page,'Walk the route and keep your evidence',y,16)
y=heading(page,'Required academic journey route',y+7,13)
for i,row in enumerate(payload['route']):
    x=MARGIN+(i%2)*(WIDTH/2);line_y=y+(i//2)*27
    page.insert_text((x,line_y),f"{i+1}. {row['subject']}  -  {row['stop']}",fontname='sansbold',fontsize=8.1,color=PALETTE['plum'])
    page.insert_text((x,line_y+11),row['title'],fontname='sans',fontsize=7.3,color=PALETTE['muted'])
y+=((len(payload['route'])+1)//2)*27+8
y=heading(page,'Evidence to keep together',y,13)
y=draw_list(page,payload['handIn'],MARGIN,y,WIDTH,size=8.2,gap=2)
y=heading(page,'Live class presentation - separate from Step 7',y+5,12)
y=draw_list(page,payload['classPresentation'],MARGIN,y,WIDTH,size=7.9,gap=1.3)
y=text_block(page,'The school PDF skips Step 9. Check Classroom for any separate task. Group work is submitted once by the group leader; each student submits their own individual tasks. Task Sheet 2 is a printed hard copy.',MARGIN,y+1,WIDTH,size=7.7,color=PALETTE['muted'],leading=9.2)
y=linked_text(page,'School feedback survey  ->',payload['feedbackSurvey'],MARGIN,y+3,WIDTH)

doc.set_metadata({'title':'Paths of Remembrance - Group 2 school task checklist','author':'Class 10E Group 2','subject':'School requirements updated from the latest project brief'})
OUT.parent.mkdir(parents=True,exist_ok=True)
doc.save(OUT,garbage=4,deflate=True)
doc.close()
print(f'Created {OUT}')
