export type Ui2Mode='academic-tour'|'free-roam'|'data-files';
export type Ui2Screen='chooser'|'archive'|'loading'|'hud';
export type Ui2HudAction={
  type:'previous'|'next'|'guide'|'motion'|'music'|'quality';
  value?:boolean|string;
};
export type Ui2Hooks={
  onModeSelect?:(mode:Ui2Mode)=>void;
  onMenuNavigate?:(destination:'chooser'|'archive'|'academic-tour'|'free-roam')=>void;
  onArchiveQuery?:(query:string,subject:string)=>void;
  onArchiveItem?:(id:string)=>void;
  onHudAction?:(action:Ui2HudAction)=>void;
  onScreenChange?:(screen:Ui2Screen)=>void;
};
export type Ui2Controller={
  root:HTMLElement;
  setScreen:(screen:Ui2Screen)=>void;
  setLoadingProgress:(value:number,label?:string)=>void;
  setHudPlace:(index:number)=>void;
  dispose:()=>void;
};

type ArchiveItem={id:string;title:string;subject:string;kind:string;description:string;meta:string;accent:'marigold'|'teal'|'rose'|'plum'};

const archiveItems:ArchiveItem[]=[
  {id:'route-maps',title:'Route maps & bridge profile',subject:'Mathematics',kind:'PDF',description:'Six connected functions, a measured route, and the bridge elevation.',meta:'8 pages · classroom copy',accent:'marigold'},
  {id:'field-notes',title:'Field notes of remembrance',subject:'Social Studies',kind:'DOC',description:'A research digest on family altars, public gatherings, and shared memory.',meta:'12 pages · annotated',accent:'teal'},
  {id:'language-scenes',title:'Language scene boards',subject:'Languages',kind:'PDF',description:'Interview prompts, scene order, and bilingual production notes.',meta:'6 pages · two tracks',accent:'rose'},
  {id:'science-plates',title:'Science poster plates',subject:'Biology & Chemistry',kind:'IMG',description:'Anatomy, joints, preservation, and materials used for an offering table.',meta:'4 plates · print ready',accent:'teal'},
  {id:'cover-art',title:'Cover artwork & layouts',subject:'ICT',kind:'ART',description:'A small collection of cover studies, inlays, and print measurements.',meta:'9 images · source files',accent:'plum'},
  {id:'story-outline',title:'Story outline & journey beats',subject:'English',kind:'PDF',description:'Character, setting, turning point, and the route through the story.',meta:'5 pages · reading copy',accent:'rose'},
  {id:'sound-cues',title:'Sound cue notebook',subject:'Music',kind:'TXT',description:'A cue sheet for the walk, the plaza, and quiet moments of reflection.',meta:'3 pages · production notes',accent:'marigold'},
  {id:'presentation-pack',title:'Presentation pack',subject:'All subjects',kind:'ZIP',description:'A tidy hand-off set for the class presentation and final review.',meta:'12 items · archive set',accent:'plum'},
];
const archiveSubjects=['All files','Mathematics','Social Studies','Languages','Biology & Chemistry','ICT','English','Music','All subjects'];
const modeInfo:[Ui2Mode,string,string,string][]=[
  ['academic-tour','Academic Tour','A guided route through the project, one story stop at a time.','01'],
  ['free-roam','Free Roam','Wander between rooms, exhibits, and the worlds beyond.','02'],
  ['data-files','Data / Files','Browse the project archive without loading the 3D town.','03'],
];
const routePlaces=[
  {title:'The first light',subtitle:'An open doorway, a family story, and the start of the walk.'},
  {title:'A table of offerings',subtitle:'Small objects carry memories further than words.'},
  {title:'The marigold crossing',subtitle:'Follow the petals toward another world.'},
  {title:'The neighborhood remembers',subtitle:'Every window is a place for a story to return.'},
];
const flagColors=['r35-flag-rust','r35-flag-ochre','r35-flag-teal','r35-flag-plum','r35-flag-rose','r35-flag-cream','r35-flag-rust','r35-flag-teal','r35-flag-ochre','r35-flag-plum','r35-flag-rose','r35-flag-cream'];
const flowerSvg=(className='r35-flower')=>`<svg class="${className}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g class="r35-flower-petals">${Array.from({length:10},(_,i)=>`<ellipse cx="50" cy="23" rx="8" ry="18" transform="rotate(${i*36} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="12" class="r35-flower-core"/><circle cx="50" cy="50" r="4" class="r35-flower-seed"/></svg>`;
const icon=(name:'arrow'|'back'|'menu'|'close'|'search'|'pin'|'book'|'volume'|'sun'|'play'|'check'|'file'|'grid'|'spark')=>{
  const paths:Record<typeof name,string>={
    arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
    search:'<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.5 4.5"/>',
    pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.2"/>',
    book:'<path d="M4 5.5c3.7-.8 6-.3 8 1.4 2-1.7 4.3-2.2 8-1.4v13c-3.7-.8-6-.3-8 1.4-2-1.7-4.3-2.2-8-1.4Z"/><path d="M12 7v13"/>',
    volume:'<path d="M4 10v4h3l5 4V6l-5 4Z"/><path d="M16 9a5 5 0 0 1 0 6m2-8a8 8 0 0 1 0 10"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    play:'<path d="m8 5 11 7-11 7Z"/>',check:'<path d="m5 12 4 4L19 6"/>',
    file:'<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v6h5M9 13h7M9 17h7"/>',
    grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    spark:'<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
};
const paperFlags=()=>flagColors.map((color,index)=>`<span class="r35-paper-flag ${color}" style="--flag-index:${index}" aria-hidden="true"><i></i></span>`).join('');

function townIllustration(className='r35-town-illustration'){
  return `<svg class="${className}" viewBox="0 0 640 390" role="img" aria-label="Illustrated remembrance street with cut-paper garlands and marigolds" focusable="false">
   <defs><linearGradient id="r35-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9e7c4"/><stop offset="1" stop-color="#eabf82"/></linearGradient><linearGradient id="r35-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6724e"/><stop offset="1" stop-color="#79384a"/></linearGradient></defs>
   <rect x="18" y="18" width="604" height="354" rx="26" fill="url(#r35-sky)"/>
   <circle cx="498" cy="98" r="54" fill="#f5bd55" opacity=".82"/>
   <path d="M18 254 110 172l75 65 88-98 95 105 79-69 175 93v104H18Z" fill="#d99a66" opacity=".44"/>
   <path d="M18 272 114 210l68 55 78-92 74 104 78-62 99 72 65-40 46 24v81H18Z" fill="#4c3442" opacity=".28"/>
   <path d="M45 211h145v143H45z" fill="#994854"/><path d="m33 214 82-80 86 80Z" fill="#6b3242"/>
   <path d="M226 191h144v163H226z" fill="#d08754"/><path d="m212 194 84-83 87 83Z" fill="#8b4550"/>
   <path d="M392 221h118v133H392z" fill="#9e5a4e"/><path d="m380 224 71-72 71 72Z" fill="#65384b"/>
   <path d="M270 354v-76a28 28 0 0 1 56 0v76" fill="#4c2b3b"/><path d="M76 253h32v46H76zM136 253h32v46h-32z" fill="#f4c167"/><path d="M250 224h28v42h-28zM319 224h28v42h-28z" fill="#f4c167"/><path d="M416 252h25v39h-25zM466 252h25v39h-25z" fill="#f4c167"/>
   <path d="M22 118Q180 87 324 118t292 0" fill="none" stroke="#5c3244" stroke-width="3"/>
   <g fill="#a3454a"><path d="m74 111h42v44l-21 12-21-12z"/><path d="m154 105h42v44l-21 12-21-12z"/><path d="m235 103h42v44l-21 12-21-12z"/><path d="m317 107h42v44l-21 12-21-12z"/><path d="m399 107h42v44l-21 12-21-12z"/><path d="m481 108h42v44l-21 12-21-12z"/></g>
   <g fill="#e8b55c"><circle cx="94" cy="135" r="3"/><circle cx="174" cy="129" r="3"/><circle cx="255" cy="127" r="3"/><circle cx="337" cy="131" r="3"/><circle cx="419" cy="131" r="3"/><circle cx="501" cy="132" r="3"/></g>
   <path d="M24 344q96-40 194 0t194 0 204 0v29H24Z" fill="#5b3945" opacity=".82"/>
   <path d="M0 354q60-26 120 0t120 0 120 0 120 0 120 0 120 0 120 0v36H0Z" fill="#392736"/>
   <g fill="#e99a35"><circle cx="106" cy="337" r="8"/><circle cx="121" cy="331" r="7"/><circle cx="135" cy="339" r="9"/><circle cx="505" cy="340" r="8"/><circle cx="521" cy="332" r="7"/><circle cx="536" cy="339" r="9"/></g>
   <path d="M89 347q27-28 52 0m351 0q27-28 52 0" fill="none" stroke="#67815e" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

function renderMarkup(){
  return `<div class="r35-shell" data-screen="chooser" data-mode="">
    <div class="r35-shell-grain" aria-hidden="true"></div>
    <div class="r35-papel-garland" aria-hidden="true"><span class="r35-garland-line"></span>${paperFlags()}</div>
    <div class="r35-app-content" id="r35-app-content">
      <header class="r35-topbar">
        <a class="r35-brand" href="#" data-action="home" aria-label="Paths of Remembrance, home">
          ${flowerSvg('r35-brand-flower')}<span class="r35-brand-copy"><strong>Paths of Remembrance</strong><small>DAY OF THE DEAD · A LIVING ARCHIVE</small></span>
        </a>
        <span class="r35-edition"><i aria-hidden="true"></i> INTERFACE STUDY <b>R35</b></span>
        <button class="r35-menu-trigger" type="button" data-action="toggle-menu" aria-controls="r35-site-menu" aria-expanded="false">${icon('menu')}<span>Menu</span></button>
      </header>
      <main class="r35-workspace">
        <section class="r35-screen r35-screen--chooser" id="r35-chooser" aria-labelledby="r35-chooser-title">
          <div class="r35-chooser-copy">
            <p class="r35-eyebrow"><span class="r35-eyebrow-mark" aria-hidden="true">✳</span> A neighborhood built around memory</p>
            <h1 id="r35-chooser-title" tabindex="-1">Every story<br><em>finds its way home.</em></h1>
            <p class="r35-chooser-intro">Walk a candlelit town, follow the marigolds, or open the archive. Choose the kind of visit that feels right.</p>
            <div class="r35-chooser-actions"><button class="r35-button r35-button--primary" type="button" data-action="choose-mode" data-mode="academic-tour">Begin the Academic Tour ${icon('arrow')}</button><span class="r35-quiet-meta"><span class="r35-live-dot" aria-hidden="true"></span> 3 ways to explore · no account needed</span></div>
          </div>
          <figure class="r35-hero-art">
            <span class="r35-art-index">THE NEIGHBORHOOD <b>01 / 03</b></span>
            ${townIllustration()}
            <figcaption><span>At the edge of evening</span><span>✳ &nbsp;Follow the light</span></figcaption>
            ${flowerSvg('r35-art-flower r35-art-flower--one')}${flowerSvg('r35-art-flower r35-art-flower--two')}
          </figure>
          <div class="r35-mode-grid" role="group" aria-label="Choose an experience">
            ${modeInfo.map(([mode,title,description,number])=>`<button class="r35-mode-card${mode==='academic-tour'?' is-featured':''}" type="button" data-action="choose-mode" data-mode="${mode}" aria-pressed="false"><span class="r35-mode-number">${number}</span><span class="r35-mode-copy"><strong>${title}</strong><small>${description}</small></span><span class="r35-mode-arrow" aria-hidden="true">${icon('arrow')}</span></button>`).join('')}
          </div>
          <p class="r35-chooser-foot"><span>Built for a slower kind of looking.</span><span>Stories · Places · Project files</span></p>
        </section>

        <section class="r35-screen r35-screen--archive" id="r35-archive" aria-labelledby="r35-archive-title" hidden>
          <div class="r35-archive-heading">
            <button class="r35-back-link" type="button" data-action="back-chooser">${icon('back')} Choose a visit</button>
            <p class="r35-eyebrow"><span class="r35-eyebrow-mark" aria-hidden="true">✳</span> Data / Files · the project archive</p>
            <div class="r35-archive-title-row"><div><h1 id="r35-archive-title" tabindex="-1">A table of <em>source material.</em></h1><p>Browse project documents, diagrams, artwork, and production notes. The archive opens without the 3D world.</p></div><span class="r35-archive-count"><b id="r35-total-count">08</b><small>COLLECTIONS</small></span></div>
            <label class="r35-search"><span class="r35-search-icon">${icon('search')}</span><span class="r35-sr-only">Search the project archive</span><input id="r35-archive-search" type="search" placeholder="Search by title or subject" autocomplete="off"><kbd>Ctrl / ⌘ K</kbd></label>
          </div>
          <div class="r35-archive-body">
            <aside class="r35-subject-rail" aria-label="Archive collections"><p>Browse by subject</p><nav>${archiveSubjects.map((subject,index)=>`<button type="button" data-action="filter-archive" data-subject="${subject}" aria-pressed="${index===0}"><span class="r35-subject-dot dot-${index%5}" aria-hidden="true"></span>${subject}<small>${index===0?'08':String(archiveItems.filter(item=>item.subject===subject).length).padStart(2,'0')}</small></button>`).join('')}</nav><div class="r35-rail-note">${flowerSvg('r35-rail-flower')}<span>Carefully gathered.<br>Ready to revisit.</span></div></aside>
            <section class="r35-archive-results" aria-label="Archive items"><div class="r35-results-heading"><p id="r35-results-label">Showing all 8 items</p><button type="button" class="r35-sort-button" data-action="sort-archive">Recently gathered <span aria-hidden="true">⌄</span></button></div><div class="r35-file-grid" id="r35-file-grid" role="list"></div><p class="r35-sr-only" id="r35-archive-announcer" role="status" aria-live="polite" aria-atomic="true"></p></section>
          </div>
        </section>

        <section class="r35-screen r35-screen--loading" id="r35-loading" aria-labelledby="r35-loading-title" aria-busy="true" hidden>
          <div class="r35-loading-copy"><p class="r35-eyebrow"><span class="r35-eyebrow-mark" aria-hidden="true">✳</span> Preparing a quiet arrival</p><h1 id="r35-loading-title" tabindex="-1">The first room<br><em>is almost ready.</em></h1><p class="r35-loading-description" id="r35-loading-label" role="status" aria-live="polite">Warming the lanterns and gathering the first story.</p>
            <div class="r35-progress-row"><div class="r35-progress-track"><span id="r35-progress-bar"></span></div><span id="r35-progress-text">24%</span></div><div id="r35-progress-semantics" class="r35-sr-only" role="progressbar" aria-label="Preparing the visit" aria-valuemin="0" aria-valuemax="100" aria-valuenow="24">24%</div>
            <div class="r35-loading-actions"><button class="r35-button r35-button--primary" type="button" data-action="enter-hud">Continue to shell preview ${icon('arrow')}</button><button class="r35-text-button" type="button" data-action="back-chooser">Back to experiences</button></div>
          </div>
          <div class="r35-loading-art">${townIllustration('r35-town-illustration r35-town-illustration--loading')}<div class="r35-loading-seal">${flowerSvg('r35-loading-flower')}<span>GATHERING<br>THE STORY</span></div><div class="r35-loading-note"><span>01</span> The street begins at the family altar.</div></div>
        </section>

        <section class="r35-screen r35-screen--hud" id="r35-hud" aria-labelledby="r35-hud-title" hidden>
          <div class="r35-hud-backdrop">${townIllustration('r35-town-illustration r35-town-illustration--hud')}</div>
          <div class="r35-hud-overlay">
            <div class="r35-hud-meta"><span class="r35-mode-chip" id="r35-hud-mode">ACADEMIC TOUR</span><span class="r35-hud-location">${icon('pin')} <span id="r35-hud-location">LIVING WORLD · STOP 01</span></span><span class="r35-hud-time">NOV 1—2 <i aria-hidden="true">·</i> TWILIGHT</span></div>
            <div class="r35-hud-copy"><p class="r35-eyebrow">THE WALK BEGINS HERE</p><h1 id="r35-hud-title" tabindex="-1">The first light.</h1><p id="r35-hud-description">An open doorway, a family story, and the beginning of the walk.</p><button class="r35-button r35-button--paper" type="button" data-action="next">Continue the walk ${icon('arrow')}</button></div>
            <div class="r35-hud-dock" role="group" aria-label="Visit controls"><button type="button" class="r35-hud-control" data-action="previous" aria-label="Previous place">${icon('back')}</button><div class="r35-hud-route"><div class="r35-route-top"><span id="r35-hud-step">01 <i>/ 04</i></span><span class="r35-route-name">A neighborhood route</span></div><div class="r35-route-track"><span id="r35-route-progress"></span></div><div class="r35-route-dots" aria-hidden="true"><i class="is-current"></i><i></i><i></i><i></i></div></div><button type="button" class="r35-hud-control" data-action="next" aria-label="Next place">${icon('arrow')}</button><span class="r35-dock-divider" aria-hidden="true"></span><button type="button" class="r35-hud-control r35-hud-tool" data-action="toggle-guide" aria-pressed="false">${icon('book')}<span>Guide</span></button><button type="button" class="r35-hud-control r35-hud-tool" data-action="toggle-motion" aria-pressed="true"><span class="r35-status-orb" aria-hidden="true"></span><span data-toggle-label="motion">Motion on</span></button><button type="button" class="r35-hud-control r35-hud-tool" data-action="toggle-music" aria-pressed="false">${icon('volume')}<span data-toggle-label="music">Music off</span></button></div>
          </div>
          <p class="r35-sr-only" id="r35-hud-announcer" role="status" aria-live="polite" aria-atomic="true">The first light. Stop one of four.</p>
        </section>
      </main>
      <footer class="r35-footer"><span>AN INTERACTIVE PROJECT ARCHIVE</span><span>Made to be explored slowly <i aria-hidden="true">✳</i></span></footer>
    </div>
    <div class="r35-menu-scrim" data-action="close-menu" hidden></div>
    <aside class="r35-menu-panel" id="r35-site-menu" role="dialog" aria-modal="true" aria-labelledby="r35-menu-title" hidden>
      <div class="r35-menu-head"><div>${flowerSvg('r35-menu-flower')}<span><strong id="r35-menu-title">A thoughtful visit</strong><small>CHOOSE YOUR NEXT STEP</small></span></div><button type="button" class="r35-menu-close" data-action="close-menu" aria-label="Close menu">${icon('close')}</button></div>
      <nav class="r35-menu-nav" aria-label="Visit menu"><p>Experiences</p><button type="button" data-action="menu-navigate" data-destination="academic-tour"><span>01</span><b>Academic Tour</b>${icon('arrow')}</button><button type="button" data-action="menu-navigate" data-destination="free-roam"><span>02</span><b>Free Roam</b>${icon('arrow')}</button><button type="button" data-action="menu-navigate" data-destination="archive"><span>03</span><b>Data / Files</b>${icon('arrow')}</button><p class="r35-menu-label">Visit settings</p><button type="button" data-action="toggle-guide" aria-pressed="false"><span class="r35-menu-setting-icon">${icon('book')}</span><b>Arrival guide</b><span class="r35-setting-state" data-toggle-label="guide">Off</span></button><button type="button" data-action="toggle-motion" aria-pressed="true"><span class="r35-menu-setting-icon">${icon('sun')}</span><b>Ambient motion</b><span class="r35-setting-state" data-toggle-label="motion">On</span></button><button type="button" data-action="toggle-music" aria-pressed="false"><span class="r35-menu-setting-icon">${icon('volume')}</span><b>Original music</b><span class="r35-setting-state" data-toggle-label="music">Off</span></button><label class="r35-quality-label" for="r35-quality">Visual detail<select id="r35-quality" data-action="quality"><option value="automatic">Automatic</option><option value="balanced">Balanced</option><option value="warm">Candlelight</option><option value="light">Lighter</option></select></label></nav>
      <div class="r35-menu-foot">${flowerSvg('r35-menu-foot-flower')}<p>Every object has a story.<br><em>Take your time finding it.</em></p></div>
    </aside>
    <div class="r35-toast" id="r35-toast" role="status" aria-live="polite" aria-atomic="true"></div>
  </div>`;
}

export function mountUi2Shell(target:HTMLElement,hooks:Ui2Hooks={}):Ui2Controller{
  if(!target)throw new Error('A mount element is required for the R35 shell.');
  target.replaceChildren();
  target.insertAdjacentHTML('afterbegin',renderMarkup());
  const root=target.firstElementChild as HTMLElement;
  const doc=target.ownerDocument;
  root.dataset.motion='on';
  const appContent=root.querySelector<HTMLElement>('#r35-app-content')!;
  const menu=root.querySelector<HTMLElement>('#r35-site-menu')!;
  const menuScrim=root.querySelector<HTMLElement>('.r35-menu-scrim')!;
  const menuTrigger=root.querySelector<HTMLButtonElement>('[data-action="toggle-menu"]')!;
  const screens=new Map<Ui2Screen,HTMLElement>([
    ['chooser',root.querySelector<HTMLElement>('#r35-chooser')!],
    ['archive',root.querySelector<HTMLElement>('#r35-archive')!],
    ['loading',root.querySelector<HTMLElement>('#r35-loading')!],
    ['hud',root.querySelector<HTMLElement>('#r35-hud')!],
  ]);
  const search=root.querySelector<HTMLInputElement>('#r35-archive-search')!;
  const fileGrid=root.querySelector<HTMLElement>('#r35-file-grid')!;
  const resultsLabel=root.querySelector<HTMLElement>('#r35-results-label')!;
  const archiveAnnouncer=root.querySelector<HTMLElement>('#r35-archive-announcer')!;
  const progressBar=root.querySelector<HTMLElement>('#r35-progress-bar')!;
  const progressText=root.querySelector<HTMLElement>('#r35-progress-text')!;
  const progressSemantics=root.querySelector<HTMLElement>('#r35-progress-semantics')!;
  const loadingLabel=root.querySelector<HTMLElement>('#r35-loading-label')!;
  const toast=root.querySelector<HTMLElement>('#r35-toast')!;
  const files=archiveItems.slice();
  const view=doc.defaultView;
  let screen:Ui2Screen='chooser',mode:Ui2Mode|null=null,subject='All files',query='',placeIndex=0,menuReturnFocus:HTMLElement|null=null;
  let loadingProgress=24,sortOldestFirst=false,motionOn=true,musicOn=false,guideOn=false;

  function notify(text:string){toast.textContent=text;toast.classList.remove('is-visible');void toast.offsetWidth;toast.classList.add('is-visible');}
  function setScreen(next:Ui2Screen){
    const changed=screen!==next;
    screen=next;root.dataset.screen=next;
    for(const [name,element] of screens)element.hidden=name!==next;
    appContent.dataset.screen=next;
    screens.get('loading')!.setAttribute('aria-busy',String(next==='loading'&&loadingProgress<100));
    if(next==='archive'){
      search.setAttribute('aria-label','Search the project archive');
      search.focus({preventScroll:true});
    }else if(changed){
      const focusTarget=next==='chooser'?'#r35-chooser-title':next==='loading'?'#r35-loading-title':'#r35-hud-title';
      root.querySelector<HTMLElement>(focusTarget)?.focus({preventScroll:true});
    }
    hooks.onScreenChange?.(next);
  }
  function renderArchive(){
    const normalized=query.trim().toLocaleLowerCase();
    const visible=files.filter(item=>(subject==='All files'||item.subject===subject)&&(!normalized||`${item.title} ${item.subject} ${item.description}`.toLocaleLowerCase().includes(normalized)));
    fileGrid.innerHTML=visible.map(item=>`<article class="r35-file-card accent-${item.accent}" role="listitem"><button type="button" data-action="open-archive-item" data-file-id="${item.id}" aria-label="Open ${item.title}, ${item.kind}, ${item.subject}"><span class="r35-file-stamp" aria-hidden="true">${icon('file')}<b>${item.kind}</b></span><span class="r35-file-content"><span class="r35-file-subject">${item.subject}</span><strong>${item.title}</strong><small>${item.description}</small><span class="r35-file-meta">${item.meta}<i aria-hidden="true">${icon('arrow')}</i></span></span></button></article>`).join('');
    resultsLabel.textContent=`Showing ${visible.length} ${visible.length===1?'item':'items'}${subject==='All files'?'':' · '+subject}`;
    root.querySelector('#r35-total-count')!.textContent=String(visible.length).padStart(2,'0');
    for(const button of root.querySelectorAll<HTMLButtonElement>('[data-action="filter-archive"]'))button.setAttribute('aria-pressed',String(button.dataset.subject===subject));
    if(!visible.length)fileGrid.innerHTML='<div class="r35-empty-state"><span>✳</span><strong>No matching files yet.</strong><small>Try another subject or search phrase.</small></div>';
    const countText=`${visible.length} ${visible.length===1?'result':'results'}`;
    archiveAnnouncer.textContent=query.trim()?`Searching for ${query}. ${countText} in ${subject}.`:`${countText} in ${subject}.`;
    hooks.onArchiveQuery?.(query,subject);
  }
  function startMode(next:Ui2Mode){
    mode=next;root.dataset.mode=next;
    root.querySelectorAll<HTMLButtonElement>('.r35-mode-card').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===next)));
    hooks.onModeSelect?.(next);
    if(next==='data-files'){
      subject='All files';query='';search.value='';renderArchive();setScreen('archive');
      return;
    }
    loadingLabel.textContent=next==='academic-tour'?'Warming the lanterns and gathering the first story.':'Opening the paths for an unhurried walk.';
    setLoadingProgress(next==='academic-tour'?24:16,loadingLabel.textContent);
    setScreen('loading');
  }
  function setLoadingProgress(value:number,label?:string){
    const n=Math.max(0,Math.min(100,Math.round(Number.isFinite(value)?value:0)));
    loadingProgress=n;
    progressBar.style.width=`${n}%`;progressText.textContent=`${n}%`;
    progressSemantics.setAttribute('aria-valuenow',String(n));progressSemantics.textContent=`${n}%`;
    screens.get('loading')!.setAttribute('aria-busy',String(screen==='loading'&&n<100));
    if(label){loadingLabel.textContent=label;progressSemantics.setAttribute('aria-valuetext',`${n}% · ${label}`);}
    else progressSemantics.removeAttribute('aria-valuetext');
  }
  function setHudPlace(index:number){
    const requested=Number.isFinite(index)?Math.trunc(index):0;
    placeIndex=((requested%routePlaces.length)+routePlaces.length)%routePlaces.length;
    const place=routePlaces[placeIndex];
    root.querySelector('#r35-hud-title')!.textContent=place.title;
    root.querySelector('#r35-hud-description')!.textContent=place.subtitle;
    root.querySelector('#r35-hud-location')!.textContent=`LIVING WORLD · STOP ${String(placeIndex+1).padStart(2,'0')}`;
    root.querySelector('#r35-hud-step')!.innerHTML=`${String(placeIndex+1).padStart(2,'0')} <i>/ 04</i>`;
    root.querySelector<HTMLElement>('#r35-route-progress')!.style.width=`${((placeIndex+1)/routePlaces.length)*100}%`;
    root.querySelectorAll<HTMLElement>('.r35-route-dots i').forEach((dot,i)=>dot.classList.toggle('is-current',i===placeIndex));
    root.querySelector('#r35-hud-announcer')!.textContent=`${place.title}. Stop ${placeIndex+1} of ${routePlaces.length}.`;
  }
  function setToggle(name:'motion'|'music'|'guide',value:boolean){
    if(name==='motion'){motionOn=value;root.dataset.motion=value?'on':'off';}
    else if(name==='music')musicOn=value;
    else guideOn=value;
    root.querySelectorAll<HTMLButtonElement>(`[data-action="toggle-${name}"]`).forEach(button=>{
      button.setAttribute('aria-pressed',String(value));
      const output=button.querySelector<HTMLElement>(`[data-toggle-label="${name}"]`);
      if(output)output.textContent=name==='motion'?`Motion ${value?'on':'off'}`:name==='music'?`Music ${value?'on':'off'}`:value?'On':'Off';
    });
    hooks.onHudAction?.({type:name,value});
  }
  function openMenu(){
    if(!menu.hidden)return;
    menuReturnFocus=view&&doc.activeElement instanceof view.HTMLElement?doc.activeElement:menuTrigger;
    menu.hidden=false;menuScrim.hidden=false;menu.classList.add('is-open');
    menuTrigger.setAttribute('aria-expanded','true');appContent.inert=true;appContent.setAttribute('aria-hidden','true');
    menu.querySelector<HTMLElement>('.r35-menu-close')?.focus({preventScroll:true});
  }
  function closeMenu(restore=true){
    if(menu.hidden)return;
    menu.classList.remove('is-open');menu.hidden=true;menuScrim.hidden=true;
    menuTrigger.setAttribute('aria-expanded','false');appContent.inert=false;appContent.removeAttribute('aria-hidden');
    const target=menuReturnFocus&&menuReturnFocus.isConnected&&!menuReturnFocus.closest('[hidden],[inert]')?menuReturnFocus:menuTrigger;
    menuReturnFocus=null;
    if(restore)target.focus({preventScroll:true});
  }
  function navigate(destination:string){
    closeMenu(false);
    if(destination==='chooser')setScreen('chooser');
    else if(destination==='archive')startMode('data-files');
    else if(destination==='academic-tour'||destination==='free-roam')startMode(destination);
    if(destination==='chooser'||destination==='archive'||destination==='academic-tour'||destination==='free-roam')hooks.onMenuNavigate?.(destination);
  }
  const onClick=(event:MouseEvent)=>{
    const eventTarget=event.target as Element|null;
    const target=eventTarget?.nodeType===1?eventTarget.closest<HTMLElement>('[data-action]'):null;
    if(!target||!root.contains(target))return;
    const action=target.dataset.action;
    if(action==='toggle-menu')openMenu();
    else if(action==='close-menu')closeMenu();
    else if(action==='home') {event.preventDefault();closeMenu(false);setScreen('chooser');hooks.onMenuNavigate?.('chooser');}
    else if(action==='choose-mode'){
      const next=target.dataset.mode;
      if(next==='academic-tour'||next==='free-roam'||next==='data-files')startMode(next);
    }else if(action==='back-chooser'){setScreen('chooser');hooks.onMenuNavigate?.('chooser');}
    else if(action==='enter-hud'){
      setScreen('hud');
      const modeLabel=mode==='free-roam'?'FREE ROAM':'ACADEMIC TOUR';
      root.querySelector('#r35-hud-mode')!.textContent=modeLabel;
      setHudPlace(0);notify('The shell preview is ready.');
    }else if(action==='menu-navigate')navigate(target.dataset.destination??'chooser');
    else if(action==='filter-archive'){
      subject=target.dataset.subject??'All files';renderArchive();
    }else if(action==='open-archive-item'){
      const item=files.find(file=>file.id===target.dataset.fileId);
      if(item){archiveAnnouncer.textContent=`Selected ${item.title}. The integrator can connect this record to the project asset.`;hooks.onArchiveItem?.(item.id);notify(`Selected: ${item.title}`);}
    }else if(action==='sort-archive'){
      sortOldestFirst=!sortOldestFirst;files.reverse();
      target.firstChild!.textContent=sortOldestFirst?'Oldest first ':'Recently gathered ';
      target.querySelector('span')!.textContent=sortOldestFirst?'⌃':'⌄';
      renderArchive();
    }else if(action==='previous'||action==='next'){
      const delta=action==='next'?1:-1;setHudPlace(placeIndex+delta);hooks.onHudAction?.({type:action});
    }else if(action==='toggle-guide')setToggle('guide',!guideOn);
    else if(action==='toggle-motion')setToggle('motion',!motionOn);
    else if(action==='toggle-music')setToggle('music',!musicOn);
  };
  const onInput=(event:Event)=>{
    const target=event.target;
    if(view&&target instanceof view.HTMLInputElement&&target.id==='r35-archive-search'){
      query=target.value;renderArchive();
    }
  };
  const onChange=(event:Event)=>{
    const target=event.target;
    if(view&&target instanceof view.HTMLSelectElement&&target.id==='r35-quality')hooks.onHudAction?.({type:'quality',value:target.value});
  };
  const onKeydown=(event:KeyboardEvent)=>{
    if(event.key==='Escape'&&!menu.hidden){event.preventDefault();event.stopPropagation();closeMenu();return;}
    if(event.key==='k'&&(event.metaKey||event.ctrlKey)&&screen==='archive'){
      event.preventDefault();search.focus();return;
    }
    if(event.key!=='Tab'||menu.hidden)return;
    const focusables=Array.from(menu.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(item=>!item.closest('[hidden],[inert]'));
    if(!focusables.length)return;
    const first=focusables[0],last=focusables[focusables.length-1];
    if(event.shiftKey&&(doc.activeElement===first||!menu.contains(doc.activeElement))){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(doc.activeElement===last||!menu.contains(doc.activeElement))){event.preventDefault();first.focus();}
  };
  root.addEventListener('click',onClick);
  root.addEventListener('input',onInput);
  root.addEventListener('change',onChange);
  doc.addEventListener('keydown',onKeydown,true);
  root.querySelectorAll<HTMLButtonElement>('[data-action="filter-archive"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.subject==='All files')));
  renderArchive();setScreen('chooser');

  return {
    root,setScreen,setLoadingProgress,setHudPlace,
    dispose(){
      root.removeEventListener('click',onClick);root.removeEventListener('input',onInput);root.removeEventListener('change',onChange);
      doc.removeEventListener('keydown',onKeydown,true);target.replaceChildren();
    },
  };
}
