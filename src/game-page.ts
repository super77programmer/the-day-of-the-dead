import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './game-page.css';
import {graphSegments} from './learning-trail.mjs';
import {boneFacts} from './world-learning-data.mjs';

const app=document.querySelector<HTMLDivElement>('#game-app')!;

interface BridgeSegment{
  id:number;
  kind:'line'|'parabola'|'cubic';
  equation:string;
  domain:string;
  lo:number;
  hi:number;
  at:(x:number)=>number;
}

const baseSegments:BridgeSegment[]=graphSegments.map((s)=>({
  id:s.id,
  kind:s.kind==='parabola'?'parabola':'line',
  equation:s.equation,
  domain:`${s.lo} ≤ x ≤ ${s.hi}`,
  lo:s.lo,
  hi:s.hi,
  at:s.at,
}));

const cubicBonus:BridgeSegment={
  id:7,
  kind:'cubic',
  equation:'y = 0.08(x − 26)³ − 0.32(x − 26) + 2',
  domain:'24 ≤ x ≤ 28 (Bonus Cubic)',
  lo:24,
  hi:28,
  at:(x:number)=>0.08*(x-26)**3-0.32*(x-26)+2,
};

const collectibleXs=[2,4,6,8,10,12,14,16,18,20,22,24,26,27.5];

const boneCoords:[number,number][]= [
  [120,28],[96,68],[144,74],[120,86],[104,108],[120,136],[120,168],
  [76,105],[68,148],[80,148],[64,178],[62,196],[98,208],[96,246],[98,278],[86,282],
];

const jointData={
  hinge:{
    title:'Hinge Joint · Elbow (Humerus + Ulna/Radius)',
    movement:'Flexion & extension in one plane (like opening or closing a door).',
    muscles:'Antagonistic muscle pair: When flexing, the biceps contracts (pulls radius upward) while the triceps relaxes. When extending, the triceps contracts while the biceps relaxes.',
  },
  ball:{
    title:'Ball-and-Socket Joint · Shoulder & Hip',
    movement:'Multi-axial movement: flexion, extension, abduction, adduction, and rotation across several planes.',
    muscles:'Deltoid, rotator cuff, and chest/back muscles pull the humerus smoothly inside the glenoid socket.',
  },
  pivot:{
    title:'Pivot Joint · Forearm Rotation (Proximal Radioulnar)',
    movement:'Rotation around a single axis — turning your palm up (supination) and palm down (pronation).',
    muscles:'Pronator and supinator forearm muscles rotate the radius smoothly over the ulna.',
  },
};

app.innerHTML=`
<header class="gp-header">
  <div class="gp-brand">
    <span class="gp-badge">Group Project Showcase</span>
    <strong>Cross the Marigold Sky-Bridge</strong>
  </div>
  <a class="gp-back" href="./">← Back to 3D Journey</a>
</header>

<main class="gp-main">
  <section class="gp-hero">
    <h1>School Project Game &amp; Group Deliverables</h1>
    <p>Kept cleanly separate after the main 3D cultural presentation: play our six-function piecewise math game (with optional Cubic Bonus), explore the group story &amp; US cultural travel brochure, inspect the biology/chemistry poster, and preview the CD cover artwork.</p>
  </section>

  <nav class="gp-tabs" role="tablist" aria-label="Group project sections">
    <button type="button" role="tab" data-tab="math" aria-selected="true">1 · Play Math Bridge Game</button>
    <button type="button" role="tab" data-tab="story" aria-selected="false">2 · Short Story &amp; Travel Brochure</button>
    <button type="button" role="tab" data-tab="science" aria-selected="false">3 · Science Poster (Skeleton &amp; Preservation)</button>
    <button type="button" role="tab" data-tab="media" aria-selected="false">4 · CD Cover, Languages &amp; Presentation Guide</button>
  </nav>

  <section id="tab-math" class="gp-panel" role="tabpanel">
    <div class="gp-card math-layout">
      <div>
        <h2>Steps 3 &amp; 4 · Playable Six-Function Marigold Path</h2>
        <p style="margin:4px 0 0;color:var(--muted)">Walk the traveler carrying a remembrance lantern from <strong>(0, 0)</strong> to the Afterlife Gateway across <strong>3 straight lines</strong> and <strong>3 parabolas</strong> (click any table row to inspect its boundary join).</p>
      </div>
      <div class="math-stage">
        <canvas id="math-canvas" width="840" height="430" aria-label="Interactive math coordinate game canvas"></canvas>
        <div id="math-win" class="math-win" role="status" hidden>
          <span>✨ Gateway Reached! Your lantern completed every continuous equation seamlessly.</span>
          <span id="math-win-score"></span>
        </div>
        <div class="math-readout">
          <div class="readout-cell"><span>Active Function</span><strong id="m-piece">Piece 1 · Line</strong></div>
          <div class="readout-cell"><span>Equation</span><strong id="m-eq">y = 0.5x</strong></div>
          <div class="readout-cell"><span>Domain</span><strong id="m-dom">0 ≤ x ≤ 4</strong></div>
          <div class="readout-cell"><span>Position (x, y)</span><strong id="m-pos">(0.00, 0.00)</strong></div>
          <div class="readout-cell"><span>Marigolds Collected</span><strong id="m-score">0 / 12</strong></div>
        </div>
      </div>
      <div class="math-controls">
        <div class="math-btn-group">
          <button id="m-left" type="button" class="btn-quiet">← Walk Back (A / ←)</button>
          <button id="m-right" type="button" class="btn-primary">Walk Forward (D / →) →</button>
          <button id="m-demo" type="button" class="btn-quiet" aria-pressed="false">Auto-trace demo</button>
          <button id="m-cubic" type="button" class="btn-quiet" aria-pressed="false">✨ Add Bonus Cubic Bridge</button>
          <button id="m-reset" type="button" class="btn-quiet">Reset</button>
        </div>
        <div class="file-row" style="margin-top:0">
          <a class="file-chip" href="./project/math.pdf" target="_blank" rel="noopener">Math Equations PDF ↗</a>
          <a class="file-chip" href="./project/route-graph.pdf" target="_blank" rel="noopener">Graphing Path PDF ↗</a>
        </div>
      </div>
      <div style="overflow-x:auto">
        <table class="seg-table" aria-label="Piecewise function equations and domains">
          <thead><tr><th>Piece</th><th>Type</th><th>Equation</th><th>Domain</th><th>Endpoint Join</th></tr></thead>
          <tbody id="seg-tbody"></tbody>
        </table>
      </div>
    </div>
  </section>

  <section id="tab-story" class="gp-panel" role="tabpanel" hidden>
    <div class="gp-grid">
      <article class="gp-card">
        <h2>Step 1 · Group Short Story Elements</h2>
        <p style="color:var(--muted)">An original narrative linking the playable journey to the family remembrance theme.</p>
        <ul>
          <li><strong>Characters:</strong> Lucía (15, who cannot choose a photograph for the ofrenda), Abuela Rosa (her grandmother, waiting beyond the bridge), Mamá, and the shopkeepers Elena, Marisol, Inés and Mateo.</li>
          <li><strong>Setting:</strong> A candlelit Mexican neighborhood on November 1–2 leading across a glowing Marigold Bridge into the World of the Dead.</li>
          <li><strong>Point of View:</strong> Third-person limited, staying inside Lucía’s thoughts only.</li>
          <li><strong>Climax &amp; Resolution:</strong> In the café beyond the bridge, Abuela tells the story of the bent bicycle and Lucía recognises the photograph she kept passing over. She goes home, fills the empty frame and retells the story to her mother.</li>
        </ul>
        <div class="file-row">
          <a class="file-chip" href="./project/story.pdf" target="_blank" rel="noopener">Read Full Story PDF ↗</a>
          <a class="file-chip" href="./project/story.docx" target="_blank" rel="noopener">Story DOCX ↗</a>
        </div>
      </article>

      <article class="gp-card">
        <h2>Step 2 · Class 10E Group 2 Invitation Pamphlet</h2>
        <p style="color:var(--muted)">Cultural blending, US celebration timeline through 2021, and our finished two-sided tri-fold invitation pamphlet.</p>
        <div class="cd-grid" style="margin-bottom:12px">
          <div class="cd-frame">
            <img src="./academics/pamphlet-page-1.jpg" alt="Paths of Remembrance Class 10E Group 2 invitation pamphlet outside spread" loading="lazy">
            <strong>Outside Tri-Fold · Invitation &amp; Guest Guide</strong>
          </div>
          <div class="cd-frame">
            <img src="./academics/pamphlet-page-2.jpg" alt="Paths of Remembrance Class 10E Group 2 invitation pamphlet inside spread" loading="lazy">
            <strong>Inside Tri-Fold · US Timeline &amp; Blending</strong>
          </div>
        </div>
        <ul class="timeline-list">
          <li><strong>Pre-1970s Roots:</strong> Indigenous Mesoamerican remembrance &amp; Catholic traditions thrive across Mexico and borderlands families.</li>
          <li><strong>1972 · Early public arts events:</strong> Chicano artists at Self Help Graphics (Los Angeles) and Galería de la Raza (San Francisco) bring remembrance and community art to wider public visibility.</li>
          <li><strong>2000 · Cemetery Festivals:</strong> Large public music &amp; altar gatherings (such as Hollywood Forever) expand across California, Texas, Arizona, Illinois, and Colorado.</li>
          <li><strong>2008 · UNESCO Recognition:</strong> Mexico’s Indigenous Festivity Dedicated to the Dead is inscribed as Intangible Cultural Heritage.</li>
          <li><strong>2020–2021 · Adapted Blending:</strong> Hybrid outdoor altars, bilingual community festivals, and virtual remembrances keep generations connected.</li>
        </ul>
        <div class="cause-flow">
          <div class="cause-box"><h4>Cause</h4><p>Migration, family ties, and Chicano community art centers sharing heritage.</p></div>
          <div class="cause-box"><h4>Practice</h4><p>Home ofrendas paired with public exhibitions, workshops, and bilingual events.</p></div>
          <div class="cause-box"><h4>Effect</h4><p>Stronger intergenerational identity and widespread US cultural appreciation.</p></div>
        </div>
        <div class="file-row">
          <a class="file-chip" href="./project/brochure.pdf" target="_blank" rel="noopener">Open Group 2 Pamphlet PDF ↗</a>
        </div>
      </article>
    </div>
  </section>

  <section id="tab-science" class="gp-panel" role="tabpanel" hidden>
    <div class="gp-card">
      <h2>Step 7 · Biology &amp; Chemistry Science Poster</h2>
      <p style="color:var(--muted)">Separated here outside the main cultural tour: explore all <strong>16 labelled skeletal parts</strong>, test <strong>3 joint types &amp; antagonistic muscle movement</strong>, and review <strong>preservation chemistry</strong>.</p>
      <div class="skel-layout" style="margin-top:16px">
        <div class="skel-box">
          <svg id="skel-svg" viewBox="0 0 240 315" width="240" height="315" aria-label="Labelled skeletal anatomy diagram">
            <g stroke="#d8c3a5" stroke-width="5" stroke-linecap="round" fill="none">
              <circle cx="120" cy="30" r="18" fill="#e9d8be" stroke="#f4b353" stroke-width="2.5"/>
              <line x1="120" y1="48" x2="120" y2="162"/>
              <line x1="86" y1="70" x2="154" y2="70"/>
              <ellipse cx="120" cy="108" rx="28" ry="28" stroke-width="3"/>
              <path d="M92,162 Q120,180 148,162"/>
              <line x1="84" y1="72" x2="72" y2="128"/><line x1="72" y1="128" x2="64" y2="178"/>
              <line x1="156" y1="72" x2="168" y2="128"/><line x1="168" y1="128" x2="176" y2="178"/>
              <line x1="102" y1="170" x2="96" y2="236"/><line x1="96" y1="236" x2="94" y2="296"/>
              <line x1="138" y1="170" x2="144" y2="236"/><line x1="144" y1="236" x2="146" y2="296"/>
            </g>
            <circle id="skel-ring" cx="120" cy="28" r="10" fill="none" stroke="#45d5c8" stroke-width="2" opacity="0.85"/>
            <g id="skel-dots"></g>
          </svg>
          <p id="bone-readout" style="text-align:center;font-size:14px;color:var(--gold);margin:8px 0 0">Select a bone to inspect its role</p>
        </div>
        <div>
          <h3 style="font-size:18px">16 Labelled Skeletal Parts</h3>
          <div class="bone-pills" id="bone-pills"></div>
          <div class="joint-demo">
            <h3 style="font-size:18px">Three Joint Types &amp; Antagonistic Muscle Action</h3>
            <div class="gp-tabs" style="margin:8px 0 10px" id="joint-tabs">
              <button type="button" data-joint="hinge" aria-selected="true">Hinge (Elbow)</button>
              <button type="button" data-joint="ball" aria-selected="false">Ball &amp; Socket</button>
              <button type="button" data-joint="pivot" aria-selected="false">Pivot (Forearm)</button>
            </div>
            <div class="joint-flex">
              <div>
                <p id="joint-title" style="margin:0 0 4px;font-weight:700;color:#fff"></p>
                <p id="joint-move" style="margin:0 0 6px;font-size:14px;color:var(--muted)"></p>
                <p id="joint-muscles" style="margin:0 0 10px;font-size:14px;color:var(--teal)"></p>
                <label style="display:block;font-size:13px">Test Joint Angle: <span id="angle-val">40°</span>
                  <input id="joint-slider" type="range" min="0" max="120" value="40">
                </label>
                <p id="muscle-state" style="margin:6px 0 0;font-size:13.5px;color:var(--gold)"></p>
              </div>
              <div class="joint-svg-box">
                <svg viewBox="0 0 150 130" width="146" height="126" aria-label="Interactive bicep and tricep joint diagram">
                  <line x1="34" y1="22" x2="34" y2="88" stroke="#e9d8be" stroke-width="8" stroke-linecap="round"/>
                  <ellipse id="bicep-blob" cx="46" cy="54" rx="8" ry="20" fill="#e85d99" opacity="0.88"/>
                  <ellipse id="tricep-blob" cx="22" cy="54" rx="6" ry="20" fill="#45d5c8" opacity="0.65"/>
                  <g id="forearm-grp" transform="translate(34,88) rotate(-40)">
                    <line x1="0" y1="0" x2="68" y2="0" stroke="#f4b353" stroke-width="7" stroke-linecap="round"/>
                    <circle cx="72" cy="0" r="5" fill="#e9d8be"/>
                  </g>
                  <circle cx="34" cy="88" r="7" fill="#45d5c8"/>
                  <text x="58" y="24" font-size="10" fill="#ff9bc7">Biceps</text>
                  <text x="6" y="24" font-size="10" fill="#6ee8dd">Triceps</text>
                </svg>
              </div>
            </div>
          </div>
          <div class="cause-flow" style="margin-top:14px">
            <div class="cause-box"><h4>Bone Chemistry</h4><p>Hydroxyapatite Ca₁₀(PO₄)₆(OH)₂ provides rigidity; Type I collagen adds flexibility and strength.</p></div>
            <div class="cause-box"><h4>Preservation Steps</h4><p>Assessment, cleaning/preparation, preservative cross-linking solutions, and restorative care.</p></div>
            <div class="cause-box"><h4>Marigolds &amp; Copal</h4><p>Tagetes flowers contain aromatic thiophenes; copal incense undergoes combustion releasing scent &amp; smoke.</p></div>
          </div>
          <div class="file-row">
            <a class="file-chip" href="./project/science-poster.pdf" target="_blank" rel="noopener">Science Poster PDF ↗</a>
            <a class="file-chip" href="./project/research.pdf" target="_blank" rel="noopener">Science Research PDF ↗</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section id="tab-media" class="gp-panel" role="tabpanel" hidden>
    <div class="gp-grid">
      <article class="gp-card">
        <h2>Step 6 · ICT Game CD Cover (Front &amp; Back)</h2>
        <p style="color:var(--muted)">Complementary orange-gold and deep violet color wheel pairing, blended marigold/candle/avatar artwork, title, barcode, story summary, and copyright.</p>
        <div class="cd-grid">
          <div class="cd-frame">
            <img src="./project/cd-front.png" alt="Front CD Cover artwork for the Day of the Dead game" loading="lazy">
            <strong>Front Cover (120 × 120 mm · 300 ppi)</strong>
          </div>
          <div class="cd-frame">
            <img src="./project/cd-back.png" alt="Back CD Cover artwork with summary and barcode" loading="lazy">
            <strong>Back Cover (150 × 118 mm · Summary &amp; Barcode)</strong>
          </div>
        </div>
        <div class="file-row">
          <a class="file-chip" href="./project/cd-proof.pdf" target="_blank" rel="noopener">CD Print Proof PDF ↗</a>
        </div>
      </article>

      <article class="gp-card">
        <h2>Steps 5 &amp; 8 · Multilingual TV Dialogue &amp; Group Video</h2>
        <p style="color:var(--muted)">French/German captioned animated interviews (silent films; student voiceover available in the studio), the 1-minute Arabic journalist interview, persuasive techniques, and 3-minute presentation tips.</p>
        <div class="cause-box" style="margin-bottom:10px">
          <h4>French animated interview (Step 5 · Ahmad Rami, Kareem Hazem, Omar Hani, Maya Tamer &amp; Sara Kadry)</h4><video class="gp-interview" controls playsinline preload="none" poster="/project/interviews/fr.jpg"><source src="/project/interviews/fr.mp4" type="video/mp4"><track kind="captions" srclang="fr" label="Français" src="/project/interviews/fr.vtt"></video><a class="file-chip" href="./?no3d&studio=fr">Open French scripts &amp; voiceover studio →</a>
          <p><strong>Journaliste :</strong> Bonjour ! Pourquoi décore-t-on les rues avec des soucis orange ?<br><strong>Touriste :</strong> Bonjour ! Leur couleur et leur parfum guident les souvenirs vers l’autel familial avec joie.</p>
        </div>
        <div class="cause-box" style="margin-bottom:10px">
          <h4>German comic &amp; interview (Step 5 · Malek Wessam &amp; Kareem Mokhless)</h4>
          <img src="./academics/german-comic.jpg" alt="Eine Zitrone für Oma — 8-panel German comic book by Malek Wessam and Kareem Mokhless" loading="lazy" style="width:100%;max-width:460px;display:block;margin:8px auto 10px;border-radius:10px;border:1px solid rgba(244,179,83,.45)">
          <video class="gp-interview" controls playsinline preload="none" poster="/project/interviews/de.jpg"><source src="/project/interviews/de.mp4" type="video/mp4"><track kind="captions" srclang="de" label="Deutsch" src="/project/interviews/de.vtt"></video>
          <div class="file-row" style="margin-top:8px"><a class="file-chip" href="./?no3d&studio=de">Open German scripts &amp; voiceover studio →</a><a class="file-chip" href="./project/german-interview.pdf" target="_blank" rel="noopener">German Comic &amp; Script PDF ↗</a></div>
          <p><strong>Malek (Journalist):</strong> Willkommen zurück zur Feier! Sag mal, Diego … warum hast du eine Zitrone mitgebracht?<br><strong>Karim (Tourist):</strong> Meine Oma hat Zitronentee geliebt. Auf Spanisch heißt es: Sie war meine ‚Media Naranja‘!</p>
        </div>
        <div class="cause-box lang-rtl" dir="rtl" lang="ar" style="margin-bottom:10px">
          <h4>مقابلة عربية (دقيقة واحدة · جزء العرض)</h4>
          <p><strong>المذيع:</strong> أهلاً بكم في تقريرنا! ما الرسالة وراء لعبتنا عن يوم الموتى؟<br><strong>المنظّم:</strong> نربط فيها الرياضيات والعلوم والتاريخ لنُظهر كيف يجمع التراث وتذكّر العائلة الناس بفرح واحترام.</p>
        </div>
        <div class="cause-box">
          <h4>Part C · Persuasion &amp; 3-Min Live Presentation</h4>
          <p><strong>Techniques:</strong> Strong hook, evidence &amp; cultural facts, visual emotion, and a clear <em>counterclaim + refutation</em> (showing skeletons symbolize honor, not fear). Present team highlight in ≤ 3 min cleanly without reading word-for-word.</p>
        </div>
        <div class="file-row">
          <a class="file-chip" href="./project/presentation.pdf" target="_blank" rel="noopener">Presentation PDF ↗</a>
          <a class="file-chip" href="./project/video-script.pdf" target="_blank" rel="noopener">Video Script PDF ↗</a>
          <a class="file-chip" href="./project/teacher-guide.pdf" target="_blank" rel="noopener">Teacher Guide PDF ↗</a>
        </div>
      </article>
    </div>
  </section>
</main>
`;

// 1. Tab switching
document.querySelectorAll<HTMLButtonElement>('.gp-tabs [role="tab"]').forEach(btn=>{
  btn.onclick=()=>{
    document.querySelectorAll<HTMLButtonElement>('.gp-tabs [role="tab"]').forEach(b=>b.setAttribute('aria-selected',String(b===btn)));
    document.querySelectorAll<HTMLElement>('.gp-panel').forEach(p=>{p.hidden=p.id!==`tab-${btn.dataset.tab}`;});
    if(btn.dataset.tab==='math')resizeCanvas();
  };
});

// 2. Interactive Math Bridge Game (HiDPI sharp)
const canvas=document.querySelector<HTMLCanvasElement>('#math-canvas')!;
const ctx=canvas.getContext('2d')!;
const BASE_W=840,BASE_H=430;
let includeCubic=false;
let playerX=0;
let autoDemo=false;
let moveDir=0;
const collected=new Set<number>();

function resizeCanvas(){
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(320,canvas.clientWidth||BASE_W);
  const h=Math.round(w*(BASE_H/BASE_W));
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
  }
}
resizeCanvas();
window.addEventListener('resize',resizeCanvas);

const activeSegments=():BridgeSegment[]=>includeCubic?[...baseSegments,cubicBonus]:baseSegments;
const maxDomain=()=>includeCubic?28:24;
const segmentAt=(x:number)=>activeSegments().find(s=>x<=s.hi+1e-6)??activeSegments()[activeSegments().length-1];
const evalY=(x:number)=>segmentAt(x).at(x);

const tbody=document.querySelector<HTMLElement>('#seg-tbody')!;
function renderTable(activeId:number){
  tbody.innerHTML=activeSegments().map(s=>`<tr data-jump-x="${s.lo}" style="cursor:pointer" class="${s.id===activeId?'seg-row-active':''}"><td>Piece ${s.id}</td><td>${s.kind==='line'?'Straight Line':s.kind==='parabola'?'Parabola':'Cubic (Bonus)'}</td><td>${s.equation}</td><td>${s.domain}</td><td>(${s.hi}, ${s.at(s.hi).toFixed(2)})</td></tr>`).join('');
}
tbody.addEventListener('click',e=>{
  const row=(e.target as HTMLElement).closest<HTMLTableRowElement>('tr[data-jump-x]');
  if(!row)return;
  autoDemo=false;document.querySelector('#m-demo')!.setAttribute('aria-pressed','false');
  playerX=Number(row.dataset.jumpX);
  drawGame();
});

function drawGame(){
  const scaleX=canvas.width/BASE_W,scaleY=canvas.height/BASE_H;
  ctx.save();
  ctx.setTransform(scaleX,0,0,scaleY,0,0);

  const w=BASE_W,h=BASE_H,padL=58,padR=28,padT=34,padB=44;
  const maxX=maxDomain(),minY=-1.0,maxY=5.2;
  const toPx=(x:number)=>padL+(x/maxX)*(w-padL-padR);
  const toPy=(y:number)=>h-padB-((y-minY)/(maxY-minY))*(h-padT-padB);

  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#17102a');sky.addColorStop(0.65,'#2a183f');sky.addColorStop(1,'#140d1e');
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);

  // Grid lines
  ctx.strokeStyle='rgba(255,235,205,.09)';ctx.lineWidth=1;
  for(let gx=0;gx<=maxX;gx+=2){
    const px=toPx(gx);
    ctx.beginPath();ctx.moveTo(px,padT);ctx.lineTo(px,h-padB);ctx.stroke();
    ctx.fillStyle='rgba(249,237,218,.55)';ctx.font='12px Source Sans 3, sans-serif';ctx.textAlign='center';
    ctx.fillText(String(gx),px,h-padB+18);
  }
  for(let gy=0;gy<=5;gy++){
    const py=toPy(gy);
    ctx.beginPath();ctx.moveTo(padL,py);ctx.lineTo(w-padR,py);ctx.stroke();
    ctx.fillStyle='rgba(249,237,218,.55)';ctx.textAlign='right';
    ctx.fillText(String(gy),padL-10,py+4);
  }
  // Axis lines
  ctx.strokeStyle='rgba(244,179,83,.45)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(padL,toPy(0));ctx.lineTo(w-padR,toPy(0));ctx.stroke();
  ctx.beginPath();ctx.moveTo(padL,padT);ctx.lineTo(padL,h-padB);ctx.stroke();

  // Glow trace behind player
  if(playerX>0.05){
    ctx.beginPath();
    const traceSteps=Math.max(12,Math.round(playerX*4));
    for(let i=0;i<=traceSteps;i++){
      const x=playerX*(i/traceSteps),px=toPx(x),py=toPy(evalY(x));
      if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.strokeStyle='rgba(255,220,120,.32)';ctx.lineWidth=12;ctx.lineCap='round';ctx.stroke();
  }

  // Draw piecewise marigold sky-bridge segments
  const segs=activeSegments(),curSeg=segmentAt(playerX);
  segs.forEach(s=>{
    ctx.beginPath();
    const steps=48;
    for(let i=0;i<=steps;i++){
      const x=s.lo+(s.hi-s.lo)*(i/steps),px=toPx(x),py=toPy(s.at(x));
      if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.strokeStyle=s.id===curSeg.id?'#ffd36e':s.kind==='cubic'?'#45d5c8':s.kind==='parabola'?'#ff8636':'#f4b353';
    ctx.lineWidth=s.id===curSeg.id?6:4;
    ctx.stroke();
  });

  // Boundary join pins
  for(let bx=0;bx<=maxX;bx+=4){
    const by=evalY(bx);
    ctx.fillStyle='#fff6df';ctx.beginPath();ctx.arc(toPx(bx),toPy(by),5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#22152a';ctx.lineWidth=1.5;ctx.stroke();
  }

  // Collectible marigolds along curve
  const activeCoins=collectibleXs.filter(cx=>cx<=maxX);
  activeCoins.forEach((cx,i)=>{
    if(collected.has(i))return;
    const cy=evalY(cx),px=toPx(cx),py=toPy(cy)-14;
    ctx.fillStyle='#ff9b35';ctx.beginPath();ctx.arc(px,py,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffe787';ctx.beginPath();ctx.arc(px,py,3,0,Math.PI*2);ctx.fill();
  });

  // Goal Afterlife Arch at end of path
  const gx=toPx(maxX),gy=toPy(evalY(maxX));
  ctx.strokeStyle='#45d5c8';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(gx,gy-18,18,Math.PI,0);ctx.stroke();
  ctx.beginPath();ctx.moveTo(gx-18,gy);ctx.lineTo(gx-18,gy-18);ctx.moveTo(gx+18,gy);ctx.lineTo(gx+18,gy-18);ctx.stroke();

  // Traveler + glowing lantern
  const py=evalY(playerX),tx=toPx(playerX),ty=toPy(py);
  ctx.fillStyle='#e85d99';ctx.beginPath();ctx.arc(tx,ty-15,9,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffe8c2';ctx.beginPath();ctx.arc(tx,ty-27,6.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffd257';ctx.fillRect(tx+8,ty-22,9,12);
  ctx.fillStyle='rgba(255,210,87,.25)';ctx.beginPath();ctx.arc(tx+12.5,ty-16,15,0,Math.PI*2);ctx.fill();
  ctx.restore();

  document.querySelector('#m-piece')!.textContent=`Piece ${curSeg.id} · ${curSeg.kind==='line'?'Line':curSeg.kind==='parabola'?'Parabola':'Cubic'}`;
  document.querySelector('#m-eq')!.textContent=curSeg.equation;
  document.querySelector('#m-dom')!.textContent=curSeg.domain;
  document.querySelector('#m-pos')!.textContent=`(${playerX.toFixed(2)}, ${py.toFixed(2)})`;
  /* Only marigolds on the active course count: toggling the bonus off drops its two extra coins. */
  let got=0;activeCoins.forEach((_,i)=>{if(collected.has(collectibleXs.indexOf(activeCoins[i])))got++;});
  document.querySelector('#m-score')!.textContent=`${got} / ${activeCoins.length}`;
  const winBox=document.querySelector<HTMLElement>('#math-win')!;
  const won=playerX>=maxX;
  winBox.hidden=!won;
  if(won)document.querySelector('#math-win-score')!.textContent=`Marigolds: ${got} / ${activeCoins.length}`;
  const demo=document.querySelector<HTMLButtonElement>('#m-demo')!;demo.textContent=autoDemo?'Pause demo':playerX>0&&playerX<maxX?'Resume demo':'Auto-trace demo';demo.setAttribute('aria-pressed',String(autoDemo));
  renderTable(curSeg.id);
}

let lastAnim=0;
function loop(now:number){
  if(document.hidden||document.getElementById('tab-math')!.hidden){lastAnim=now;requestAnimationFrame(loop);return;}
  const dt=lastAnim?Math.min(.05,(now-lastAnim)/1000):0;lastAnim=now;
  const maxX=maxDomain();
  if(autoDemo){
    playerX+=dt*2.4;
    if(playerX>=maxX){playerX=maxX;autoDemo=false;document.querySelector('#m-demo')!.setAttribute('aria-pressed','false');}
  }else if(moveDir!==0){
    playerX=Math.max(0,Math.min(maxX,playerX+moveDir*dt*4.5));
  }
  collectibleXs.forEach((cx,i)=>{if(cx<=maxX&&Math.abs(playerX-cx)<.55)collected.add(i);});
  drawGame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const STEP=1.2;
const holdBtn=(id:string,dir:number)=>{
  const el=document.querySelector<HTMLButtonElement>(id)!;
  el.onpointerdown=()=>{autoDemo=false;document.querySelector('#m-demo')!.setAttribute('aria-pressed','false');moveDir=dir;};
  const stop=()=>{if(moveDir===dir)moveDir=0;};
  el.onpointerup=stop;el.onpointerleave=stop;el.onpointercancel=stop;
  /* A click or Enter/Space on a focused button takes one predictable step; holding still walks. */
  el.onclick=()=>{autoDemo=false;document.querySelector('#m-demo')!.setAttribute('aria-pressed','false');playerX=Math.max(0,Math.min(maxDomain(),playerX+dir*STEP));};
};
holdBtn('#m-left',-1);holdBtn('#m-right',1);
document.querySelector<HTMLButtonElement>('#m-demo')!.onclick=e=>{
  autoDemo=!autoDemo;
  if(autoDemo&&playerX>=maxDomain()-0.2){playerX=0;collected.clear();}
  (e.currentTarget as HTMLButtonElement).setAttribute('aria-pressed',String(autoDemo));
};
document.querySelector<HTMLButtonElement>('#m-cubic')!.onclick=e=>{
  includeCubic=!includeCubic;
  if(!includeCubic&&playerX>24)playerX=24;
  (e.currentTarget as HTMLButtonElement).setAttribute('aria-pressed',String(includeCubic));
  drawGame();
};
document.querySelector<HTMLButtonElement>('#m-reset')!.onclick=()=>{playerX=0;autoDemo=false;moveDir=0;collected.clear();document.querySelector('#m-demo')!.setAttribute('aria-pressed','false');drawGame();};
window.addEventListener('keydown',e=>{
  if(document.querySelector<HTMLElement>('#tab-math')!.hidden)return;
  if(document.activeElement instanceof HTMLInputElement)return;
  if(e.key==='ArrowRight'||e.key==='d'||e.key==='D'){autoDemo=false;moveDir=1;}
  else if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A'){autoDemo=false;moveDir=-1;}
  else if(e.key==='r'||e.key==='R'){playerX=0;collected.clear();}
});
window.addEventListener('keyup',e=>{
  if(['ArrowRight','d','D','ArrowLeft','a','A'].includes(e.key))moveDir=0;
});

// 3. Science Poster Skeleton & Joints
const bonePills=document.querySelector<HTMLElement>('#bone-pills')!;
const skelDots=document.querySelector<SVGGElement>('#skel-dots')!;
const skelRing=document.querySelector<SVGCircleElement>('#skel-ring')!;
function selectBone(i:number){
  const [name,role]=boneFacts[i];
  const [cx,cy]=boneCoords[i]??[120,120];
  document.querySelector('#bone-readout')!.textContent=`${i+1}. ${name} — ${role}`;
  skelRing.setAttribute('cx',String(cx));skelRing.setAttribute('cy',String(cy));
  bonePills.querySelectorAll('button').forEach((b,idx)=>b.setAttribute('aria-pressed',String(idx===i)));
  skelDots.querySelectorAll('circle').forEach((c,idx)=>{
    c.setAttribute('fill',idx===i?'#45d5c8':'#f4b353');
    c.setAttribute('r',idx===i?'6.5':'4.5');
  });
}
boneFacts.forEach(([name],i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=`${i+1}. ${name}`;b.onclick=()=>selectBone(i);bonePills.append(b);
  const [cx,cy]=boneCoords[i]??[120,120];
  const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
  dot.setAttribute('cx',String(cx));dot.setAttribute('cy',String(cy));dot.setAttribute('r','4.5');dot.style.cursor='pointer';
  dot.addEventListener('click',()=>selectBone(i));skelDots.append(dot);
});
selectBone(0);

let activeJoint:'hinge'|'ball'|'pivot'='hinge';
const slider=document.querySelector<HTMLInputElement>('#joint-slider')!;
const forearmGrp=document.querySelector<SVGGElement>('#forearm-grp')!;
const bicepBlob=document.querySelector<SVGEllipseElement>('#bicep-blob')!;
const tricepBlob=document.querySelector<SVGEllipseElement>('#tricep-blob')!;
function syncJoint(){
  const info=jointData[activeJoint],deg=Number(slider.value);
  const ratio=deg/120;
  forearmGrp.setAttribute('transform',`translate(34,88) rotate(${-deg})`);
  bicepBlob.setAttribute('rx',String(6+ratio*6.5));
  bicepBlob.setAttribute('opacity',String(0.55+ratio*0.42));
  tricepBlob.setAttribute('rx',String(11.5-ratio*5.5));
  tricepBlob.setAttribute('opacity',String(0.95-ratio*0.42));
  document.querySelector('#joint-title')!.textContent=info.title;
  document.querySelector('#joint-move')!.textContent=info.movement;
  document.querySelector('#joint-muscles')!.textContent=info.muscles;
  document.querySelector('#angle-val')!.textContent=`${deg}°`;
  const mText=activeJoint==='hinge'?(deg>65?'Bending (Flexion): Biceps CONTRACTS, Triceps RELAXES.':deg<30?'Straightening (Extension): Triceps CONTRACTS, Biceps RELAXES.':'Mid-range balance between Biceps and Triceps.'):activeJoint==='ball'?`Multi-plane arc at ${deg}° inside socket.`:`Forearm rotation angle at ${deg}°.`;
  document.querySelector('#muscle-state')!.textContent=mText;
}
document.querySelectorAll<HTMLButtonElement>('#joint-tabs button').forEach(b=>{
  b.onclick=()=>{
    activeJoint=b.dataset.joint as typeof activeJoint;
    document.querySelectorAll('#joint-tabs button').forEach(x=>x.setAttribute('aria-selected',String(x===b)));
    syncJoint();
  };
});
slider.oninput=syncJoint;
syncJoint();
