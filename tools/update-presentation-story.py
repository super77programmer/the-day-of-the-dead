#!/usr/bin/env python3
"""Update the two existing presentation exports to match the current story."""
from pathlib import Path
import fitz
from pptx import Presentation

root=Path(__file__).resolve().parents[1]/'public/project'
title='A photograph remembered'
lines=[
 "Lucía leaves Abuela Rosa’s ofrenda frame empty.",
 'Conflict: she fears choosing the wrong photograph.',
 'Climax: Abuela’s bicycle story reveals the right picture.',
 'Resolution: Lucía fills the frame and shares the story.',
]
language='French and German films are prepared; students record their voices.'
ppt=Presentation(root/'presentation.pptx')
for slide_index,old,new in [(3,'A family photograph',title),(3,'Elena carries a photograph',lines),(10,'Prepared: research drafts',None)]:
 shape=next(s for s in ppt.slides[slide_index].shapes if s.has_text_frame and s.text.startswith(old))
 if isinstance(new,list):
  for para,value in zip(shape.text_frame.paragraphs,new): para.runs[0].text=value
 elif new is not None: shape.text_frame.paragraphs[0].runs[0].text=new
 else:
  para=next(p for p in shape.text_frame.paragraphs if p.text=='Foreign-language tasks deferred by request.')
  para.runs[0].text=language
ppt.save(root/'presentation.pptx')
doc=fitz.open(root/'presentation.pdf');background=(17/255,26/255,47/255);body=(1,245/255,223/255);gold=(1,188/255,85/255)
page=doc[3];assert 'Elena carries a photograph' in page.get_text()
page.add_redact_annot(fitz.Rect(44,62,700,91),fill=background,cross_out=False)
page.add_redact_annot(fitz.Rect(44,134,900,254),fill=background,cross_out=False)
page.apply_redactions(images=0,graphics=0)
page.insert_font(fontname='StoryBold',fontfile='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
page.insert_font(fontname='StoryBody',fontfile='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
page.insert_text((45,83),title,fontname='StoryBold',fontsize=26,color=gold)
for y,line in zip((151,183,215,247),lines):page.insert_text((45,y),line,fontname='StoryBody',fontsize=21,color=body)
page=doc[10];assert 'Foreign-language tasks deferred by request.' in page.get_text()
page.add_redact_annot(fitz.Rect(44,230,900,254),fill=background,cross_out=False);page.apply_redactions(images=0,graphics=0)
page.insert_font(fontname='StoryBody',fontfile='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
page.insert_text((45,247),language,fontname='StoryBody',fontsize=21,color=body)
tmp=root/'presentation.updated.pdf';doc.save(tmp,garbage=4,deflate=True);doc.close();tmp.replace(root/'presentation.pdf')
