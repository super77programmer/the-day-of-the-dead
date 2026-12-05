import {groupRoster} from './data.mjs';
import { bones, causeEffect, cdSpec, embalming, germanComic, joints, sources, storyElements, timeline } from './data.mjs';
import { mathEvidenceHTML } from './math-evidence.mjs';
import { routeFunctions, routeGraphSVG } from './route-graph.mjs';
import { jointDiagram, muscleDiagram, preservationDiagram } from './science-illustrations.mjs';
import { storyParts, storyTitle } from '../story-pages.mjs';
import { skeletonSVG } from './skeleton-svg.mjs';
import interviews from '../language-interviews.json';
import './classroom.css';
import './science-illustrations.css';

export type ClassroomStation = { id:string; stop:string; subject:string; title:string; speaker:string };
type LessonOptions = {
  guided?: { number:number; total:number };
  physicalBook?: { turn:(delta:number)=>void; },
  done:()=>void;
  leave:()=>void;
  launchGame?:()=>void;
};
type Action = {
  run:()=>void;
  label:string;
  disabled?:boolean;
};
type ViewOptions = {
  previous?:Action;
  next?:Action;
  auxiliary?:Action;
  book?:boolean;
  media?:boolean;
  focus?:string;
  brochureStep?:number;
};

const countries = [
  { id:'de', label:'Deutsch', medium:'German interview' },
  { id:'fr', label:'Français', medium:'French interview' },
] as const;
type Language=typeof countries[number]['id'];
const illustratedChapters:Record<string,[string,string]> = {
  'The empty frame':['empty-frame','An unfilled photograph frame beside flowers and candles'],
  'Through the town':['town-lantern','A lantern-lit street in Lucía’s town'],
  'The bridge':['marigold-bridge','A marigold path crossing into the evening sky'],
  'The Arrival Terrace':['marigold-bridge','A marigold path crossing into the evening sky'],
  'Acts of remembrance':['remembrance-acts','Bread and flowers shared in remembrance'],
  'The story of the bicycle':['bicycle-home','A bicycle beside a family home at dawn'],
  'The promise':['bicycle-home','A bicycle beside a family home at dawn'],
  'Home':['bicycle-home','A bicycle beside a family home at dawn'],
};
const sciencePoster = '/project/science-poster.pdf';
const teacherDocuments = '<a href="/documents.html" target="_blank" rel="noopener">All project documents</a>';
const folio = (url:string,alt:string) => `<img class="class-art" src="${url}" alt="${alt}" decoding="async">`;
const pdf = (file:string,label:string) => `<a href="/project/${file}" target="_blank" rel="noopener">${label}</a>`;
const print = (id:string,label:string) => `<a href="/documents.html?doc=${id}" target="_blank" rel="noopener">${label}</a>`;
const storyDownload='<a href="/project/story.docx" download>Download the story in Word</a>';
const definitions=(rows:readonly (readonly string[])[])=>`<dl class="class-defs">${rows.map(([term,meaning])=>`<div><dt>${term}</dt><dd>${meaning}</dd></div>`).join('')}</dl>`;
const handIn = `<section class="class-hand-in"><h3>School hand-in</h3><p>Tour progress saves on this device. Submit school work in Google Classroom after your group has checked it.</p>
 <ul><li>The group leader submits the story in Word and the requested digital group files and video links, and coordinates the printed brochure, Task Sheet 2 and graph.</li>
 <li>Each student submits their own Step 9 language video and Step 10 science reflection through the assigned Classroom activities.</li></ul></section>`;


export function createClassroomLessons() {
  const panel = document.createElement('dialog');
  panel.id = 'classroom-lesson';
  panel.setAttribute('aria-labelledby','classroom-title');
  document.body.append(panel);
  let resumeFocus:HTMLElement|null = null;
  let leave:(()=>void)|undefined;
  function restoreFocus() {
    if (resumeFocus?.isConnected && resumeFocus.getClientRects().length) resumeFocus.focus({preventScroll:true});
    resumeFocus=null;
  }
  function close(restore=true) {
    leave=undefined;
    if (panel.open) panel.close();
    panel.replaceChildren();
    if (restore) restoreFocus();
    else resumeFocus=null;
  }
  panel.addEventListener('cancel',event=>{event.preventDefault();leave?.();});

  function show(station:ClassroomStation, options:LessonOptions) {
    leave=options.leave;
    if (!panel.open) resumeFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const exitLabel=options.guided?'Leave academic tour':'Return to the world';
    const counter=options.guided?`<span>${options.guided.number} of ${options.guided.total}</span>`:'';
    const finish = {label:options.guided?'Continue tour':'Done',run:options.done};

    function view(title:string, content:string, controls:ViewOptions={}) {
      const action=(id:string, value?:Action)=>value?`<button type="button" data-lesson-action="${id}" class="${id==='next'?'class-primary':''}"${value.disabled?' disabled':''}>${value.label}</button>`:'';
      panel.classList.toggle('classroom-book',!!controls.book);
      panel.classList.toggle('classroom-media',!!controls.media);
      panel.classList.toggle('classroom-brochure',controls.brochureStep!==undefined);
      const brochureCue=controls.brochureStep===undefined?'':`<p class="class-brochure-step" aria-live="polite">Brochure page ${controls.brochureStep} of 3. ${controls.brochureStep<3?'Use the button below to turn the page.':'Choose Continue tour to move to the next stop.'}</p>`;
      panel.innerHTML=`<div class="class-shell">
        <header class="class-header">
          <div><p class="class-subject">${station.subject} ${counter}</p><h2 id="classroom-title" tabindex="-1">${title}</h2>${brochureCue}</div>
          <button type="button" class="class-exit" data-lesson-action="exit">${exitLabel}</button>
        </header>
        <div class="class-content">${content}</div>
        ${options.guided?`<p class="class-credit">Presented by <strong>${station.speaker}</strong></p>`:''}
        <footer class="class-actions">${action('previous',controls.previous)}${action('auxiliary',controls.auxiliary)}${action('next',controls.next)}</footer>
      </div>`;
      panel.querySelector<HTMLButtonElement>('[data-lesson-action="exit"]')!.onclick=options.leave;
      for (const id of ['previous','next','auxiliary'] as const) {
        const value=controls[id];
        if (value) panel.querySelector<HTMLButtonElement>(`[data-lesson-action="${id}"]`)!.onclick=value.run;
      }
      if (!panel.open) panel.showModal();
      panel.scrollTop=0;
      if(controls.brochureStep!==undefined)panel.querySelector('.class-content')?.scrollTo?.(0,0);
      (panel.querySelector<HTMLElement>(controls.focus??'#classroom-title')??panel.querySelector<HTMLElement>('#classroom-title'))?.focus({preventScroll:true});
    }

    if (station.id==='story') {
      // The 3D book has a title folio before the full story. Keep its pages
      // and the reflowable reading text in sync.
      let page=options.guided?1:0, textOpen=!options.physicalBook;
      function renderStory(focus?:string) {
        const part=storyParts[page-1];
        const [image,alt]=illustratedChapters[part?.chapter??'The empty frame'];
        const prose = part ? `<p>${part.text}</p>` : '<p>Lucía has an empty frame, a lantern and a decision to make. Read the group’s complete story one folio at a time.</p>';
        const content=options.physicalBook
          ? `<p class="class-folio" role="status">${page===0?'Title page':`Folio ${page} of ${storyParts.length}`}</p><details class="class-large-text"${textOpen?' open':''}><summary>Read in large text</summary>${prose}</details>`
          : `<div class="class-spread">${folio(`/academics/story-${image}.jpg`,alt)}<div class="class-prose"><p class="class-folio">${page===0?'Title page':`Folio ${page} of ${storyParts.length}`}</p>${prose}</div></div>`;
        const turn=(delta:number)=>{
          textOpen=panel.querySelector('details')?.open??textOpen;
          page+=delta;
          options.physicalBook?.turn(delta);
          renderStory(`[data-lesson-action="${delta===1?'next':'previous'}"]:not(:disabled)`);
        };
        const storyRecap=storyElements.filter(([term])=>['Characters','Point of view','Conflict','Climax'].includes(term))
          .map(([term,meaning]):[string,string]=>[term,term==='Characters'?'Lucía wants to honour her grandmother, Abuela Rosa. Mamá trusts Lucía to choose a photograph.':meaning]);
        view(part?.chapter??storyTitle,content+`<div class="class-links">${storyDownload}</div><details class="class-resource"><summary>Characters, point of view, conflict and climax</summary>${definitions(storyRecap)}</details>`,{
          book:!!options.physicalBook,focus,
          previous:{label:'Previous page',run:()=>turn(-1),disabled:page===0},
          next:page===storyParts.length?{...finish,label:options.guided?'Finish reading and continue':'Finish reading'}:{label:'Turn page',run:()=>turn(1)},
          auxiliary:page===storyParts.length?{label:'Read from the beginning',run:()=>{options.physicalBook?.turn(-page);page=0;renderStory();}}:undefined,
        });
      }
      renderStory();
      return;
    }

    if (station.id==='production') {
      const seen=new Set<Language>();
      let comicPage=0;
      function chooseLanguage(focus?:Language|'comic') {
        view(station.title,`<p class="class-intro">Watch the two captioned animations. Each imagines a TV interview between a journalist and a tourist visiting Mexico for Día de Muertos.</p>
          <p class="class-intro class-intro-music">Music from the town: a mariachi band plays by the Procession Plaza bandstand. Open <strong>Plaza &amp; band</strong> on the district bar in the world to hear it.</p>
          <div class="class-language-choices">${countries.map(({ id,label,medium })=>`
            <button type="button" data-class-lang="${id}" class="class-language-card">
              ${folio(`/project/interviews/${id}.jpg`,'')}
              <span><small>${medium}${seen.has(id)?' · Reviewed':''}</small><strong lang="${id}">${label}</strong><span>${interviews[id].title}</span></span>
            </button>`).join('')}</div>
          <button class="class-secondary" type="button" data-class-lang="comic">Read the German comic</button>
          <details class="class-resource"><summary>What to record and submit</summary>
          <h3>Step 5 · Group interviews</h3><p>The site currently shows the captioned fallback films. Use the final Task Sheet 3 animations for your group submission. The recording studios let you practise or add your own voices and check the result against the captions. The separate Step 8 and 9 videos need real students speaking.</p>
          <div class="class-links"><a href="/?studio=fr" target="_blank" rel="noopener">Open French recording studio</a><a href="/?studio=de" target="_blank" rel="noopener">Open German recording studio</a></div>
          <h3>Step 9 · Individual video</h3><p>Speak in your assigned language. Explain the celebration in Mexico, mention offerings, marigolds and decorated skulls, and say which tradition you like most and why. Submit your own video link in Google Classroom.</p></details>`,
          {media:true,focus:focus?`[data-class-lang="${focus}"]`:undefined,
            next:options.guided?{...finish,disabled:seen.size<2}:undefined});
        for(const {id} of countries) panel.querySelector<HTMLButtonElement>(`[data-class-lang="${id}"]`)!.onclick=()=>showFilm(id);
        panel.querySelector<HTMLButtonElement>('[data-class-lang="comic"]')!.onclick=()=>{comicPage=0;showComic();};
      }
      function showFilm(id:Language) {
        const film=interviews[id],language=id==='fr'?'French':'German';
        view(film.title,`<div class="class-spread class-film-spread"><div>
          <video class="class-film" controls playsinline preload="none" poster="/project/interviews/${id}.jpg">
            <source src="/project/interviews/${id}.mp4" type="video/mp4"><track kind="captions" src="/project/interviews/${id}.vtt" srclang="${id}" label="${film.language}" default>
          </video><p class="class-folio">Captioned animation. Student voices are recorded separately (Steps 8–9); this film is captioned only.</p>
          </div><div class="class-prose"><h3>Journalist and tourist</h3><p>Listen or read for the offerings the tourist describes and their advice about asking permission.</p>
          <details class="class-resource" id="class-${id==='fr'?'french':'german'}-transcript"><summary>Read the full interview and translation</summary>
          <ol class="class-transcript">${film.turns.map(turn=>`<li><b>${turn.role==='reporter'?film.reporter:film.tourist}</b><span lang="${id}">${turn.text}</span><small>${turn.translation}</small></li>`).join('')}</ol></details>
          ${pdf(`${language.toLowerCase()}-interview.pdf`,`${language} script and supporting materials`)}</div></div>`,
        {media:true,previous:{label:'Back to languages',run:()=>chooseLanguage(id)},
          next:{label:`Mark ${language} reviewed`,run:()=>{seen.add(id);chooseLanguage(id);},disabled:!seen.has(id)}});
        const nextButton=panel.querySelector<HTMLButtonElement>('[data-lesson-action="next"]')!;
        const reviewed=()=>{nextButton.disabled=false;};
        panel.querySelector('video')!.addEventListener('ended',reviewed,{once:true});
        panel.querySelector('details')!.addEventListener('toggle',event=>{if((event.target as HTMLDetailsElement).open)reviewed();});
      }
      function showComic() {
        const rows=[[76,293],[369,308],[677,285],[962,318]];
        const [top,height]=rows[comicPage];
        const pair=germanComic.panels.slice(comicPage*2,comicPage*2+2);
        view(germanComic.title,`<div class="class-spread class-comic-spread">
          <figure><div class="class-comic-crop" style="aspect-ratio:853/${height};--comic-offset:${-100*top/1280}%">
            <img src="${germanComic.image}" alt="Original comic, panels ${pair[0].panel} and ${pair[1].panel}" width="853" height="1280" decoding="async">
          </div><figcaption>Page ${comicPage+1} of ${rows.length}</figcaption></figure>
          <div class="class-prose"><h3>Dialogue</h3><ol class="class-transcript" start="${pair[0].panel}">${pair.map(panel=>`<li>${panel.stage?`<em lang="de">${panel.stage}</em>`:''}
             ${panel.lines.map(line=>`<b>${line.speaker}</b><span lang="de">${line.de}</span><small>${line.en}</small>`).join('')}</li>`).join('')}</ol>
          ${pdf('german-interview.pdf','Download the German comic and script')}</div></div>`,
          {media:true,previous:{label:comicPage?'Previous comic page':'Back to languages',run:()=>{if(comicPage){comicPage--;showComic();}else chooseLanguage('comic');}},
            auxiliary:comicPage<rows.length-1&&comicPage?{label:'Back to languages',run:()=>chooseLanguage('comic')}:undefined,
            next:comicPage===rows.length-1?{label:'Back to languages',run:()=>chooseLanguage('comic')}:{label:'Next comic page',run:()=>{comicPage++;showComic();}}});
      }
      chooseLanguage();
      return;
    }

    if (station.id==='math') {
      view(station.title,`<div class="class-graph">${routeGraphSVG()}</div><p>Park at each marker to read f(x). Clear domain gates at every join. Check join heights. Complete the final lap from (0, 0) to (24, 2).</p>
        <table class="class-table"><caption>Three straight lines and three parabolas</caption><thead><tr><th scope="col">Piece</th><th scope="col">Equation</th><th scope="col">Domain</th></tr></thead><tbody>${routeFunctions.map(f=>`<tr>
        <th scope="row">${f.id} · ${f.kind==='line'?'Line':'Parabola'}</th><td>${f.equation}</td><td>${f.domain}</td></tr>`).join('')}</tbody></table>
        <div class="class-links">${pdf('car-road-math.pdf','Jump and road measurements')}</div>
        <div class="class-links"><a href="/maths-rally.html" target="_blank" rel="noopener">Open the rally game</a></div>${mathEvidenceHTML()}`,
        {next:options.launchGame?{label:'Open DDE 6',run:options.launchGame}:undefined});
      return;
    }

    if (station.id==='design') {
      const gallery=[
        {file:'cd-front.png',title:'Front case insert',alt:'Square case cover with the game title and calavera emblem',description:'120 × 120 mm · 1417 × 1417 px at 300 ppi. The front combines marigold bridge imagery with the game title and emblem.'},
        {file:'cd-back.png',title:'Back case inlay',alt:'Back case inlay with Lucía’s story, ofrenda photograph, credits, barcode and spines',description:'150 × 118 mm · 1772 × 1394 px at 300 ppi, including the spines. The inlay carries Lucía’s story, the barcode, logo, credits and copyright.'},
        {file:'game-disc.png',title:'The finished disc',alt:'Original circular disc artwork with a centre hole, a lantern-lit city and the white PS5 band',description:'The flattened 1417 × 1417 px export shows the artwork, centre hole and white band. Use the printer’s disc template for the cutout and safe areas.'},
      ];
      let side=0;
      function renderDesign() {
        const art=gallery[side];
        view(art.title,`<div class="class-spread">${folio('/project/'+art.file,art.alt)}
          <div class="class-prose"><h3>Artwork and print dimensions</h3><p>${art.description}</p>
          <p>The case uses three source images across its two sides: the marigold bridge, a calavera emblem and an ofrenda. Image layers, title and summary text, gradients and trim guides are kept separate in the case files.</p>
          <ul class="class-swatches" aria-label="Game artwork palette">${cdSpec.colours.map(([hex,name])=>`<li><span style="background:${hex}"></span>${name} <code>${hex}</code></li>`).join('')}</ul>
          <p>Marigold orange and midnight blue form a complementary warm–cool contrast.</p>
          <div class="class-links"><a href="/project/${art.file}" download>Download this artwork</a>${pdf('cd-proof.pdf','Front and back print proof')}
          <a href="/project/cd-front.ora" download>Front case layers</a><a href="/project/cd-back.ora" download>Back case layers</a></div></div></div>`,
          {previous:side?{label:gallery[side-1].title,run:()=>{side--;renderDesign();}}:undefined,
            next:side<gallery.length-1?{label:gallery[side+1].title,run:()=>{side++;renderDesign();}}:finish});
      }
      renderDesign();
      return;
    }

    if (station.id==='culture') {
      let side=0;
      function renderBrochure() {
        const history=timeline.filter(event=>parseInt(event.year,10)>=1972||event.year==='About 2000');
        const cards=(label:string,rows:string[][])=>`<section><h4>${label}</h4>${definitions(rows)}</section>`;
        const resources=`<div class="class-links">${pdf('brochure.pdf','Download the tri-fold brochure')}${print('brochure','Print the brochure')}</div>`;
        const content=side===0?`<div class="class-spread">${folio('/academics/pamphlet-page-1.jpg','Outside of the group’s three-panel travel brochure')}
          <div class="class-prose"><h3>A guide for visitors</h3><p>The brochure introduces ofrendas and family remembrance. Read how the celebration reached wider audiences in the United States and how traditions blend there.</p>${resources}</div></div>`
          :side===1?`<p>Families had observed the tradition for generations. The dates below trace documented public events and wider participation.</p><ol class="class-timeline">${history.map(event=>`<li><b>${event.year}</b><div><h3>${event.title}</h3><p>${event.place} · ${event.text}</p>${event.source?`<a href="${sources[event.source as keyof typeof sources].url}" target="_blank" rel="noopener">Source</a>`:''}</div></li>`).join('')}</ol>${resources}`
          :`<div class="class-causes" role="group" aria-label="How cultures blended in the United States">${cards('Causes',causeEffect.causes)}${cards('Traditions meet',causeEffect.blend)}${cards('Effects',causeEffect.effects)}</div>${folio('/academics/pamphlet-page-2.jpg','Inside brochure spread showing the timeline and cause-and-effect diagram')}${resources}`;
        view(['An invitation to remember','US timeline through 2021','How cultures blended'][side],content,
          {brochureStep:options.guided?side+1:undefined,previous:side?{label:'Previous',run:()=>{side--;renderBrochure();}}:undefined,
            next:side===2?finish:{label:side?'See causes and effects':'Open the brochure',run:()=>{side++;renderBrochure();}}});
      }
      renderBrochure();
      return;
    }

    if (station.id==='anatomy') {
      let tab=0;
      const sets=[
        { title:'Skeleton', text:'The skeleton supports the body, protects organs, and gives muscles levers to pull against.', art:skeletonSVG(), details:`<p>Follow the labels on the diagram or choose a bone to see its role.</p><label for="class-bone">Inspect a bone</label><select id="class-bone">${bones.map(({id,name})=>`<option value="${id}">${name}</option>`).join('')}</select><p id="class-bone-detail" role="status"></p>` },
        { title:'Joints and muscles', text:'Muscles pull on bones through tendons. Ligaments connect bone to bone and help stabilise joints.', art:skeletonSVG({labels:false,interactive:false}), details:`<div class="class-joints">${joints.map(({id,name,where,move})=>`<figure>${jointDiagram(id)}<figcaption><strong>${name}</strong><br>${where} · ${move}</figcaption></figure>`).join('')}</div>
          <h4>Bend and straighten the avatar’s elbow</h4><div class="class-muscles">
          <figure>${muscleDiagram(true)}<figcaption><strong>Bend</strong> · Biceps contracts; triceps relaxes.</figcaption></figure>
          <figure>${muscleDiagram(false)}<figcaption><strong>Straighten</strong> · Triceps contracts; biceps relaxes.</figcaption></figure></div>` },
      ];
      function renderAnatomy() {
        const current=sets[tab];
        view(current.title,`<div class="class-spread class-science-spread"><div class="class-skeleton">${current.art}</div><div class="class-prose"><h3>${current.title}</h3><p>${current.text}</p>${tab?'':current.details}</div></div>${tab?current.details:''}<div class="class-links"><a href="${sciencePoster}" target="_blank" rel="noopener">Open the group’s science poster</a>${print('poster','Print A3 poster')}</div>`,
          {previous:tab?{label:'Back to the skeleton',run:()=>{tab=0;renderAnatomy();}}:undefined,
            next:tab?finish:{label:'See how the joints move',run:()=>{tab=1;renderAnatomy();}}});
        const select=panel.querySelector<HTMLSelectElement>('#class-bone');
        if (select) {
          const highlight=(id:string)=>{
            const bone=bones.find(b=>b.id===id);
            if (!bone) return;
            select.value=id;
            panel.querySelector('#class-bone-detail')!.textContent=bone.role;
            panel.querySelectorAll<SVGElement>('[data-bone],[data-bone-label]').forEach(part=>
              part.classList.toggle('class-bone-selected',(part.dataset.bone??part.dataset.boneLabel)===id));
          };
          select.onchange=()=>highlight(select.value);
          panel.querySelector('.class-skeleton')!.addEventListener('click',event=>{
            const bone=(event.target as Element).closest<SVGElement>('[data-bone],[data-bone-label]');
            if (bone) highlight(bone.dataset.bone??bone.dataset.boneLabel??'');
          });
          highlight(select.value);
        }
      }
      renderAnatomy();
      return;
    }

    if(station.id==='chemistry'){
      view('How preservation slows decay',`<p>${embalming.note} ${embalming.why}</p>
        <figure class="class-figure">${preservationDiagram()}<figcaption>${embalming.chemistry}</figcaption></figure>
        <h3>Materials and their roles</h3>${definitions(embalming.materials)}
        <h3>What trained professionals consider</h3>${definitions(embalming.steps)}<p>${embalming.safety}</p>
        <div class="class-links">${pdf('science-poster.pdf','Biology and Chemistry poster')}${print('poster','Print A3 poster')}${pdf('research.pdf','Sources and research')}</div>`,{next:finish});
      return;
    }
    const specifics:Record<string,{ image:[string,string]; heading:string; pages:{ title:string;text:string }[]; links:string }> = {
      rhetoric:{
        image:['/academics/story-empty-frame.jpg','The empty frame that opens Lucía’s story'],
        heading:'The promotional film',
        pages:[
          {title:'Plan a 3–5 minute group promo',text:'Introduce all seven members and show each one on camera speaking. Include English. Each person describes the game and gives an opinion in at least three sentences in their assigned French or German.'},
          {title:'Four persuasive devices',text:'<b>Rhetorical question:</b> “What would you put in Lucía’s empty frame?” <b>Emotive language:</b> describe why Abuela Rosa’s laugh matters. <b>Evidence:</b> show two equations giving the same height at a domain gate. <b>Inclusive repetition:</b> “Together we walk, together we learn, together we remember.”'},
          {title:'Counterclaim and response',text:'A game could reduce a tradition to decoration. Our response is to explain the meaning of offerings, show that customs vary, and make it clear where the game is fictional.'},
          {title:'Film, review and submit',text:'Check that each student, language insert, persuasive device, and the response to the counterclaim can be heard. The group leader submits the final authorized video link in Google Classroom.'},
        ],
        links:pdf('video-script.pdf','Group recording script')+pdf('presentation.pdf','Class presentation'),
      },
      reflection:{
        image:['/academics/story-bicycle-home.jpg','The bicycle that helps Lucía choose the photograph'],
        heading:'Return to the empty frame',
        pages:[
          {title:'What did the team learn?',text:'Name one thing you changed after testing the game, one detail you learned about the celebration, and one improvement you would make with more time.'},
          {title:'Evidence to share with the class',text:'Show the story, brochure, measured road, language work, disc design, and science poster. The group still supplies its own recorded voices, filming, and personal reflections.'},
        ],
        links:pdf('reflection.pdf','Reflection prompts')+teacherDocuments,
      },
    };
    const item=specifics[station.id];
    if (!item) return;
    let page=0;
    function renderReview() {
      const current=item.pages[page];
      view(current.title,`<div class="class-spread">${folio(...item.image)}<div class="class-prose"><h3>${item.heading}</h3><p>${current.text}</p><div class="class-links">${item.links}</div></div></div>${station.id==='reflection'&&page===item.pages.length-1?handIn:''}`,
        {previous:page?{label:'Previous',run:()=>{page--;renderReview();}}:undefined,
          next:page===item.pages.length-1?finish:{label:'Continue reading',run:()=>{page++;renderReview();}}});
    }
    renderReview();
  }

  function summary(total:number, actions:{restart:()=>void;leave:()=>void;presentation:()=>void;film?:()=>void;exit?:()=>void}, copy:{intro?:string}={}) {
    leave=actions.leave;
    panel.className='';
    panel.innerHTML=`<div class="class-shell"><header class="class-header"><div><p class="class-subject">Class 10E</p><h2 id="classroom-title" tabindex="-1">Academic journey complete</h2></div></header>
      <div class="class-content"><p class="class-thanks"><strong>Thank you for walking the tour.</strong> <span lang="es">Gracias por recorrer el camino con nosotros.</span></p><p>${copy.intro??`You finished all ${total} project stops, including the full rally drive and both language interviews.`}</p><p><strong>Made by Class 10E · Group 2</strong></p><ul class="class-finale-credits">${groupRoster.map(student=>`<li>${student.name}</li>`).join('')}</ul>${handIn}<div class="class-links">${teacherDocuments}</div></div>
      <footer class="class-actions">${actions.film?'<button type="button" data-class-summary="film">View project video</button>':''}<button type="button" data-class-summary="restart">Start again</button><button type="button" data-class-summary="presentation">Open presentation guide</button>${actions.exit?'<button type="button" data-class-summary="exit">Exit the tour</button>':''}<button type="button" class="class-primary" data-class-summary="leave">Return to walking</button></footer></div>`;
    for (const [name, run] of Object.entries(actions)) {
      const button=panel.querySelector<HTMLButtonElement>(`[data-class-summary="${name}"]`);
      if (button&&run) button.onclick=run;
    }
    if (!panel.open) panel.showModal();
    panel.querySelector<HTMLElement>('#classroom-title')?.focus({preventScroll:true});
  }

  return {show,summary,close,get open(){return panel.open;}};
}
