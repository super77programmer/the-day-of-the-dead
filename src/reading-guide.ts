import {afterlifeFraming} from './afterlife-framing.mjs';
import './reading-guide.css';

type ReadingGuideOptions = { documentedEventsHTML?: string; learningHTML?: string };
type ReadingGuideControls = { visit: (id: string) => void };

const sources = {
  unesco: 'https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054',
  history: 'https://unamglobal.unam.mx/global_revista/origenes-e-historias-de-los-dias-de-muertos-en-mexico/',
  dates: 'https://www.gob.mx/inafed/es/articulos/dia-de-muertos-tradicion-mexicana-que-trasciende-en-el-tiempo?idiom=es',
  offerings: 'https://www.gob.mx/inpi/articulos/conoces-el-significado-de-los-elementos-de-una-ofrenda-de-dia-de-muertos',
  museum: 'https://inba.gob.mx/prensa/16900/el-museo-casa-estudio-diego-rivera-y-frida-kahlo-dedica-ofrenda-al-arquitecto-luis-barrag-aacuten',
  regional: 'https://www.inah.gob.mx/images/interactivos/dia-de-muertos/',
  michoacan: 'https://www.mener.inah.gob.mx/archivos/tci-julio-octubre2013.pdf',
  xantolo: 'https://www.unesco.org/en/articles/huehues-identity-huastec-people-festivity-dedicated-dead',
};

const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const flower = '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 5c6-8 14 1 9 7 10-1 11 11 2 13 6 8-5 15-11 8-6 7-17 0-11-8C0 23 1 11 11 12 6 6 14-3 20 5Z" fill="currentColor"/><circle cx="20" cy="20" r="6" fill="var(--cg-night)"/></svg>';
const sourceLink = (url: string, label: string) => `<a href="${url}" target="_blank" rel="noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`;

const guideChapters = [
  ['meaning', 'What it means'],
  ['season', 'When it happens'],
  ['ofrenda', 'Inside an ofrenda'],
  ['gathering', 'How families gather'],
  ['places', 'Across Mexico'],
  ['symbols', 'Skulls, joy & grief'],
  ['respect', 'Join with care'],
] as const;

const objects = [
  {
    id: 'portrait', name: 'Portrait', spanish: 'El retrato',
    title: 'Someone, rather than something.',
    text: 'A portrait identifies the person being welcomed and remembered. Alongside meaningful belongings, it makes the offering personal: a particular life and relationship are at its center.',
    source: sources.museum, credit: 'INBAL · The portrait and personal offerings',
  },
  {
    id: 'flowers', name: 'Marigolds', spanish: 'Cempasúchil',
    title: 'A path of color and scent.',
    text: 'Marigolds brighten and perfume the offering. In many observances, their petals mark a route between the grave and the home, helping the returning souls find their welcome.',
    source: sources.museum, credit: 'INBAL · Flowers and the welcoming path',
  },
  {
    id: 'candles', name: 'Candles', spanish: 'Velas y veladoras',
    title: 'Light for the return.',
    text: 'Flames can represent guidance and hope. Candles on an altar or grave illuminate a symbolic way home; their number and arrangement depend on local and family practice.',
    source: sources.offerings, credit: 'INPI · The meanings of altar elements',
  },
  {
    id: 'water', name: 'Water', spanish: 'El agua',
    title: 'Hospitality after a journey.',
    text: 'Water is offered to relieve the thirst of the visiting souls after their journey. An ordinary glass becomes a gesture of care.',
    source: sources.offerings, credit: 'INPI · Water as an offering',
  },
  {
    id: 'salt', name: 'Salt', spanish: 'La sal',
    title: 'An element of purification.',
    text: 'Salt is associated with purification and protecting the soul through its journey. This symbolic meaning belongs to a ritual setting, rather than a household recipe.',
    source: sources.offerings, credit: 'INPI · Salt and purification',
  },
  {
    id: 'copal', name: 'Copal', spanish: 'El copal',
    title: 'Scent that carries reverence.',
    text: 'Burned in an incense vessel, copal resin perfumes the space. Its smoke is associated with prayer, reverence and purification in the preparation of the offering.',
    source: sources.museum, credit: 'INBAL · Copal and the offering space',
  },
  {
    id: 'bread', name: 'Bread', spanish: 'Pan de muerto',
    title: 'Bread made for remembrance.',
    text: 'Bread is prepared and offered in many regional forms. The familiar round loaf with bone-like dough decorations is one version, rather than the single shape used throughout Mexico.',
    source: sources.regional, credit: 'INAH · Regional bread traditions',
  },
  {
    id: 'food', name: 'Favorite food', spanish: 'Los platillos',
    title: 'A life remembered through its tastes.',
    text: 'A favorite dish, fruit or drink recalls the person’s preferences. Cooking becomes part of the welcome: the offering honors what that particular loved one enjoyed in life.',
    source: sources.museum, credit: 'INBAL · Food, fruit and personal memory',
  },
  {
    id: 'skulls', name: 'Sugar skulls', spanish: 'Calaveritas',
    title: 'Mortality given a familiar face.',
    text: 'Sugar skulls acknowledge death’s continuing presence. Their decoration brings craft and color to remembrance; specific religious interpretations also exist in different offering traditions.',
    source: sources.offerings, credit: 'INPI · Sugar skulls and their meanings',
  },
  {
    id: 'paper', name: 'Cut paper', spanish: 'Papel picado',
    title: 'A space prepared with care.',
    text: 'Delicately cut paper decorates altars and gathering places. Its patterns and movement make the welcome visible, alongside textiles, ceramics and the other objects arranged for the visit.',
    source: sources.offerings, credit: 'INPI · Paper and altar decoration',
  },
] as const;

export function renderReadingGuide(options: ReadingGuideOptions = {}): string {
  return `
  <header class="cg-header cg-shell">
    <a class="cg-wordmark" href="#reading-title" data-culture-anchor>${flower}<span lang="es">Día de<br>Muertos</span></a>
    <div class="cg-header-actions"><button id="return-world" class="cg-return">Enter the 3D journey ${arrow}</button></div>
  </header>
  <section class="cg-hero cg-shell" aria-labelledby="reading-title">
    <div class="cg-hero-copy">
      <p class="cg-eyebrow">Mexico · A living tradition · About 10 minutes to read</p>
      <h1 id="reading-title" tabindex="-1" lang="es">Día de<br><em>Muertos.</em></h1>
      <p class="cg-hero-lead">A living Mexican tradition of remembering the dead and welcoming them home.</p>
      <p class="cg-introduction">Families prepare food, flowers and offerings for loved ones who have died. In many Indigenous traditions, this is a time when their souls return for a visit. The gathering renews a relationship between generations, the living and the dead.</p>
      <div class="cg-hero-actions"><a class="cg-start" href="#cg-meaning" data-culture-anchor>Read the story ${arrow}</a><button id="reading-music" class="cg-start">Listen ♫</button></div>
      <p class="cg-trail-note">Read through the neighborhoods, altars, cemetery, and music, or jump straight back into the 3D celebration.</p>
      <p class="cg-fiction-note">The 3D city of the dead, flying companion and lantern journey are original fiction. The cultural guide describes documented practices and regional traditions.</p>
    </div>
    <figure class="cg-hero-aside"><img class="cg-cover-image" src="/assets/traditions-triptych.webp" alt="Decorated skull surrounded by marigolds and candles, an original project illustration" width="1817" height="866" fetchpriority="high"><div class="cg-cover-stamp" aria-label="November 1 and 2">01—02<small>Noviembre</small></div><figcaption class="cg-cover-caption">An imagined welcome, illustrated for this project.<br>Family, community and place shape each celebration.</figcaption></figure>
    <p class="cg-hero-source">Cultural context: ${sourceLink(sources.unesco, 'UNESCO · Indigenous festivity dedicated to the dead')}</p>
  </section>

  <div class="cg-book cg-shell">
    <aside class="cg-index">
      <nav aria-label="Guide chapters" class="cg-index-inner" tabindex="0" aria-describedby="cg-chapter-scroll-hint">
        <button class="cg-index-toggle" aria-expanded="false" aria-controls="cg-chapter-links">In this guide <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        <p class="cg-index-heading">In this guide</p><p id="cg-chapter-scroll-hint" class="cg-chapter-scroll-hint">Scroll chapters →</p>
        <ol id="cg-chapter-links">${guideChapters.map(([id, label], index) => `<li><a href="#cg-${id}" data-culture-anchor${index === 0 ? ' aria-current="location"' : ''}>${label}</a></li>`).join('')}</ol>
        <button class="cg-index-visit" data-culture-visit="home">Visit the family home ${arrow}</button>
      </nav>
    </aside>

    <div class="cg-pages">
      <section class="cg-chapter" id="cg-meaning" aria-labelledby="cg-meaning-title">
        <h2 id="cg-meaning-title" tabindex="-1">Remembrance is<br>a relationship.</h2>
        <div class="cg-prose">
          <p>Día de Muertos means “Day of the Dead.” Its home is Mexico, where Indigenous communities have long maintained relationships with ancestors through offerings and ritual. Today, home altars, cemetery visits and community gatherings express that connection in different ways. These are living practices, passed on and changed by the people who observe them.</p>
          <p class="cg-source">${sourceLink(sources.unesco, 'UNESCO · Meaning and community life')}</p>
          <h3>A history of meeting and change</h3>
          <p>The celebration grew through centuries of interaction between Indigenous traditions and Catholic observances introduced during colonization. All Saints’ Day and All Souls’ Day helped shape its November calendar. Indigenous beliefs, food offerings and local ways of remembering gave those dates distinct meanings.</p>
          <p>Later, printmaking, literature, national identity and public celebrations brought further changes. Calling the whole tradition either an unchanged ancient festival or a European import misses this layered history. Its continuity includes adaptation.</p>
          <p class="cg-source">${sourceLink(sources.history, 'UNAM · Origins and histories of the days of the dead')}</p>
        </div>
      </section>

      <section class="cg-chapter cg-season" id="cg-season" aria-labelledby="cg-season-title">
        <h2 id="cg-season-title" tabindex="-1">A season of preparation.<br>A time of return.</h2>
        <p class="cg-prose">November 1 and 2 are the best-known dates. The observance often begins with preparations in late October and may extend beyond those two days.</p>
        <ol class="cg-timeline">
          <li><div class="cg-date">Late October</div><div><h3>Prepare the welcome</h3><p>Families gather flowers, cook, arrange offerings and tend graves. Some communities dedicate additional days to different groups of the deceased.</p></div></li>
          <li><div class="cg-date"><span>1</span> November</div><div><h3>Remember the children</h3><p>Often associated with deceased children, sometimes called <span lang="es">angelitos</span>. This date also corresponds to the Catholic feast of All Saints.</p></div></li>
          <li><div class="cg-date"><span>2</span> November</div><div><h3>Remember the adults</h3><p>Often dedicated to deceased adults, alongside the Catholic commemoration of All Souls. Cemetery visits and offerings continue according to local custom.</p></div></li>
        </ol>
        <p class="cg-variation">This is an orientation, not a universal timetable. Communities and families determine whom they welcome, when they gather and how long they observe.</p>
        <p class="cg-source">${sourceLink(sources.unesco, 'UNESCO · The season')} / ${sourceLink(sources.dates, 'INAFED · November 1 and 2')}</p>
      </section>

      <section class="cg-offering-section" id="cg-ofrenda" aria-labelledby="cg-ofrenda-title">
        <div class="cg-offering-heading"><h2 id="cg-ofrenda-title" tabindex="-1">Inside an ofrenda.</h2><p>An <span lang="es">ofrenda</span> is an offering: a welcome prepared for the dead. Its arrangement may be simple or elaborate. Objects carry symbolic meanings and personal memories; there is no universal checklist or number of altar levels.</p></div>
        <figure class="cg-offering-image"><img src="/assets/traditions-triptych.webp" width="1817" height="866" loading="lazy" alt="Illustrative still lifes of marigolds and candles, a decorated sugar skull, and pan de muerto"><figcaption>Flowers, craft and food. Original project illustration; not a documentary altar.</figcaption></figure>
        <div class="cg-explorer">
          <p id="cg-explorer-instructions">Choose an object to discover its meaning.</p>
          <div class="cg-object-tabs" role="tablist" aria-label="Objects on an ofrenda" aria-describedby="cg-explorer-instructions">${objects.map((object, index) => `<button id="cg-tab-${object.id}" role="tab" aria-selected="${index === 0}" aria-controls="cg-object-${object.id}" tabindex="${index === 0 ? '0' : '-1'}" data-culture-object="${object.id}">${object.name}</button>`).join('')}</div>
          <div class="cg-object-content">${objects.map((object, index) => `<div class="cg-object-panel" id="cg-object-${object.id}" role="tabpanel" aria-labelledby="cg-tab-${object.id}" tabindex="0"${index ? ' hidden' : ''}><p class="cg-object-name" lang="es">${object.spanish}</p><h3>${object.title}</h3><p>${object.text}</p><p class="cg-source">${sourceLink(object.source, object.credit)}</p></div>`).join('')}</div>
          <button class="cg-place-link" data-culture-visit="home">See the offering in the family home ${arrow}</button>
        </div>
      </section>

      <section class="cg-chapter" id="cg-gathering" aria-labelledby="cg-gathering-title">
        <h2 id="cg-gathering-title" tabindex="-1">The work of<br>coming together.</h2>
        <div class="cg-prose">
          <p>Preparation is part of the observance. Buying flowers, making paper decorations, baking and cooking bring generations into shared work. Recipes and the remembered person’s favorite foods can make an offering unmistakably their own.</p>
          <p>Families may clean and decorate graves, carry offerings to the cemetery, pray or keep a vigil. Some gatherings include musicians, conversation and shared meals; others are quiet. A cemetery remains a place of remembrance, even when it is filled with light and sound.</p>
          <p>Music, processions and dancing also have community-specific roles. A public celebration can coexist with intimate remembrance at home. Neither tells the whole story of how everyone in Mexico observes these days.</p>
          <p class="cg-source">${sourceLink(sources.regional, 'INAH · Regional practices')} / ${sourceLink(sources.xantolo, 'UNESCO · Community music and processions')}</p>
          <button class="cg-inline-visit" data-culture-visit="plaza">Explore the imagined procession plaza ${arrow}</button>
        </div>
      </section>

      <section class="cg-chapter cg-places" id="cg-places" aria-labelledby="cg-places-title">
        <h2 id="cg-places-title" tabindex="-1">One country.<br>Many traditions.</h2>
        <p class="cg-prose">A few examples show why place matters. These descriptions introduce traditions; they do not announce a visitor program or promise access to a private observance.</p>
        <div class="cg-regions">
          <details open><summary><span>Lake Pátzcuaro</span><span class="cg-region-place">Michoacán</span></summary><div><p>In Purépecha communities around the lake, the Noche de Muertos includes offerings and cemetery vigils. Candles, flowers, food and local music connect remembrance to family and place. Each community has its own observances.</p><p class="cg-source">${sourceLink(sources.michoacan, 'INAH · Noche de Muertos in Michoacán')}</p></div></details>
          <details><summary><span>Xantolo</span><span class="cg-region-place">The Huasteca</span></summary><div><p>Xantolo brings together offerings, family altars and community performances. In some Huasteca communities, masked Huehues accompany the welcome of the dead. Characters, clothing, music and ritual responsibilities differ even between neighboring places.</p><p class="cg-source">${sourceLink(sources.xantolo, 'UNESCO · Huehues and Xantolo')}</p></div></details>
          <details><summary><span>Mixquic</span><span class="cg-region-place">Mexico City</span></summary><div><p>In San Andrés Mixquic, the Alumbrada on November 2 fills the cemetery with candlelight around flower-decorated graves. This community observance is one distinct expression within a capital that also has home offerings and public cultural displays.</p><p class="cg-source">${sourceLink(sources.dates, 'INAFED · Mixquic and regional variation')}</p></div></details>
        </div>
      </section>

      <section class="cg-chapter" id="cg-symbols" aria-labelledby="cg-symbols-title">
        <h2 id="cg-symbols-title" tabindex="-1">Why skulls?<br>Why so much color?</h2>
        <div class="cg-prose">
          <p>A <span lang="es">calavera</span> is a skull. It can also mean a playful verse about death. Sugar skulls, skeleton imagery and satirical poems make mortality visible and familiar. Their presence does not mean the person being remembered matters less.</p>
          <p>Skeletons in Mexican popular art also carry a history of social criticism. Artists such as José Guadalupe Posada used them to depict the living and question social pretensions. Their meaning extends beyond decoration.</p>
          <p>Bright colors, a loved one’s favorite song or a shared joke can sit beside sadness. Joy and grief need not cancel each other out. No one is required to feel cheerful, and no single emotional response defines a Mexican person or family.</p>
          <p class="cg-source">${sourceLink(sources.history, 'UNAM · Calaveras, satire and changing imagery')} / ${sourceLink(sources.regional, 'INAH · Calavera verses')}</p>
        </div>
      </section>

      <section class="cg-chapter cg-respect" id="cg-respect" aria-labelledby="cg-respect-title">
        <h2 id="cg-respect-title" tabindex="-1">Join with care.</h2>
        <div class="cg-prose">
          <p>Begin by listening to the people who keep the tradition. At an invited gathering, follow the host’s guidance. Ask before photographing people, an altar or a grave, and accept a refusal. Leave offerings where their makers placed them.</p>
          <p>Choose community-led opportunities and buy directly from makers when possible. A public performance and a family vigil call for different behavior. Give mourners room, and never assume that a decorated space is open for visitors.</p>
          <p>For a classroom project, name the Mexican and community sources you learn from. Explain the objects you include, distinguish your interpretation from a documented practice, and let people decide whether to share personal memories.</p>
          <button class="cg-inline-visit" data-culture-visit="cemetery">Visit the cemetery of light ${arrow}</button>
        </div>
      </section>

      <section class="cg-remembrance" aria-labelledby="cg-remembrance-title">
        ${flower}<h2 id="cg-remembrance-title">Whom do you<br>carry with you?</h2><p>A name, a recipe, a story. Remembrance can begin with something small.</p><button id="reading-candle" class="cg-candle">Leave a remembrance ${arrow}</button>
      </section>

      <details class="cg-classroom"><summary>Try this in the classroom</summary><div><p>Optional project ideas, with no advertised dates or bookings.</p><div class="cg-filters" aria-label="Classroom activity filters">${['All', 'Create', 'Discover', 'Remember'].map((filter, index) => `<button data-filter="${filter}" aria-pressed="${index === 0}">${filter}</button>`).join('')}</div><div id="reading-activities"><article class="activity" data-category="Create"><h3>Make a paper offering</h3><p>Learn about papel picado, then create an original paper pattern and explain what you learned.</p></article><article class="activity" data-category="Discover"><h3>Follow a food story</h3><p>Compare regional breads and ask how a favorite recipe can preserve a memory.</p></article><article class="activity" data-category="Remember"><h3>Share, or simply listen</h3><p>Invite an optional story, drawing or quiet moment. Listening is a complete way to take part.</p></article></div></div></details>
      ${options.learningHTML ?? ''}
      ${options.documentedEventsHTML ? `<details class="cg-classroom cg-documented"><summary>Documented cultural programs</summary><div>${options.documentedEventsHTML}</div></details>` : ''}
    </div>
  </div>
  <footer class="cg-footer cg-shell"><div><p><strong>${afterlifeFraming.label}.</strong> ${afterlifeFraming.short} ${afterlifeFraming.theatre}</p><p>This imagined neighborhood takes inspiration from Michoacán. Its residents, homes and final lantern gesture are original website interpretations, not a portrayal of a real family or a universal Mexican ritual.</p><p>Learn from the cultural institutions linked throughout the guide. The traditions belong to the communities who sustain them.</p></div><button id="reading-sources" class="cg-footer-link">Project sources & artwork ${arrow}</button><a href="#reading-title" data-culture-anchor>Back to the beginning</a></footer>`;
}

/** Returns a cleanup function for callers that replace the reading surface. */
export function initializeReadingGuide(root: HTMLElement, controls: ReadingGuideControls): () => void {
  root.classList.add('culture-guide');
  const events = new AbortController();
  const { signal } = events;
  const indexToggle = root.querySelector<HTMLButtonElement>('.cg-index-toggle');
  const objectTabs = [...root.querySelectorAll<HTMLButtonElement>('[data-culture-object]')];
  const objectPanels = [...root.querySelectorAll<HTMLElement>('.cg-object-panel')];

  const selectObject = (tab: HTMLButtonElement, focus = false) => {
    objectTabs.forEach(button => {
      const selected = button === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    objectPanels.forEach(panel => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
    if (focus) tab.focus({ preventScroll: true });
  };

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('button,a') : null;
    if (!target || !root.contains(target)) return;
    if (target.dataset.cultureVisit) controls.visit(target.dataset.cultureVisit);
    if (target.matches('[data-culture-object]')) selectObject(target as HTMLButtonElement);
    if (target === indexToggle) {
      const expanded = target.getAttribute('aria-expanded') !== 'true';
      target.setAttribute('aria-expanded', String(expanded));
      root.classList.toggle('cg-index-open', expanded);
    }
    if (target.matches('[data-culture-anchor]')) {
      const id = target.getAttribute('href')?.slice(1);
      const destination = id ? root.querySelector<HTMLElement>(`#${id}`) : null;
      if (!destination) return;
      event.preventDefault();
      const heading = destination.matches('h1,h2') ? destination : destination.querySelector<HTMLElement>('h2');
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      destination.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'start' });
      heading?.focus({ preventScroll: true });
      root.classList.remove('cg-index-open');
      indexToggle?.setAttribute('aria-expanded', 'false');
    }
    if (target.matches('[data-filter]')) {
      root.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button === target)));
      root.querySelectorAll<HTMLElement>('#reading-activities [data-category]').forEach(activity => {
        activity.hidden = target.dataset.filter !== 'All' && activity.dataset.category !== target.dataset.filter;
      });
    }
  }, { signal });

  root.addEventListener('keydown', event => {
    if (!(event.target instanceof HTMLButtonElement) || !event.target.matches('[data-culture-object]')) return;
    const current = objectTabs.indexOf(event.target);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? objectTabs.length - 1 :
      event.key === 'ArrowRight' ? (current + 1) % objectTabs.length :
      event.key === 'ArrowLeft' ? (current + objectTabs.length - 1) % objectTabs.length : -1;
    if (next < 0) return;
    event.preventDefault();
    selectObject(objectTabs[next], true);
  }, { signal });

  const chapterLinks = [...root.querySelectorAll<HTMLAnchorElement>('#cg-chapter-links a')];
  const chapters = [...root.querySelectorAll<HTMLElement>('.cg-pages > section[id]')];
  let observer: IntersectionObserver | undefined;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!visible || root.hidden) return;
      chapterLinks.forEach(link => {
        if (link.hash === `#${visible.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-10% 0px -65% 0px', threshold: 0 });
    chapters.forEach(chapter => observer!.observe(chapter));
  }
  return () => { events.abort(); observer?.disconnect(); };
}
