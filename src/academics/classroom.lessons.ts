import { bones, causeEffect, cdSpec, embalming, frenchComic, germanComic, joints, sources, timeline } from './data.mjs';
import { mathEvidenceHTML } from './math-evidence.mjs';
import { routeFunctions, routeGraphSVG } from './route-graph.mjs';
import { jointDiagram, muscleDiagram, preservationDiagram, preservationMaterialsDiagram, preservationStepsDiagram } from './science-illustrations.mjs';
import { skeletonSVG } from './skeleton-svg.mjs';
import interviews from '../language-interviews.json';
import {classroomInterviewSources,classroomInterviewPoster,germanComicFilmSources,germanComicFilmPoster} from '../language-films.mjs';
import './classroom.css';
import './science-illustrations.css';

export type ClassroomStation = { id:string; stop:string; subject:string; title:string; speaker:string };
type LessonOptions = {
  reporter?:{name:string;lines:string[]};
  guided?: { number:number; total:number };
  physicalBook?: { turn:(delta:number)=>void; },
  done:()=>void;
  leave:()=>void;
  launchGame?:()=>void;
  launchRace?:()=>void;
  raceStatus?:string;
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
};

const countries = [
  { id:'de', label:'Deutsch', medium:'Interview mit Untertiteln' },
  { id:'fr', label:'Français', medium:'Captioned interview' },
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
const definitions=(rows:readonly (readonly string[])[])=>`<dl class="class-defs">${rows.map(([term,meaning])=>`<div><dt>${term}</dt><dd>${meaning}</dd></div>`).join('')}</dl>`;
const handIn = `<section class="class-hand-in"><h3>School hand-in</h3><p>Tour progress saves on this device; it is not proof of a school submission. Submit work in the assigned Google Classroom activities.</p>
 <ul><li>The group leader coordinates the digital files, links, printed brochure, Task Sheet 2 and graph, and the group’s recorded deliverables.</li>
 <li>Each student submits their own language video and science reflection in the assigned Google Classroom activities.</li></ul></section>`;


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
      panel.innerHTML=`<div class="class-shell">
        <header class="class-header">
          <div><p class="class-subject">${station.subject} ${counter}</p><h2 id="classroom-title" tabindex="-1">${title}</h2></div>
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
      (panel.querySelector<HTMLElement>(controls.focus??'#classroom-title')??panel.querySelector<HTMLElement>('#classroom-title'))?.focus({preventScroll:true});
    }

    if (station.id==='story') {
      view('The group film',`<p class="class-intro">Show how the game teaches remembrance. Use four persuasive techniques, answer a counterclaim with evidence, and show all seven group members.</p><p role="status">The finished group film is not supplied yet. The cinema can play your local copy once the edit is ready.</p><div class="class-links">${pdf('video-script.pdf','Group film script and filming checklist')}</div>`,{next:finish});
      return;
    }

    if (station.id==='production') {
      const sara=options.reporter;
      const meetSara=sara?`<details class="class-resource class-reporter"><summary>Meet ${sara.name}, your French reporter</summary><p lang="fr">${sara.lines[0]}</p><p>${sara.lines[1]}</p></details>`:'';
      const seen=new Set<Language>();
      let comicPage=0;
      function chooseLanguage(focus?:Language|'comic'|'french-comic'|'comic-film') {
        view(station.title,`<p class="class-intro">The school asks for two animated TV interviews: a journalist and a tourist who travelled to Mexico. Choose a language to watch its interview or read the matching script.</p>
          ${meetSara}<div class="class-language-choices">${countries.map(({ id,label,medium })=>`
            <button type="button" data-class-lang="${id}" class="class-language-card">
              <span class="class-language-mark" aria-hidden="true">${id.toUpperCase()}</span>
              <span><small>${medium}${seen.has(id)?' · Reviewed':''}</small><strong lang="${id}">${label}</strong></span>
            </button>`).join('')}</div>
          <div class="class-links">
            <button class="class-secondary" type="button" data-class-lang="french-comic">Read the French comic</button>
            <button class="class-secondary" type="button" data-class-lang="comic">Read the German comic</button>
            <button class="class-secondary" type="button" data-class-lang="comic-film">Watch the German comic film</button>
          </div>
          <details class="class-resource"><summary>What students still record and submit</summary>
          <h3>Step 4 · Animated French and German interviews</h3><p>Each finished animation needs the complete journalist–tourist dialogue spoken in its language, audible from beginning to end, with matching captions. The German comic is a companion resource and does not replace the animated interview.</p>
          <h3>Step 7 · Group YouTube promo</h3><p>Record 3–5 minutes with all seven students appearing and speaking. Include English and at least three French or German sentences per member, four persuasive techniques, and a counterclaim with a reasoned refutation.</p><div class="class-links"><a href="/project/video-script.pdf" target="_blank" rel="noopener">Generic group script</a><a href="/project/group-recording-pack.pdf" target="_blank" rel="noopener">Named group recording pack</a></div>
          <h3>Step 8 · Individual language video</h3><p>Each student records their own assigned-language video on camera, explains how families celebrate in Mexico, mentions ofrendas, marigolds and decorated skulls, gives an opinion, and submits it through the assigned Classroom activity.</p>
          <h3>Step 10 · Individual science reflection</h3><p>Answer the official questions from Google Classroom. The PDF deck does not include their exact wording.</p></details>`,
          {media:true,focus:focus?`[data-class-lang="${focus}"]`:undefined,
            next:options.guided?{...finish,disabled:seen.size<2}:undefined});
        for(const {id} of countries) panel.querySelector<HTMLButtonElement>(`[data-class-lang="${id}"]`)!.onclick=()=>showFilm(id);
        panel.querySelector<HTMLButtonElement>('[data-class-lang="comic"]')!.onclick=()=>{comicPage=0;showComic();};
        panel.querySelector<HTMLButtonElement>('[data-class-lang="french-comic"]')!.onclick=()=>{
          view(frenchComic.title,`<figure class="class-figure">${folio(frenchComic.image,frenchComic.alt)}<figcaption>${frenchComic.credit}</figcaption></figure><div class="class-links">${pdf('french-interview.pdf','French interview script and supporting materials')}</div>`,
            {media:true,previous:{label:'Back to languages',run:()=>chooseLanguage('french-comic')}});
        };
        panel.querySelector<HTMLButtonElement>('[data-class-lang="comic-film"]')!.onclick=()=>showComicFilm(()=>chooseLanguage('comic-film'));
      }
      function showFilm(id:Language) {
        const film=interviews[id],language=id==='fr'?'French':'German';
        view(film.title,`<div class="class-spread class-film-spread"><div>
          <video class="class-film" controls playsinline preload="none" poster="${classroomInterviewPoster(id)}" aria-label="${language} reporter and tourist interview">${classroomInterviewSources(id)}</video>
          <p class="class-voice-badge">${id==='de'?'Interview mit Untertiteln':'Classroom edition · Timed captions'}</p>
          </div><div class="class-prose"><h3>${id==='de'?'Vollständiges Interview':'Complete written interview'}</h3><p>${id==='de'?'Lies den Dialog und seine englische Übersetzung.':'Read the dialogue and its English translation.'}</p>
          <details class="class-resource" id="class-${id==='fr'?'french':'german'}-transcript"><summary>${id==='de'?'Vollständiges Skript mit Übersetzung lesen':'Read the full interview script and translation'}</summary>
          <ol class="class-transcript">${film.turns.map(turn=>`<li><b>${turn.role==='reporter'?film.reporter:film.tourist}</b><span lang="${id}">${turn.text}</span><small>${turn.translation}</small></li>`).join('')}</ol></details>
          ${pdf(`${language.toLowerCase()}-interview.pdf`,id==='de'?'Deutsches Skript und Begleitmaterial':'French script and supporting materials')}</div></div>`,
        {media:true,previous:{label:'Back to languages',run:()=>chooseLanguage(id)},
          next:{label:`Mark ${language} reviewed`,run:()=>{seen.add(id);chooseLanguage(id);},disabled:!seen.has(id)}});
        const player=panel.querySelector<HTMLVideoElement>('.class-film');
        if(player){player.defaultMuted=false;player.muted=false;player.volume=1;}
        const nextButton=panel.querySelector<HTMLButtonElement>('[data-lesson-action="next"]')!;
        const reviewed=()=>{nextButton.disabled=false;};
        panel.querySelectorAll('video').forEach(video=>video.addEventListener('ended',reviewed,{once:true}));
        panel.querySelector<HTMLDetailsElement>(`#class-${id==='fr'?'french':'german'}-transcript`)!
          .addEventListener('toggle',event=>{if((event.target as HTMLDetailsElement).open)reviewed();});
      }
      function showComicFilm(back:()=>void) {
        view(germanComic.title,`<div class="class-film-spread"><video class="class-film" controls playsinline preload="none" poster="${germanComicFilmPoster}" aria-label="German comic bonus film">${germanComicFilmSources()}</video><p>German dialogue with captions built into the film.</p></div>`,
          {media:true,previous:{label:'Back',run:back}});
      }
      function showComic() {
        const rows=[[76,293],[369,308],[677,285],[962,318]];
        const [top,height]=rows[Math.floor(comicPage/2)];
        const panelData=germanComic.panels[comicPage];
        const descriptions=[
          'Malek greets Karim in a colourful Mexican plaza and asks for an interview.',
          'Karim holds a lemon while Malek wonders who it is for.',
          'Karim places a lemon beside a photograph on Diego’s family altar.',
          'Karim remembers Diego’s grandmother drinking lemon tea and singing while cooking.',
          'The friends laugh and share pan de muerto in front of the ofrenda.',
          'Malek tastes the sweet bread and asks for another piece.',
          'Malek switches off his microphone and sings while Karim laughs.',
          'The friends wave goodbye beneath the papel picado in the plaza.',
        ];
        const vocabulary=[
          [['Bericht','report'],['kurz Zeit','a moment'],['das Fest','the festival']],
          [['die Zitrone','the lemon'],['die Oma','the grandmother'],['für','for']],
          [['die Familie','the family'],['das Foto','the photograph'],['der Altar','the altar']],
          [['jeden Abend','every evening'],['getrunken','drank'],['gesungen','sang']],
          [['das Brot','the bread'],['süß','sweet'],['probieren','to try']],
          [['lecker','delicious'],['noch ein Stück','another piece'],['singen','to sing']],
          [['das Mikrofon','the microphone'],['ausmachen','to switch off'],['Wie war ich?','How was I?']],
          [['Danke','thank you'],['Viel Spaß','have fun'],['Tschüss','goodbye']],
        ];
        const words=vocabulary[comicPage];
        const englishVisible=false;
        view(germanComic.title,`<p class="class-folio class-comic-intro">${germanComic.subtitle} · ${germanComic.authors}</p>
          <div class="class-comic-reader">
            <figure class="class-comic-figure"><div class="class-comic-crop" style="aspect-ratio:426.5/${height};--comic-x:${comicPage%2?-50:0}%;--comic-offset:${-100*top/1280}%">
              <img src="${germanComic.image}" alt="Panel ${panelData.panel}: ${descriptions[comicPage]}" width="853" height="1280" decoding="async">
            </div><figcaption>Panel ${panelData.panel} of ${germanComic.panels.length}</figcaption></figure>
            <section class="class-comic-study" aria-label="Panel ${panelData.panel} study">
              <div class="class-comic-toolbar">
                <button type="button" class="class-comic-tool" data-comic-english aria-pressed="${englishVisible}">Show English</button>
                <button type="button" class="class-comic-tool" data-comic-film>Watch the German comic film</button>
              </div>
              ${panelData.stage?`<p class="class-comic-stage"><em lang="de">${panelData.stage}</em><small class="class-comic-translation" lang="en" hidden>${panelData.stageEn}</small></p>`:''}
              <ol class="class-transcript class-comic-lines" start="${panelData.panel}"><li>${panelData.lines.map(line=>`<div class="class-comic-line"><b>${line.speaker}</b><span lang="de">${line.de}</span><small class="class-comic-translation" lang="en" hidden>${line.en}</small></div>`).join('')}</li></ol>
              <h3 class="class-comic-vocab-title">Words to notice</h3>
              <div class="class-comic-vocabulary" aria-label="German vocabulary">${words.map(([de,en],index)=>`<button type="button" class="class-comic-word" data-comic-word="${index}" aria-expanded="false"><span lang="de">${de}</span></button>`).join('')}</div>
              <p class="class-comic-definition" role="status" aria-live="polite" hidden></p>
              <nav class="class-comic-pages" aria-label="Choose a comic panel">${germanComic.panels.map((item,index)=>`<button type="button" data-comic-page="${index}" aria-label="Go to panel ${item.panel}"${index===comicPage?' aria-current="page"':''}>${item.panel}</button>`).join('')}</nav>
              <p class="class-comic-page-status" role="status">Page ${comicPage+1} of ${germanComic.panels.length}</p>
              ${pdf('german-interview.pdf','Download the print comic and full script')}
            </section>
          </div>`,
          {media:true,
            previous:{label:comicPage?'Previous panel':'Back to languages',run:()=>{if(comicPage){comicPage--;showComic();}else chooseLanguage('comic');}},
            next:comicPage===germanComic.panels.length-1?{label:'Back to languages',run:()=>chooseLanguage('comic')}:{label:'Next panel',run:()=>{comicPage++;showComic();}}});
        panel.querySelector<HTMLButtonElement>('[data-comic-english]')!.onclick=event=>{
          const button=event.currentTarget as HTMLButtonElement;
          const visible=button.getAttribute('aria-pressed')!=='true';
          button.setAttribute('aria-pressed',String(visible));
          button.textContent=visible?'Hide English':'Show English';
          panel.querySelectorAll<HTMLElement>('.class-comic-translation').forEach(translation=>translation.hidden=!visible);
        };
        panel.querySelector<HTMLButtonElement>('[data-comic-film]')!.onclick=()=>showComicFilm(showComic);
        panel.querySelectorAll<HTMLButtonElement>('[data-comic-page]').forEach(button=>button.onclick=()=>{
          comicPage=Number(button.dataset.comicPage);
          showComic();
        });
        panel.querySelectorAll<HTMLButtonElement>('[data-comic-word]').forEach(button=>button.onclick=()=>{
          panel.querySelectorAll<HTMLButtonElement>('[data-comic-word]').forEach(word=>word.setAttribute('aria-expanded','false'));
          button.setAttribute('aria-expanded','true');
          const word=words[Number(button.dataset.comicWord)];
          const definition=panel.querySelector<HTMLElement>('.class-comic-definition')!;
          definition.textContent=`${word[0]} · ${word[1]}`;
          definition.hidden=false;
        });
      }
      chooseLanguage();
      return;
    }

    if (station.id==='math') {
      view(station.title,`<p class="class-intro">Step 2 develops three parabolas and three straight lines, with equations, domains, working and one combined graph. In The Last Lantern Run, drive the same six-piece bridge and answer a checkpoint question for each function.</p>
        ${options.raceStatus?`<p role="status">${options.raceStatus}</p>`:''}
        <div class="class-links">${pdf('math-print-packet.pdf','Open the printable Task Sheet 2 packet: worksheet grid, graph and working')}${pdf('car-road-math.pdf','Open the close-up jump and road measurements')}</div>
        <div class="class-graph">${routeGraphSVG()}</div>
        <table class="class-table"><caption>Three straight lines and three parabolas</caption><thead><tr><th scope="col">Piece</th><th scope="col">Equation</th><th scope="col">a (quadratics)</th><th scope="col">Restricted domain</th></tr></thead><tbody>${routeFunctions.map(f=>`<tr>
        <th scope="row">${f.id} · ${f.kind==='line'?'Line':'Parabola'}</th><td>${f.equation}</td><td>${f.kind==='parabola'?f.expanded?.match(/a = (−?[0-9.]+)/)?.[1]:'—'}</td><td>${f.domain}</td></tr>`).join('')}</tbody></table>
        ${!options.launchRace?'<div class="class-links"><a href="/?dde=race" target="_blank" rel="noopener">Open The Last Lantern Run in a separate tab</a></div>':''}
        ${mathEvidenceHTML()}`,
        {previous:options.guided&&options.launchRace?{label:'Continue without racing',run:options.done}:undefined,
         auxiliary:options.launchGame?{label:'Open DDE 6 console',run:options.launchGame}:undefined,
         next:options.launchRace?{label:'Play The Last Lantern Run',run:options.launchRace}:finish});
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
          {previous:side?{label:'Previous',run:()=>{side--;renderBrochure();}}:undefined,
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
        <h3>Illustrated materials</h3><figure class="class-figure">${preservationMaterialsDiagram()}<figcaption>Examples of material roles in some professional formulations; exact products differ.</figcaption></figure>${definitions(embalming.materials)}
        <h3>Illustrated professional overview</h3><figure class="class-figure">${preservationStepsDiagram()}<figcaption>This is a high-level school explanation, not a procedure to copy.</figcaption></figure>${definitions(embalming.steps)}<p>${embalming.safety}</p>
        <div class="class-links">${pdf('science-poster.pdf','Biology and Chemistry poster')}${print('poster','Print A3 poster')}${pdf('research.pdf','Task Sheet 1 research reference')}${pdf('sources.pdf','Full source register')}</div>`,{next:finish});
      return;
    }
    const specifics:Record<string,{ image:[string,string]; heading:string; pages:{ title:string;text:string }[]; links:string }> = {
      rhetoric:{
        image:['/academics/story-empty-frame.jpg','The empty frame that opens Lucía’s story'],
        heading:'The promotional film',
        pages:[
          {title:'Plan a 3–5 minute group promo',text:'Introduce all seven members and show each one on camera speaking. Use English. Each person describes the game and gives an opinion in at least three sentences in their assigned French or German.'},
          {title:'Four persuasive devices',text:'<b>Rhetorical question:</b> “What would you put in Lucía’s empty frame?” <b>Emotive language:</b> describe why Abuela Rosa’s laugh matters. <b>Evidence:</b> show two equations giving the same height at a bridge join. <b>Inclusive repetition:</b> “Together we walk, together we learn, together we remember.”'},
          {title:'Counterclaim and response',text:'A game could reduce a tradition to decoration. Our response is to explain the meaning of offerings, show that customs vary, and make it clear where the game is fictional.'},
          {title:'Film, review and submit',text:'Show how the six functions form the bridge, then explain what the game teaches about remembrance. Check that each student, language insert, persuasive device, and the response to the counterclaim can be heard. The group leader submits the final authorized video link in Google Classroom.'},
        ],
        links:pdf('video-script.pdf','Group recording script'),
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

  function summary(total:number, actions:{restart:()=>void;leave:()=>void;presentation:()=>void}) {
    leave=actions.leave;
    panel.className='';
    panel.innerHTML=`<div class="class-shell"><header class="class-header"><div><p class="class-subject">Class 10E</p><h2 id="classroom-title" tabindex="-1">Academic journey complete</h2></div></header>
      <div class="class-content"><p>You finished all ${total} Academic Tour stops. Revisit the exhibits or open the project documents for the files you need to hand in.</p>${handIn}<div class="class-links">${teacherDocuments}</div></div>
      <footer class="class-actions"><button type="button" data-class-summary="restart">Start again</button><button type="button" data-class-summary="presentation">Open presentation guide</button><button type="button" class="class-primary" data-class-summary="leave">Return to walking</button></footer></div>`;
    for (const [name, run] of Object.entries(actions)) panel.querySelector<HTMLButtonElement>(`[data-class-summary="${name}"]`)!.onclick=run;
    if (!panel.open) panel.showModal();
    panel.querySelector<HTMLElement>('#classroom-title')?.focus({preventScroll:true});
  }

  return {show,summary,close,get open(){return panel.open;}};
}
