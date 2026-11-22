import { bones, germanComic, groupRoster, joints } from './data.mjs';
import { exhibitById } from '../world-learning-data.mjs';
import { storyParts, storyTitle } from '../story-pages.mjs';
import { skeletonSVG } from './skeleton-svg.mjs';
import { ddeDiscArtwork, ddeDiscProject } from '../dde-disc-assets';
import interviews from '../language-interviews.json';
import './classroom.css';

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
};

const countries = [
  { id:'de', label:'Deutsch', medium:'Comic', title:germanComic.title,
    people:groupRoster.filter(person=>person.language==='German').map(person=>person.name).join(' & ') },
  { id:'fr', label:'Français', medium:'Animated interview', title:'Reportage au Mexique',
    people:groupRoster.filter(person=>person.language==='French').map(person=>person.name).join(', ') },
] as const;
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
        view(part?.chapter??storyTitle,content,{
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
      const seen=new Set<'fr'|'de'>();
      let comicPage=0;
      function chooseLanguage(focus?:'fr'|'de') {
        view(station.title,`<p class="class-intro">Choose a language. After the film or comic, come back here for the other story.</p>
          <div class="class-language-choices">${countries.map(({ id,label,medium,title,people })=>`
            <button type="button" data-class-lang="${id}" class="class-language-card">
              ${folio(id==='de'?germanComic.image:'/project/interviews/fr.jpg', '')}
              <span><small>${medium}${seen.has(id)?' · Reviewed':''}</small><strong>${label}</strong><span>${title}</span><small>${people}</small></span>
            </button>`).join('')}</div>`,
          {media:true,focus:focus?`[data-class-lang="${focus}"]`:undefined,
            next:options.guided?{...finish,disabled:seen.size<2}:undefined});
        panel.querySelector<HTMLButtonElement>('[data-class-lang="de"]')!.onclick=showComic;
        panel.querySelector<HTMLButtonElement>('[data-class-lang="fr"]')!.onclick=showFrench;
      }
      function reviewed(id:'de'|'fr') { seen.add(id); chooseLanguage(id); }
      function showFrench() {
        const film=interviews.fr;
        view(film.title,`<div class="class-spread class-film-spread"><div>
          <video class="class-film" controls playsinline preload="none" poster="/project/interviews/fr.jpg">
            <source src="/project/interviews/fr.mp4" type="video/mp4"><track kind="captions" src="/project/interviews/fr.vtt" srclang="fr" label="Français" default>
          </video><p class="class-folio">This copy has French captions. The group supplies its own voices.</p>
          </div><div class="class-prose"><h3>Le journaliste et le touriste</h3><p>Look for the offerings the tourist describes and their advice about permission and respect.</p>
          <details id="class-french-transcript"><summary>Read the full interview &amp; translation</summary>
          <ol class="class-transcript">${film.turns.map(turn=>`<li><b>${turn.role==='reporter'?film.reporter:film.tourist}</b><span lang="fr">${turn.text}</span><small>${turn.translation}</small></li>`).join('')}</ol></details>
          ${pdf('french-interview.pdf','French script and storyboard')}</div></div>`,
        {media:true,previous:{label:'Back to languages',run:()=>chooseLanguage('fr')},
          next:{label:'Mark French reviewed',run:()=>reviewed('fr'),disabled:!seen.has('fr')}});
        const reviewing=()=>{panel.querySelector<HTMLButtonElement>('[data-lesson-action="next"]')!.disabled=false;};
        panel.querySelector('video')!.addEventListener('ended',reviewing,{once:true});
        panel.querySelector('details')!.addEventListener('toggle',event=>{if((event.target as HTMLDetailsElement).open)reviewing();});
      }
      function showComic() {
        const rows=[[76,293],[369,308],[677,285],[962,318]];
        const [top,height]=rows[comicPage];
        const pair=germanComic.panels.slice(comicPage*2,comicPage*2+2);
        view(germanComic.title,`<div class="class-spread class-comic-spread">
          <figure><div class="class-comic-crop" style="aspect-ratio:853/${height};--comic-offset:${-100*top/1280}%">
            <img src="${germanComic.image}" alt="Original comic, panels ${pair[0].panel} and ${pair[1].panel}" width="853" height="1280" decoding="async">
          </div><figcaption>Page ${comicPage+1} of ${rows.length} · ${germanComic.authors}</figcaption></figure>
          <div class="class-prose"><h3>Dialogue</h3><ol class="class-transcript" start="${pair[0].panel}">${pair.map(panel=>`<li>${panel.stage?`<em lang="de">${panel.stage}</em>`:''}
             ${panel.lines.map(line=>`<b>${line.speaker}</b><span lang="de">${line.de}</span><small>${line.en}</small>`).join('')}</li>`).join('')}</ol>
          ${comicPage===rows.length-1?`<details><summary>German animation and script</summary><video class="class-film" controls playsinline preload="none" poster="/project/interviews/de.jpg"><source src="/project/interviews/de.mp4" type="video/mp4"><track kind="captions" src="/project/interviews/de.vtt" srclang="de" label="Deutsch" default></video>${pdf('german-interview.pdf','German comic and full script')}</details>`:''}
          </div></div>`,
          {media:true,previous:{label:comicPage?'Previous comic page':'Back to languages',run:()=>{if(comicPage){comicPage--;showComic();}else chooseLanguage('de');}},
            auxiliary:comicPage?{label:'Back to languages',run:()=>chooseLanguage('de')}:undefined,
            next:comicPage===rows.length-1?{label:'Mark German reviewed',run:()=>reviewed('de')}:{label:'Next comic page',run:()=>{comicPage++;showComic();}}});
      }
      chooseLanguage();
      return;
    }

    if (station.id==='math') {
      view(station.title,`<div class="class-spread">
        ${ddeDiscArtwork?folio(ddeDiscArtwork,'The Day of the Dead game disc') : folio('/project/ps5-cover.png','The Day of the Dead game case')}
        <div class="class-prose"><h3>DDE 6 · Bridge test drive</h3>
        <p>Drive from 0 to 24 metres. The car follows three straight slopes and three parabolic hills. Compare the height on screen with the graph as you cross each join.</p>
        <p>${options.guided?'Finish the full drive to unlock the next stop.':'Play the game or review the equations whenever you like.'}</p>
        <div class="class-links">${pdf('math.pdf','Task Sheet 2 equations')}${pdf('car-road-math.pdf','Jump and road measurements')}</div></div>
      </div>`,{next:options.launchGame?{label:'Open DDE 6',run:options.launchGame}:undefined});
      return;
    }

    if (station.id==='design') {
      let side=0;
      function renderDesign() {
        const front=side===0;
        const art=front?(ddeDiscArtwork??'/project/cd-front.png'):'/project/cd-back.png';
        view(front?'Inspect the disc artwork':'Read the back of the case',`<div class="class-spread">${folio(art,front?'The group’s game disc with a lantern-lit city, marigolds and white PS5 band':'The group’s back-cover artwork and game summary')}
          <div class="class-prose"><h3>${front?'GIMP layers, colour and transparency':'Synopsis, identification and print layout'}</h3>
          <p>${front?'The editable disc is a 1417 × 1417 pixel composition. Marigold orange against the deep blue makes the title stand out. The outside and center are transparent so the artwork follows the shape of the disc.':'The back cover gives the player the premise, artwork, and project credits. It is laid out as a separate inlay for printing.'}</p>
          <div class="class-links">${ddeDiscProject?`<a href="${ddeDiscProject}" download="PS5_Disc_The_Day_of_the_Dead.xcf">Download editable GIMP project</a>`:''}${pdf('cd-proof.pdf','Full front and back cover proof')}</div></div></div>`,
          {previous:front?undefined:{label:'Back to disc',run:()=>{side=0;renderDesign();}},
            next:front?{label:'See the back cover',run:()=>{side=1;renderDesign();}}:finish});
      }
      renderDesign();
      return;
    }

    if (station.id==='culture') {
      let side=0;
      function renderBrochure() {
        view(side?'How traditions travel':'An invitation to remember',`<div class="class-spread">${folio(`/academics/pamphlet-page-${side+1}.jpg`,side?'Inside of the group brochure, with a timeline and cause-and-effect diagram':'Outside of the group’s three-panel festival brochure')}
          <div class="class-prose"><h3>${side?'A US timeline through 2021':'Social Studies · The group’s travel brochure'}</h3>
           ${side?`<p>Early public arts events in Los Angeles and San Francisco took place in 1972. The brochure traces how migration, community art and media helped reshape public celebrations through 2021.</p><p>The cause-and-effect diagram links family traditions, migration and community spaces to local forms of public remembrance.</p>`:'<p>Start with the group’s travel invitation. The brochure introduces ofrendas and family remembrance, then follows the celebration across the border.</p>'}
           ${pdf('brochure.pdf','Open the full-size brochure')}</div></div>`,
          {previous:side?{label:'Outside spread',run:()=>{side=0;renderBrochure();}}:undefined,
            next:side?finish:{label:'Open the brochure',run:()=>{side=1;renderBrochure();}}});
      }
      renderBrochure();
      return;
    }

    if (station.id==='anatomy') {
      let tab=0;
      const sets=[
        { title:'Skeleton', text:'The skeleton supports the body, protects organs, and gives muscles levers to pull against.', art:skeletonSVG(), details:`<p>Follow the labels on the diagram or choose a bone to see its role.</p><label for="class-bone">Inspect a bone</label><select id="class-bone">${bones.map(({id,name})=>`<option value="${id}">${name}</option>`).join('')}</select><p id="class-bone-detail" role="status"></p>` },
        { title:'Joints and muscles', text:'Muscles pull on bones through tendons. Ligaments connect bone to bone and help stabilise joints.', art:folio('/academics/key-art.jpg','Illustrated characters from the group’s game'), details:`<dl>${joints.map(({name,where,move})=>`<dt>${name}</dt><dd>${where} · ${move}</dd>`).join('')}</dl>` },
      ];
      function renderAnatomy() {
        const current=sets[tab];
        view(current.title,`<div class="class-spread class-science-spread"><div class="class-skeleton">${current.art}</div><div class="class-prose"><h3>${current.title}</h3><p>${current.text}</p>${current.details}<a href="${sciencePoster}" target="_blank" rel="noopener">Open the group’s science poster</a></div></div>`,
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

    const specifics:Record<string,{ image:[string,string]; heading:string; pages:{ title:string;text:string }[]; links:string }> = {
      chemistry:{
        image:['/academics/ofrenda.jpg','Candles and offerings arranged on an altar'],
        heading:'Chemistry · Materials and preservation',
        pages:exhibitById('chemistry')!.pages.slice(2,5),
        links:pdf('science-poster.pdf','Biology and Chemistry poster')+pdf('research.pdf','Sources and research'),
      },
      rhetoric:{
        image:['/academics/story-empty-frame.jpg','The empty frame that opens Lucía’s story'],
        heading:'The promotional film',
        pages:[
          {title:'Hook the audience',text:'“If you had one frame and a whole lifetime of memories, what would you put in it?” Then use emotion, shared language, and measurable evidence to explain the game.'},
          {title:'Counterclaim and response',text:'A game could reduce a tradition to decoration. Our response is to explain the meaning of offerings, show that customs vary, and make it clear where the game is fictional.'},
          {title:'Arabic presentation lines',text:'<span lang="ar" dir="rtl">في لعبتنا نتعرّف على تقاليد يوم الموتى في المكسيك. نصمّم طريقًا من ست دوالّ، ونروي قصةً عن الذكريات والعائلة.</span>'},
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
      view(current.title,`<div class="class-spread">${folio(...item.image)}<div class="class-prose"><h3>${item.heading}</h3><p>${current.text}</p><div class="class-links">${item.links}</div></div></div>`,
        {previous:page?{label:'Previous',run:()=>{page--;renderReview();}}:undefined,
          next:page===item.pages.length-1?finish:{label:'Continue reading',run:()=>{page++;renderReview();}}});
    }
    renderReview();
  }

  function summary(total:number, actions:{restart:()=>void;leave:()=>void;presentation:()=>void}) {
    leave=actions.leave;
    panel.className='';
    panel.innerHTML=`<div class="class-shell"><header class="class-header"><div><p class="class-subject">Class 10E</p><h2 id="classroom-title" tabindex="-1">Academic journey complete</h2></div></header>
      <div class="class-content"><p>You finished all ${total} project stops, including the full DDE 6 bridge drive and both language stories.</p><div class="class-links">${teacherDocuments}</div></div>
      <footer class="class-actions"><button type="button" data-class-summary="restart">Start again</button><button type="button" data-class-summary="presentation">Open presentation guide</button><button type="button" class="class-primary" data-class-summary="leave">Return to walking</button></footer></div>`;
    for (const [name, run] of Object.entries(actions)) panel.querySelector<HTMLButtonElement>(`[data-class-summary="${name}"]`)!.onclick=run;
    if (!panel.open) panel.showModal();
    panel.querySelector<HTMLElement>('#classroom-title')?.focus({preventScroll:true});
  }

  return {show,summary,close,get open(){return panel.open;}};
}
