import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './game-page.css';
import {boneFacts} from './world-learning-data.mjs';

const app=document.querySelector<HTMLDivElement>('#game-app')!;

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
    <strong>Paths of Remembrance</strong>
  </div>
  <a class="gp-back" href="./">← Back to 3D Journey</a>
</header>

<main class="gp-main">
  <section class="gp-hero">
    <h1>School Project Game &amp; Group Deliverables</h1>
    <p>Drive the six-function bridge in DDE 6, then browse the group story, travel brochure, science poster and game artwork.</p>
  </section>

  <nav class="gp-tabs" role="tablist" aria-label="Group project sections">
    <button type="button" role="tab" data-tab="math" aria-selected="true">1 · DDE 6 Mathematics</button>
    <button type="button" role="tab" data-tab="story" aria-selected="false">2 · Short Story &amp; Travel Brochure</button>
    <button type="button" role="tab" data-tab="science" aria-selected="false">3 · Science Poster (Skeleton &amp; Preservation)</button>
    <button type="button" role="tab" data-tab="media" aria-selected="false">4 · CD Cover, Languages &amp; Presentation Guide</button>
  </nav>

  <section id="tab-math" class="gp-panel" role="tabpanel">
    <article class="gp-card gp-dde">
      <img src="./project/ps5-cover.png" alt="The group’s Day of the Dead game case" decoding="async">
      <div>
        <h2>Drive the six-function bridge</h2>
        <p>Take the car from <strong>(0, 0)</strong> to <strong>(24, 2)</strong>. The road uses three straight lines and three parabolas. Watch the equation, domain and height change along the drive.</p>
        <div class="file-row">
          <a class="file-chip gp-dde-start" href="./?dde=math">Open the DDE 6 bridge</a>
          <a class="file-chip" href="/maths-rally.html">Play the 3D Maths Rally</a>
          <a class="file-chip" href="./project/math.pdf" target="_blank" rel="noopener">Calculations PDF</a>
          <a class="file-chip" href="./project/route-graph.pdf" target="_blank" rel="noopener">Graph of all six functions</a>
          <a class="file-chip" href="./project/car-road-math.pdf" target="_blank" rel="noopener">Car and road measurements</a>
        </div>
      </div>
    </article>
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
  };
});

// 2. Science Poster Skeleton & Joints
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
