import {
  ADVENTURE_CHAPTERS,
  ADVENTURE_QUESTS,
  BRIDGE_MATH_CHALLENGES,
  FORGOTTEN_MEMORIES,
  OFRENDA_ITEMS,
  OPTIONAL_COLLECTIBLES,
  WORLD_INTERACTABLES,
} from './data.mjs';

export const SAVE_KEY = 'dia-night-of-memories-save-v1';
export const SAVE_VERSION = 1;

const uniq = list => [...new Set(Array.isArray(list) ? list.filter(x => typeof x === 'string') : [])];
const clamp = (v, min, max) => Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));

export function createDefaultSettings() {
  return {
    graphicsPreset: 'auto', // 'low' | 'medium' | 'high' | 'cinematic' | 'auto'
    cameraSensitivity: 1.0,
    reducedMotion: false,
    thirdPerson: true,
    platformAssist: false,
    rhythmAssist: false,
    calibrationMs: 0,
    musicVolume: 0.8,
    sfxVolume: 0.85,
    touchControls: 'auto', // 'auto' | 'on' | 'off'
  };
}

export function createInitialAdventureState() {
  const ch1 = ADVENTURE_CHAPTERS[0];
  return {
    version: SAVE_VERSION,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    playtimeSec: 0,
    chapter: 'ch1',
    currentWorld: 'living', // 'living' | 'afterlife'
    checkpoint: {
      world: ch1.world,
      position: [...ch1.spawn],
      yaw: ch1.yaw,
    },
    tutorial: {
      moved: false,
      looked: false,
      interacted: false,
      openedJournal: false,
      completed: false,
      skipped: false,
    },
    flags: {
      readInvitation: false,
      metElena: false,
      metMateo: false,
      metCamila: false,
      crossedBridge: false,
      finaleSeen: false,
    },
    activeQuestId: 'q1_invitation',
    acceptedQuests: ['q1_invitation'],
    completedQuests: /** @type {string[]} */ ([]),
    collectedFlowerBundles: /** @type {string[]} */ ([]),
    collectedBakeryItems: /** @type {string[]} */ ([]),
    litLanternSwitches: /** @type {string[]} */ ([]),
    papelPicado: {
      customized: false,
      paletteId: 'marigold-indigo',
      patternId: 'calavera-joy',
      colorModeId: 'rgb-24',
    },
    festivalReadiness: 0,
    collectedOfrendaItems: /** @type {string[]} */ ([]),
    placedOfrendaItems: /** @type {string[]} */ ([]),
    bridgeMath: {
      trajectory: false,
      arch: false,
      linear: false,
      crossedPlatforms: false,
      params: {
        trajA: -0.3,
        trajH: 5.0,
        trajK: 3.0,
        archA: -0.25,
        archH: 13.5,
        archK: 2.5,
        linM: 0.1,
        linB: -1.0,
      },
    },
    restoredMemories: /** @type {string[]} */ ([]),
    rhythmCompleted: false,
    rhythmStats: {
      plays: 0,
      bestScore: 0,
      bestAccuracy: 0,
      maxCombo: 0,
      bestRank: 'Unplayed',
      instrument: 'guitar',
      difficulty: 'standard',
    },
    academicCompleted: {
      ela: false,
      science: false,
      ict: false,
      math: false,
      social: false,
      languages: false,
    },
    filmContinuity: {
      inspectedPoster: false,
      inspectedBrochure: false,
      learnedTimeline: false,
      metMokhles: false,
      metMaya: false,
      inspectedSciencePoster: false,
      completedOmarScience: false,
      inspectedMathPoster: false,
      completedBridgeCarSections: /** @type {string[]} */ ([]),
      completedBridgeCar: false,
      completedSaraFrench: false,
      reviewedGermanContent: false,
      metMalek: false,
    },
    collectibles: /** @type {string[]} */ ([]),
    inventory: [
      {
        id: 'inv_festival_map',
        name: 'Town & Spirit Street Pocket Map',
        category: 'Festival Supplies',
        protected: true,
        icon: '🗺️',
        description: 'Marks festival districts, remembrance checkpoints, and active quest beacons.',
      },
    ],
    achievements: /** @type {string[]} */ ([]),
    settings: createDefaultSettings(),
  };
}

/**
 * Computes deterministic Festival Readiness (0, 25, 50, 75, 100) from the four
 * town preparation quests.
 */
export function computeFestivalReadiness(state) {
  let score = 0;
  if (state.completedQuests?.includes('q3_flowers')) score += 25;
  if (state.completedQuests?.includes('q3_bakery')) score += 25;
  if (state.completedQuests?.includes('q3_workshop') || state.papelPicado?.customized) score += 25;
  if (state.completedQuests?.includes('q3_lanterns') || (state.litLanternSwitches?.length ?? 0) >= 3) score += 25;
  return clamp(score, 0, 100);
}

/**
 * Evaluates a user's mathematical parameters for Chapter 5 ("The Bridge of Destiny")
 * and returns clear diagnostic coaching if not yet aligned.
 */
export function evaluateBridgeMechanism(kind, input) {
  if (kind === 'trajectory') {
    const cfg = BRIDGE_MATH_CHALLENGES.trajectory;
    const a = Number(input.a);
    const h = Number(input.h);
    const k = Number(input.k);
    const da = Math.abs(a - cfg.target.a);
    const dh = Math.abs(h - cfg.target.h);
    const dk = Math.abs(k - cfg.target.k);
    const yAt4 = a * (4 - h) ** 2 + k;
    const yAt8 = a * (8 - h) ** 2 + k;
    if (a >= 0) {
      return {
        ok: false,
        yAt4,
        yAt8,
        hint: 'Since the marigold arc opens downward over a maximum vertex, curvature a must be negative (try a = -0.5).',
      };
    }
    if (dh > cfg.tolerances.h || dk > cfg.tolerances.k) {
      return {
        ok: false,
        yAt4,
        yAt8,
        hint: `Place the vertex (h, k) at (${cfg.target.h}, ${cfg.target.k}) so the axis of symmetry sits at x = 6 with peak height 4.`,
      };
    }
    if (da > cfg.tolerances.a) {
      return {
        ok: false,
        yAt4,
        yAt8,
        hint: `At x = 4, your curve gives y = ${yAt4.toFixed(2)} instead of y = 2. Set a = -0.5 so -0.5(4 - 6)² + 4 = 2.`,
      };
    }
    return {
      ok: true,
      yAt4,
      yAt8,
      equation: 'y = -0.5(x - 6)² + 4',
      hint: 'Aligned! Vertex (6, 4), axis of symmetry x = 6, and continuous join at (4, 2) & (8, 2).',
    };
  }

  if (kind === 'arch') {
    const cfg = BRIDGE_MATH_CHALLENGES.arch;
    const a = Number(input.a);
    const h = Number(input.h);
    const k = Number(input.k);
    const yLeft = a * (12 - h) ** 2 + k;
    const yRight = a * (16 - h) ** 2 + k;
    if (a >= 0) {
      return {
        ok: false,
        yLeft,
        yRight,
        hint: 'A supporting bridge arch crowns at the center and curves downward to its piers: choose negative a (-0.5).',
      };
    }
    if (Math.abs(h - cfg.target.h) > cfg.tolerances.h) {
      return {
        ok: false,
        yLeft,
        yRight,
        hint: 'The midpoint between x = 12 and x = 16 is h = 14 (axis of symmetry x = 14).',
      };
    }
    if (Math.abs(k - cfg.target.k) > cfg.tolerances.k) {
      return {
        ok: false,
        yLeft,
        yRight,
        hint: 'Set vertex height k = 3 so the central arch crowns 3 units above the base.',
      };
    }
    if (Math.abs(a - cfg.target.a) > cfg.tolerances.a) {
      return {
        ok: false,
        yLeft,
        yRight,
        hint: `At the piers (x = 12, 16), your arch is at y = ${yLeft.toFixed(2)} instead of y = 1. Use a = -0.5.`,
      };
    }
    return {
      ok: true,
      yLeft,
      yRight,
      equation: 'y = -0.5(x - 14)² + 3',
      hint: 'Central Arch locked! Continuous piecewise joins verified at (12, 1) and (16, 1).',
    };
  }

  if (kind === 'linear') {
    const cfg = BRIDGE_MATH_CHALLENGES.linear;
    const m = Number(input.m);
    const b = Number(input.b);
    const yLeft = m * 16 + b;
    const yRight = m * 20 + b;
    if (Math.abs(m - cfg.target.m) > cfg.tolerances.m) {
      return {
        ok: false,
        yLeft,
        yRight,
        hint: 'Compute slope m = (2 - 1) / (20 - 16) = 1 / 4 = 0.25.',
      };
    }
    if (Math.abs(b - cfg.target.b) > cfg.tolerances.b) {
      return {
        ok: false,
        yLeft,
        yRight,
        hint: `Slope is right, but at x = 16 your ramp starts at y = ${yLeft.toFixed(2)} instead of y = 1. Solve 1 = 0.25(16) + b ⇒ b = -3.`,
      };
    }
    return {
      ok: true,
      yLeft,
      yRight,
      equation: 'y = 0.25x - 3',
      hint: 'Linear Ascent Walkway aligned! Smooth ramp from (16, 1) up to (20, 2).',
    };
  }

  return { ok: false, hint: 'Unknown bridge mechanism.' };
}

/**
 * Migrates older or partial save payloads to the current schema safely.
 */
export function migrateSavePayload(raw) {
  const base = createInitialAdventureState();
  if (!raw || typeof raw !== 'object') return base;

  const merged = {
    ...base,
    version: SAVE_VERSION,
    startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : base.startedAt,
    updatedAt: Date.now(),
    playtimeSec: clamp(raw.playtimeSec ?? 0, 0, 1e7),
    chapter: ADVENTURE_CHAPTERS.some(c => c.id === raw.chapter) ? raw.chapter : base.chapter,
    currentWorld: raw.currentWorld === 'afterlife' ? 'afterlife' : 'living',
    checkpoint:
      raw.checkpoint &&
      (raw.checkpoint.world === 'living' || raw.checkpoint.world === 'afterlife') &&
      Array.isArray(raw.checkpoint.position) &&
      raw.checkpoint.position.length === 3 &&
      raw.checkpoint.position.every(Number.isFinite)
        ? {
            world: raw.checkpoint.world,
            position: raw.checkpoint.position.map(Number),
            yaw: Number.isFinite(raw.checkpoint.yaw) ? raw.checkpoint.yaw : 0,
          }
        : base.checkpoint,
    tutorial: { ...base.tutorial, ...(raw.tutorial && typeof raw.tutorial === 'object' ? raw.tutorial : {}) },
    flags: { ...base.flags, ...(raw.flags && typeof raw.flags === 'object' ? raw.flags : {}) },
    activeQuestId:
      typeof raw.activeQuestId === 'string' && ADVENTURE_QUESTS.some(q => q.id === raw.activeQuestId)
        ? raw.activeQuestId
        : base.activeQuestId,
    acceptedQuests: uniq(['q1_invitation', ...(raw.acceptedQuests ?? [])]),
    completedQuests: uniq(raw.completedQuests),
    collectedFlowerBundles: uniq(raw.collectedFlowerBundles),
    collectedBakeryItems: uniq(raw.collectedBakeryItems),
    litLanternSwitches: uniq(raw.litLanternSwitches),
    papelPicado: {
      ...base.papelPicado,
      ...(raw.papelPicado && typeof raw.papelPicado === 'object' ? raw.papelPicado : {}),
    },
    collectedOfrendaItems: uniq([
      ...(Array.isArray(raw.collectedOfrendaItems) ? raw.collectedOfrendaItems : []),
      ...(Array.isArray(raw.placedOfrendaItems) ? raw.placedOfrendaItems : []),
    ]).filter(id => OFRENDA_ITEMS.some(o => o.id === id)),
    placedOfrendaItems: uniq(raw.placedOfrendaItems).filter(id => OFRENDA_ITEMS.some(o => o.id === id)),
    bridgeMath: {
      ...base.bridgeMath,
      ...(raw.bridgeMath && typeof raw.bridgeMath === 'object' ? raw.bridgeMath : {}),
      params: {
        ...base.bridgeMath.params,
        ...(raw.bridgeMath?.params && typeof raw.bridgeMath.params === 'object' ? raw.bridgeMath.params : {}),
      },
    },
    restoredMemories: uniq(raw.restoredMemories),
    rhythmCompleted: Boolean(raw.rhythmCompleted),
    rhythmStats: {
      ...base.rhythmStats,
      ...(raw.rhythmStats && typeof raw.rhythmStats === 'object' ? raw.rhythmStats : {}),
    },
    academicCompleted: {
      ...base.academicCompleted,
      ...(raw.academicCompleted && typeof raw.academicCompleted === 'object' ? raw.academicCompleted : {}),
    },
    filmContinuity: {
      ...base.filmContinuity,
      ...(raw.filmContinuity && typeof raw.filmContinuity === 'object' ? raw.filmContinuity : {}),
      completedBridgeCarSections: uniq(raw.filmContinuity?.completedBridgeCarSections),
    },
    collectibles: uniq(raw.collectibles),
    inventory: Array.isArray(raw.inventory) && raw.inventory.length > 0 ? raw.inventory : base.inventory,
    achievements: uniq(raw.achievements),
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
      cameraSensitivity: clamp(raw.settings?.cameraSensitivity ?? 1.0, 0.35, 2.2),
      calibrationMs: clamp(raw.settings?.calibrationMs ?? 0, -100, 100),
      musicVolume: clamp(raw.settings?.musicVolume ?? 0.8, 0, 1),
      sfxVolume: clamp(raw.settings?.sfxVolume ?? 0.85, 0, 1),
    },
  };

  merged.festivalReadiness = computeFestivalReadiness(merged);
  return reconcileState(merged);
}

/**
 * Reconciles derived quest completions, inventory entries, chapters, and achievements
 * idempotently so out-of-order player actions never soft-lock progression.
 */
export function reconcileState(state) {
  const addItem = (id, name, category, icon, description, isProtected = true) => {
    if (!state.inventory.some(item => item.id === id)) {
      state.inventory.push({ id, name, category, protected: isProtected, icon, description });
    }
  };
  const completeQuest = qid => {
    if (!state.acceptedQuests.includes(qid)) state.acceptedQuests.push(qid);
    if (!state.completedQuests.includes(qid)) state.completedQuests.push(qid);
  };
  const awardAchievement = id => {
    if (!state.achievements.includes(id)) state.achievements.push(id);
  };

  // Tutorial reconciliation
  if (
    state.tutorial.skipped ||
    (state.tutorial.moved && state.tutorial.looked && state.tutorial.interacted && state.tutorial.openedJournal)
  ) {
    state.tutorial.completed = true;
  }

  // Chapter 1 quest
  if (state.flags.readInvitation && state.flags.metElena) {
    completeQuest('q1_invitation');
    state.academicCompleted.social = true;
  }

  // Chapter 2 quest
  if (state.flags.metMateo) {
    completeQuest('q2_town_welcome');
  }

  // Lantern circuit auto-completes at 3 switches
  if (state.litLanternSwitches.length >= 3) {
    completeQuest('q3_lanterns');
  }

  // Papel Picado workshop auto-completes
  if (state.papelPicado.customized) {
    completeQuest('q3_workshop');
    state.academicCompleted.ict = true;
  }

  // Sync inventory for collected ofrenda items
  for (const oid of state.collectedOfrendaItems) {
    const def = OFRENDA_ITEMS.find(o => o.id === oid);
    if (def) {
      addItem(def.id, def.name, def.category, def.icon, def.story, true);
    }
  }

  // Sync inventory for restored memories
  for (const mid of state.restoredMemories) {
    const def = FORGOTTEN_MEMORIES.find(m => m.id === mid);
    if (def) {
      addItem(def.id, def.title, 'Memory Fragments', '✨', def.vignetteText, true);
    }
  }

  // Sync inventory for optional collectibles
  for (const cid of state.collectibles) {
    const def = OPTIONAL_COLLECTIBLES.find(c => c.id === cid);
    if (def) {
      addItem(def.id, def.name, 'Optional Collectibles', '🏵️', def.fact, false);
    }
  }

  // Sync Film Continuity keepsake documents into protected satchel
  if (state.filmContinuity?.inspectedBrochure) {
    addItem(
      'inv_film_brochure',
      'Class 10E Tri-Fold Invitation Brochure',
      'Project Deliverables',
      '📜',
      'Two-sided invitation pamphlet & 1848–2021 cultural timeline presented by Mokhles at the angled stone arch.',
      true
    );
  }
  if (state.filmContinuity?.inspectedSciencePoster) {
    addItem(
      'inv_film_science_poster',
      'A3 Science Poster (206 Bones & Chemistry)',
      'Project Deliverables',
      '🦴',
      'Omar’s biology & preservation chemistry reference: 16 labelled skeletal regions, 3 joint types, and hydroxyapatite/collagen.',
      true
    );
  }
  if (state.filmContinuity?.inspectedMathPoster || state.filmContinuity?.completedBridgeCar) {
    addItem(
      'inv_film_math_poster',
      'Task Sheet 2 · Six-Function Bridge Proof',
      'Project Deliverables',
      '📐',
      'Hazem’s verified 3 linear + 3 quadratic piecewise bridge derivations (0 ≤ x ≤ 24) and car jump measurements.',
      true
    );
  }

  // Festival Readiness
  state.festivalReadiness = computeFestivalReadiness(state);
  if (state.festivalReadiness >= 100) {
    awardAchievement('ach_festival_100');
  }

  // Chapter 4 Ofrenda
  if (state.placedOfrendaItems.length >= 6) {
    completeQuest('q4_ofrenda');
    awardAchievement('ach_ofrenda_complete');
  }

  // Chapter 5 Math Bridge (unlocked via either 3D curve sliders OR Hazem's 6-Function Bridge Car Game)
  if (state.filmContinuity?.completedBridgeCar) {
    state.bridgeMath.trajectory = true;
    state.bridgeMath.arch = true;
    state.bridgeMath.linear = true;
    state.bridgeMath.params = {
      trajA: -0.5,
      trajH: 6,
      trajK: 4,
      archA: -0.5,
      archH: 14,
      archK: 3,
      linM: 0.25,
      linB: -3,
    };
  }
  if (state.bridgeMath.trajectory && state.bridgeMath.arch && state.bridgeMath.linear) {
    state.academicCompleted.math = true;
    awardAchievement('ach_math_architect');
    if (state.bridgeMath.crossedPlatforms || state.flags.crossedBridge || state.filmContinuity?.completedBridgeCar) {
      completeQuest('q5_bridge');
    }
  }

  // Chapter 6 & 7 Afterlife arrival
  if (state.flags.crossedBridge || state.currentWorld === 'afterlife') {
    completeQuest('q6_crossing');
  }
  if (state.flags.metCamila) {
    completeQuest('q7_city_welcome');
  }

  // Chapter 8 Memories
  if (state.restoredMemories.length >= 4) {
    completeQuest('q8_memories');
    awardAchievement('ach_memories_restored');
  }

  // Chapter 9 Rhythm
  if (state.rhythmCompleted) {
    completeQuest('q9_rhythm');
    awardAchievement('ach_stage_performer');
  }

  // Chapter 10 Finale
  if (state.flags.finaleSeen) {
    completeQuest('q10_finale');
    awardAchievement('ach_night_of_memories');
  }

  // Academic side quests
  if (state.academicCompleted.ela) completeQuest('sq_ela_invitation');
  if (state.academicCompleted.science) completeQuest('sq_bio_chem');
  if (state.academicCompleted.languages) completeQuest('sq_french_german');
  if (
    state.academicCompleted.ela &&
    state.academicCompleted.science &&
    state.academicCompleted.ict &&
    state.academicCompleted.math &&
    state.academicCompleted.languages
  ) {
    awardAchievement('ach_renaissance_scholar');
  }
  if (state.collectibles.length >= OPTIONAL_COLLECTIBLES.length) {
    awardAchievement('ach_all_collectibles');
  }

  // Advance active chapter & active main quest smoothly when current main quest finishes
  const orderedMain = [
    ['ch1', 'q1_invitation'],
    ['ch2', 'q2_town_welcome'],
    ['ch3', 'q3_flowers'],
    ['ch4', 'q4_ofrenda'],
    ['ch5', 'q5_bridge'],
    ['ch6', 'q6_crossing'],
    ['ch7', 'q7_city_welcome'],
    ['ch8', 'q8_memories'],
    ['ch9', 'q9_rhythm'],
    ['ch10', 'q10_finale'],
  ];

  // Determine highest unlocked chapter progression naturally
  if (state.flags.finaleSeen || (state.rhythmCompleted && state.currentWorld === 'living')) {
    state.chapter = 'ch10';
  } else if (state.restoredMemories.length >= 4 && state.currentWorld === 'afterlife') {
    state.chapter = 'ch9';
  } else if (state.flags.metCamila && state.currentWorld === 'afterlife') {
    state.chapter = 'ch8';
  } else if (state.currentWorld === 'afterlife') {
    state.chapter = state.flags.crossedBridge ? 'ch7' : 'ch6';
  } else if (state.placedOfrendaItems.length >= 6) {
    state.chapter = 'ch5';
  } else if (
    (state.flags.metElena && state.flags.metMateo && state.festivalReadiness >= 100) ||
    state.placedOfrendaItems.length >= 4
  ) {
    state.chapter = 'ch4';
  } else if (state.flags.metMateo) {
    state.chapter = 'ch3';
  } else if (state.flags.metElena) {
    state.chapter = 'ch2';
  }

  // Ensure next main quest is accepted & active if current active quest is already complete
  if (state.completedQuests.includes(state.activeQuestId)) {
    for (const [, qid] of orderedMain) {
      if (!state.completedQuests.includes(qid)) {
        if (!state.acceptedQuests.includes(qid)) state.acceptedQuests.push(qid);
        state.activeQuestId = qid;
        break;
      }
    }
  }

  return state;
}

/**
 * Controller wrapping Adventure State + Event Bus + Safe Versioned LocalStorage.
 * @param {{ storage?: any; bus?: any }} [options]
 */
export function createAdventureStore({ storage = globalThis.localStorage, bus = undefined } = {}) {
  let state = createInitialAdventureState();
  let storageAvailable = true;
  let storageWarning = null;

  function checkStorage() {
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
      storageAvailable = false;
      storageWarning = 'Local browser storage is unavailable; your progress will remain active for this session only.';
      return false;
    }
    try {
      storage.getItem(SAVE_KEY);
      return true;
    } catch {
      storageAvailable = false;
      storageWarning = 'Local browser storage is blocked in this tab; your progress will remain active for this session only.';
      return false;
    }
  }
  checkStorage();

  function load() {
    if (!checkStorage()) return { loaded: false, state, warning: storageWarning };
    try {
      const rawText = storage.getItem(SAVE_KEY);
      if (!rawText) {
        return { loaded: false, state, warning: null };
      }
      const parsed = JSON.parse(rawText);
      state = migrateSavePayload(parsed);
      bus?.emit('state:loaded', state);
      return { loaded: true, state, warning: null };
    } catch {
      storageWarning = 'Saved adventure data looked damaged, so a fresh Night of Memories session was prepared safely.';
      state = createInitialAdventureState();
      return { loaded: false, state, warning: storageWarning };
    }
  }

  function save() {
    state.updatedAt = Date.now();
    reconcileState(state);
    if (!checkStorage()) {
      return { saved: false, warning: storageWarning };
    }
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(state));
      bus?.emit('state:saved', state);
      return { saved: true, warning: null };
    } catch {
      storageAvailable = false;
      storageWarning = 'Browser storage quota or privacy mode blocked saving; session progress continues in memory.';
      return { saved: false, warning: storageWarning };
    }
  }

  function deleteSave({ confirmed = false } = {}) {
    if (!confirmed) {
      return { deleted: false, reason: 'Confirmation required before deleting saved adventure progress.' };
    }
    if (checkStorage()) {
      try {
        storage.removeItem(SAVE_KEY);
      } catch {
        // Ignore storage removal errors in restricted environments
      }
    }
    state = createInitialAdventureState();
    bus?.emit('state:reset', state);
    return { deleted: true, state };
  }

  function hasSavedGame() {
    if (!checkStorage()) return false;
    try {
      return Boolean(storage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  /**
   * @param {(s: ReturnType<typeof createInitialAdventureState>) => void} mutator
   * @param {{ autosave?: boolean }} [opts]
   */
  function mutate(mutator, { autosave = true } = {}) {
    mutator(state);
    reconcileState(state);
    if (autosave) save();
    bus?.emit('state:changed', state);
    return state;
  }

  function discardInventoryItem(itemId) {
    const item = state.inventory.find(i => i.id === itemId);
    if (!item) return { ok: false, reason: 'Item not found in inventory.' };
    if (item.protected) {
      return { ok: false, reason: 'Quest and memorial keepsakes are protected and cannot be discarded.' };
    }
    mutate(s => {
      s.inventory = s.inventory.filter(i => i.id !== itemId);
    });
    return { ok: true };
  }

  function pickupWorldItem(interactableOrId) {
    const interactable =
      typeof interactableOrId === 'string'
        ? WORLD_INTERACTABLES.find(w => w.id === interactableOrId)
        : interactableOrId;
    if (!interactable) return { ok: false };
    let message = '';
    mutate(s => {
      s.tutorial.interacted = true;
      if (interactable.questId === 'q3_flowers') {
        if (!s.acceptedQuests.includes('q3_flowers')) s.acceptedQuests.push('q3_flowers');
        if (!s.collectedFlowerBundles.includes(interactable.id)) {
          s.collectedFlowerBundles.push(interactable.id);
          message = `Collected ${interactable.name} (${s.collectedFlowerBundles.length}/3)`;
        } else {
          message = 'Already collected this marigold bundle.';
        }
      } else if (interactable.questId === 'q3_bakery') {
        if (!s.acceptedQuests.includes('q3_bakery')) s.acceptedQuests.push('q3_bakery');
        if (!s.collectedBakeryItems.includes(interactable.id)) {
          s.collectedBakeryItems.push(interactable.id);
          message = `Collected ${interactable.name} (${s.collectedBakeryItems.length}/3)`;
        } else {
          message = 'Already collected this bakery ingredient.';
        }
      }
    });
    bus?.emit('toast', { text: message });
    return { ok: true, message };
  }

  function pickupOfrendaItem(ofrendaId) {
    const def = OFRENDA_ITEMS.find(o => o.id === ofrendaId);
    if (!def) return { ok: false };
    let newlyAdded = false;
    mutate(s => {
      s.tutorial.interacted = true;
      if (!s.acceptedQuests.includes('q4_ofrenda')) s.acceptedQuests.push('q4_ofrenda');
      if (!s.collectedOfrendaItems.includes(ofrendaId)) {
        s.collectedOfrendaItems.push(ofrendaId);
        newlyAdded = true;
      }
    });
    if (newlyAdded) {
      bus?.emit('toast', { text: `Recovered Memorial Offering: ${def.name} (${state.collectedOfrendaItems.length}/6)` });
    }
    return { ok: true, newlyAdded, item: def };
  }

  function placeAvailableOfrendaItems() {
    const unplaced = state.collectedOfrendaItems.filter(id => !state.placedOfrendaItems.includes(id));
    if (unplaced.length === 0) {
      return { placed: [], totalPlaced: state.placedOfrendaItems.length };
    }
    mutate(s => {
      for (const id of unplaced) {
        if (!s.placedOfrendaItems.includes(id)) s.placedOfrendaItems.push(id);
      }
    });
    bus?.emit('ofrenda:placed', { newlyPlaced: unplaced, totalPlaced: state.placedOfrendaItems.length });
    return { placed: unplaced, totalPlaced: state.placedOfrendaItems.length };
  }

  function toggleLanternSwitch(switchId) {
    let count = 0;
    let newlyLit = false;
    mutate(s => {
      s.tutorial.interacted = true;
      if (!s.acceptedQuests.includes('q3_lanterns')) s.acceptedQuests.push('q3_lanterns');
      if (!s.litLanternSwitches.includes(switchId)) {
        s.litLanternSwitches.push(switchId);
        newlyLit = true;
      }
      count = s.litLanternSwitches.length;
    });
    bus?.emit('lanterns:updated', { switchId, count, newlyLit, readiness: state.festivalReadiness });
    return { ok: true, newlyLit, count, readiness: state.festivalReadiness };
  }

  function savePapelPicadoDesign({ paletteId, patternId, colorModeId }) {
    mutate(s => {
      s.papelPicado = {
        customized: true,
        paletteId: paletteId || s.papelPicado.paletteId,
        patternId: patternId || s.papelPicado.patternId,
        colorModeId: colorModeId || s.papelPicado.colorModeId,
      };
    });
    bus?.emit('papel-picado:updated', state.papelPicado);
    return state.papelPicado;
  }

  function submitBridgeMechanism(kind, params) {
    const res = evaluateBridgeMechanism(kind, params);
    mutate(s => {
      if (kind === 'trajectory') {
        s.bridgeMath.params.trajA = Number(params.a);
        s.bridgeMath.params.trajH = Number(params.h);
        s.bridgeMath.params.trajK = Number(params.k);
        if (res.ok) s.bridgeMath.trajectory = true;
      } else if (kind === 'arch') {
        s.bridgeMath.params.archA = Number(params.a);
        s.bridgeMath.params.archH = Number(params.h);
        s.bridgeMath.params.archK = Number(params.k);
        if (res.ok) s.bridgeMath.arch = true;
      } else if (kind === 'linear') {
        s.bridgeMath.params.linM = Number(params.m);
        s.bridgeMath.params.linB = Number(params.b);
        if (res.ok) s.bridgeMath.linear = true;
      }
    });
    bus?.emit('bridge:updated', { kind, result: res, bridgeMath: state.bridgeMath });
    return res;
  }

  function completeBridgeCarDrive(sections = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6']) {
    mutate(s => {
      s.filmContinuity.inspectedMathPoster = true;
      s.filmContinuity.completedBridgeCarSections = uniq([
        ...s.filmContinuity.completedBridgeCarSections,
        ...sections,
      ]);
      if (s.filmContinuity.completedBridgeCarSections.length >= 6) {
        s.filmContinuity.completedBridgeCar = true;
      }
      s.bridgeMath.trajectory = true;
      s.bridgeMath.arch = true;
      s.bridgeMath.linear = true;
      s.bridgeMath.crossedPlatforms = true;
      s.academicCompleted.math = true;
    });
    bus?.emit('bridge:updated', { kind: 'car-bridge', result: { ok: true }, bridgeMath: state.bridgeMath });
    return { ok: true, bridgeMath: state.bridgeMath, filmContinuity: state.filmContinuity };
  }

  function completeMemory(memoryId) {
    const def = FORGOTTEN_MEMORIES.find(m => m.id === memoryId);
    if (!def) return { ok: false };
    mutate(s => {
      if (!s.acceptedQuests.includes('q8_memories')) s.acceptedQuests.push('q8_memories');
      if (!s.restoredMemories.includes(memoryId)) {
        s.restoredMemories.push(memoryId);
      }
    });
    bus?.emit('memory:restored', { memoryId, total: state.restoredMemories.length, memory: def });
    return { ok: true, memory: def, total: state.restoredMemories.length };
  }

  function recordRhythmPerformance({ score, accuracy, maxCombo, rank, instrument, difficulty, practice = false }) {
    mutate(s => {
      if (!practice) {
        s.rhythmCompleted = true;
      }
      s.rhythmStats.plays += 1;
      s.rhythmStats.instrument = instrument || s.rhythmStats.instrument;
      s.rhythmStats.difficulty = difficulty || s.rhythmStats.difficulty;
      if (score > s.rhythmStats.bestScore) s.rhythmStats.bestScore = Math.round(score);
      if (accuracy > s.rhythmStats.bestAccuracy) s.rhythmStats.bestAccuracy = Math.round(accuracy * 10) / 10;
      if (maxCombo > s.rhythmStats.maxCombo) s.rhythmStats.maxCombo = maxCombo;
      if (score >= s.rhythmStats.bestScore || s.rhythmStats.bestRank === 'Unplayed') {
        s.rhythmStats.bestRank = rank || 'Festival Performer';
      }
    });
    bus?.emit('rhythm:completed', state.rhythmStats);
    return state.rhythmStats;
  }

  function collectOptionalToken(tokenId) {
    const def = OPTIONAL_COLLECTIBLES.find(c => c.id === tokenId);
    if (!def) return { ok: false };
    let newlyAdded = false;
    mutate(s => {
      if (!s.collectibles.includes(tokenId)) {
        s.collectibles.push(tokenId);
        newlyAdded = true;
      }
    });
    if (newlyAdded) {
      bus?.emit('toast', { text: `Discovered ${def.name} (${state.collectibles.length}/${OPTIONAL_COLLECTIBLES.length})` });
    }
    return { ok: true, newlyAdded, collectible: def };
  }

  /**
   * Jump directly to any Chapter (1..10) for Chapter Replay, Teacher Review, or Presentation!
   * Sets prerequisite flags non-destructively so the target chapter is immediately playable.
   */
  function jumpToChapter(chapterId) {
    const target = ADVENTURE_CHAPTERS.find(c => c.id === chapterId);
    if (!target) return null;
    mutate(s => {
      const idx = target.number;
      if (idx >= 2) {
        s.tutorial.skipped = true;
        s.flags.readInvitation = true;
        s.flags.metElena = true;
      }
      if (idx >= 3) {
        s.flags.metMateo = true;
      }
      if (idx >= 4) {
        for (const qid of ['q3_flowers', 'q3_bakery', 'q3_workshop', 'q3_lanterns']) {
          if (!s.completedQuests.includes(qid)) s.completedQuests.push(qid);
        }
        s.papelPicado.customized = true;
        s.litLanternSwitches = ['prep_lantern_1', 'prep_lantern_2', 'prep_lantern_3'];
      }
      if (idx >= 5) {
        for (const item of OFRENDA_ITEMS) {
          if (!s.collectedOfrendaItems.includes(item.id)) s.collectedOfrendaItems.push(item.id);
          if (!s.placedOfrendaItems.includes(item.id)) s.placedOfrendaItems.push(item.id);
        }
      }
      if (idx >= 6) {
        s.bridgeMath.trajectory = true;
        s.bridgeMath.arch = true;
        s.bridgeMath.linear = true;
        s.bridgeMath.crossedPlatforms = true;
        s.flags.crossedBridge = idx >= 7;
      }
      if (idx >= 8) {
        s.flags.metCamila = true;
      }
      if (idx >= 9) {
        for (const mem of FORGOTTEN_MEMORIES) {
          if (!s.restoredMemories.includes(mem.id)) s.restoredMemories.push(mem.id);
        }
      }
      if (idx >= 10) {
        s.rhythmCompleted = true;
      }
      s.chapter = target.id;
      s.currentWorld = target.world;
      s.activeQuestId = target.questId;
      if (!s.acceptedQuests.includes(target.questId)) s.acceptedQuests.push(target.questId);
      s.checkpoint = {
        world: target.world,
        position: [...target.spawn],
        yaw: target.yaw,
      };
    });
    // Ensure replay of earlier chapters keeps the requested chapter & active quest
    state.chapter = target.id;
    state.currentWorld = target.world;
    state.activeQuestId = target.questId;
    save();
    bus?.emit('state:changed', state);
    bus?.emit('chapter:jumped', { chapter: target, state });
    return target;
  }

  function getCompletionSummary() {
    const academicCount = Object.values(state.academicCompleted).filter(Boolean).length;
    return {
      chapter: state.chapter,
      playtimeSec: Math.round(state.playtimeSec),
      completedQuestsCount: state.completedQuests.length,
      totalQuestsCount: ADVENTURE_QUESTS.length,
      festivalReadiness: state.festivalReadiness,
      ofrendaPlaced: state.placedOfrendaItems.length,
      memoriesRestored: state.restoredMemories.length,
      rhythmStats: { ...state.rhythmStats },
      academicCompletedCount: academicCount,
      academicTotal: 6,
      collectiblesCount: state.collectibles.length,
      collectiblesTotal: OPTIONAL_COLLECTIBLES.length,
      achievements: [...state.achievements],
    };
  }

  return {
    getState: () => state,
    isStorageAvailable: () => storageAvailable,
    getStorageWarning: () => storageWarning,
    hasSavedGame,
    load,
    save,
    deleteSave,
    mutate,
    discardInventoryItem,
    pickupWorldItem,
    pickupOfrendaItem,
    placeAvailableOfrendaItems,
    toggleLanternSwitch,
    savePapelPicadoDesign,
    submitBridgeMechanism,
    completeBridgeCarDrive,
    completeMemory,
    recordRhythmPerformance,
    collectOptionalToken,
    jumpToChapter,
    getCompletionSummary,
  };
}
