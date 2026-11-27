import './styles.css';
import { createEventBus } from './event-bus.mjs';
import {
  ACADEMIC_LAB_DATA,
  ADVENTURE_CHAPTERS,
  ADVENTURE_CLOSING_MESSAGE,
  ADVENTURE_NPCS,
  ADVENTURE_QUESTS,
  ADVENTURE_TITLE,
  BRIDGE_MATH_CHALLENGES,
  CINEMATIC_LOCATIONS,
  CINEMATIC_SHOTS,
  CULTURAL_NOTE,
  FESTIVAL_READINESS_MILESTONES,
  FILM_GAME_CONTINUITY_SCENES,
  FORGOTTEN_MEMORIES,
  OFRENDA_ITEMS,
  OPTIONAL_COLLECTIBLES,
  PAPEL_PICADO_OPTIONS,
  PROTAGONIST_PROFILE,
  RHYTHM_CHARTS,
} from './data.mjs';
import { resolveNpcDialogue } from './dialogues.mjs';
import { createAdventureStore, evaluateBridgeMechanism } from './state.mjs';
import { createFestivalStageSynth, createRhythmSession } from './rhythm-engine.mjs';
import { buildPapelPicadoTexture, createAdventureWorld3D, type AdventureWorldContext, type NearbyPromptTarget } from './world-3d';
import { saveRecording } from '../project-recording';
import { createRecordingCanvas } from './recording-canvas.mjs';
import { routeFunctions, routeGraphSVG } from '../academics/route-graph.mjs';
import { mathEvidenceHTML } from '../academics/math-evidence.mjs';
import { filmingScriptShots, promoVideoSlots } from '../academics/guide-data.mjs';
import { measureBridge, raceJump, raceJumpHeight } from '../ps5-race-math.mjs';
import { boneFacts } from '../world-learning-data.mjs';
import languageInterviews from '../language-interviews.json';

export interface StudioWorldDirector {
  visitStop: (id: string, animate?: boolean) => Promise<boolean>;
  visitAfterlife: (place: string) => Promise<boolean>;
  visitNightPlace: (id: string) => Promise<boolean>;
  openMathCourse: () => void;
  concert: (realm: 'living' | 'dead') => void;
  replayCrossing: () => void;
  skipCrossing: () => void;
  escortReplay: () => void;
  skyFlight: () => void;
  pauseTour: () => void;
  dismiss: () => boolean;
  nudgeCamera: (right: number, forward: number, up: number) => void;
  setMasterVolume: (v: number) => void;
  getMasterVolume: () => number;
  toggleSiteSound: () => void;
  isSiteSoundOn: () => boolean;
  onModeVisibilityChange?: (studioActive: boolean, deck: 'shots' | 'world') => void;
}

export interface NightOfMemoriesHostHooks {
  worldContext: AdventureWorldContext;
  canvas: HTMLCanvasElement;
  setCustomCameraDriver: (driver: ((dt: number, elapsed: number, camera: any) => boolean) | null) => void;
  setGraphicsQuality: (quality: string) => void;
  setMotionEnabled: (motion: boolean) => void;
  setAudioMuted?: (muted: boolean) => void;
  worldDirector?: StudioWorldDirector;
  onExitAdventure: () => void;
}

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export function createNightOfMemoriesApp(hooks: NightOfMemoriesHostHooks) {
  const bus = createEventBus();
  const store = createAdventureStore({ bus });
  const synth = createFestivalStageSynth();
  const world3d = createAdventureWorld3D(hooks.worldContext);

  let mode: 'inactive' | 'adventure' | 'studio' = 'inactive';
  let studioDeck: 'shots' | 'world' = 'shots';
  let cleanHud = false;
  let aspectGuide: 'none' | '16:9' | '9:16' = 'none';
  let studioDemoOverlay = true;
  let studioAmbientAudio = true;
  let studioFormatPref: 'auto' | 'mp4' | 'webm' = 'auto';
  let selectedStudioShotId = CINEMATIC_SHOTS[0]?.id ?? 'shot_01';
  let guidedSeqRunning = false;
  let guidedSeqToken = 0;
  let guidedSeqTimer: ReturnType<typeof setTimeout> | null = null;
  let guidedStatusText = 'Ready — run the 7-shot world tour, replay set-pieces, or jump to any stop.';
  let nudgeFrame = 0;
  let activeDialogue: { data: any; pageIndex: number } | null = null;
  let activeModal: string | null = null; // 'journal' | 'inventory' | 'map' | 'pause' | 'invitation' | 'ofrenda' | 'workshop' | 'math' | 'memory:<id>' | 'rhythm' | 'academic:<id>' | 'finale'
  let nearestTarget: NearbyPromptTarget | null = null;
  let autosaveTimer = 0;
  let compassHudTimer = 0;
  let rhythmSession: ReturnType<typeof createRhythmSession> | null = null;
  let rhythmRaf = 0;
  let studioRecording: { stop: () => void; readonly active: boolean; readonly mimeType: string; readonly hasAudio: boolean } | null = null;
  let recordingSurface: ReturnType<typeof createRecordingCanvas> | null = null;
  let detachPointer: (() => void) | null = null;

  // Root DOM mount
  const root = document.createElement('div');
  root.id = 'night-of-memories-root';
  root.className = 'nom-root';
  root.hidden = true;
  document.body.append(root);

  const hudEl = document.createElement('section');
  hudEl.className = 'nom-hud';
  hudEl.setAttribute('aria-label', 'Adventure Progress HUD');

  const tutorialEl = document.createElement('div');
  tutorialEl.className = 'nom-tutorial';
  tutorialEl.hidden = true;

  const promptEl = document.createElement('button');
  promptEl.type = 'button';
  promptEl.className = 'nom-prompt';
  promptEl.hidden = true;

  const cutsceneBarEl = document.createElement('div');
  cutsceneBarEl.className = 'nom-cutscene-bar';
  cutsceneBarEl.hidden = true;

  const dialogueEl = document.createElement('section');
  dialogueEl.className = 'nom-dialogue';
  dialogueEl.setAttribute('aria-live', 'polite');
  dialogueEl.hidden = true;

  const modalBackdropEl = document.createElement('div');
  modalBackdropEl.className = 'nom-modal-backdrop';
  modalBackdropEl.hidden = true;

  const studioBarEl = document.createElement('section');
  studioBarEl.className = 'nom-studio-bar';
  studioBarEl.setAttribute('aria-label', 'Cinematic & Video Studio');
  studioBarEl.hidden = true;
  for (const evt of ['wheel', 'touchstart', 'touchmove'] as const) {
    studioBarEl.addEventListener(evt, ev => ev.stopPropagation(), { passive: true });
  }

  const aspectGuideEl = document.createElement('div');
  aspectGuideEl.className = 'nom-aspect-guide';
  aspectGuideEl.hidden = true;

  const studioDemoHudEl = document.createElement('div');
  studioDemoHudEl.className = 'nom-studio-demo-hud';
  studioDemoHudEl.hidden = true;

  const touchLayerEl = document.createElement('div');
  touchLayerEl.className = 'nom-touch-layer';
  touchLayerEl.hidden = true;

  const toastStackEl = document.createElement('div');
  toastStackEl.className = 'nom-toast-stack';

  root.append(
    aspectGuideEl,
    studioDemoHudEl,
    hudEl,
    tutorialEl,
    promptEl,
    cutsceneBarEl,
    dialogueEl,
    studioBarEl,
    touchLayerEl,
    modalBackdropEl,
    toastStackEl
  );

  function showToast(text: string) {
    if (!text) return;
    const item = document.createElement('div');
    item.className = 'nom-toast';
    item.textContent = text;
    toastStackEl.append(item);
    setTimeout(() => item.remove(), 3800);
  }

  bus.on('toast', (p: any) => showToast(p?.text));

  // ---- Mobile Touch Controls Setup --------------------------------------------------------
  function setupTouchControls() {
    touchLayerEl.innerHTML = `
      <div class="nom-joystick-zone" id="nom-joy-zone" aria-label="Movement Joystick">
        <div class="nom-joystick-knob" id="nom-joy-knob"></div>
      </div>
      <div class="nom-look-zone" id="nom-look-zone" aria-label="Camera Touch Pad"></div>
      <div class="nom-touch-buttons">
        <button type="button" class="nom-touch-btn" data-touch-act="interact">Use</button>
        <button type="button" class="nom-touch-btn" data-touch-act="jump">Jump</button>
        <button type="button" class="nom-touch-btn" data-touch-act="sprint">Run</button>
        <button type="button" class="nom-touch-btn" data-touch-act="pause">Menu</button>
      </div>
    `;
    const joyZone = touchLayerEl.querySelector('#nom-joy-zone') as HTMLElement;
    const joyKnob = touchLayerEl.querySelector('#nom-joy-knob') as HTMLElement;
    const lookZone = touchLayerEl.querySelector('#nom-look-zone') as HTMLElement;

    let joyId: number | null = null;
    joyZone?.addEventListener('pointerdown', e => {
      joyId = e.pointerId;
      try { joyZone.setPointerCapture(e.pointerId); } catch {}
    });
    joyZone?.addEventListener('pointermove', e => {
      if (joyId !== e.pointerId) return;
      const rect = joyZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.38;
      const dx = Math.max(-maxR, Math.min(maxR, e.clientX - cx));
      const dy = Math.max(-maxR, Math.min(maxR, e.clientY - cy));
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      world3d.setVirtualStick(dx / maxR, -dy / maxR);
      if (Math.hypot(dx, dy) > 8) markTutorial('moved');
    });
    const resetJoy = (e: PointerEvent) => {
      if (joyId !== e.pointerId) return;
      joyId = null;
      joyKnob.style.transform = 'translate(0, 0)';
      world3d.setVirtualStick(0, 0);
    };
    joyZone?.addEventListener('pointerup', resetJoy);
    joyZone?.addEventListener('pointercancel', resetJoy);

    let lookId: number | null = null;
    let lx = 0,
      ly = 0;
    lookZone?.addEventListener('pointerdown', e => {
      lookId = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      try { lookZone.setPointerCapture(e.pointerId); } catch {}
    });
    lookZone?.addEventListener('pointermove', e => {
      if (lookId !== e.pointerId) return;
      world3d.rotateCamera(e.clientX - lx, e.clientY - ly);
      lx = e.clientX;
      ly = e.clientY;
      markTutorial('looked');
    });
    const resetLook = (e: PointerEvent) => {
      if (lookId === e.pointerId) lookId = null;
    };
    lookZone?.addEventListener('pointerup', resetLook);
    lookZone?.addEventListener('pointercancel', resetLook);

    touchLayerEl.querySelectorAll('[data-touch-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = (btn as HTMLElement).dataset.touchAct;
        if (act === 'interact') triggerPrimaryInteract();
        else if (act === 'jump') world3d.queueJump();
        else if (act === 'sprint') {
          const on = world3d.toggleSprint();
          (btn as HTMLElement).textContent = on ? 'Walk' : 'Run';
        } else if (act === 'pause') openModal('pause');
      });
    });
  }
  setupTouchControls();

  function updateTouchLayerVisibility() {
    const s = store.getState().settings;
    const isCoarse = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
    const show =
      mode === 'adventure' &&
      !activeModal &&
      !activeDialogue &&
      (s.touchControls === 'on' || (s.touchControls === 'auto' && isCoarse));
    touchLayerEl.hidden = !show;
  }

  function markTutorial(field: 'moved' | 'looked' | 'interacted' | 'openedJournal') {
    const t = store.getState().tutorial;
    if (t.completed || t[field]) return;
    store.mutate(s => {
      s.tutorial[field] = true;
    }, { autosave: false });
    renderHudAndTutorial();
  }

  // ---- HUD & Tutorial Rendering -----------------------------------------------------------
  function currentQuestProgressLabel(state: any) {
    const q = ADVENTURE_QUESTS.find(item => item.id === state.activeQuestId) ?? ADVENTURE_QUESTS[0];
    if (q.id === 'q3_flowers') {
      const c = state.collectedFlowerBundles.length;
      return c < 3 ? `Collect Cempasúchil bundles (${c}/3)` : 'Return the marigold bundles to Rosa';
    }
    if (q.id === 'q3_bakery') {
      const c = state.collectedBakeryItems.length;
      return c < 3 ? `Collect Pan de Muerto ingredients (${c}/3)` : 'Bring ingredients to Baker Diego';
    }
    if (q.id === 'q3_lanterns') {
      return `Activate decorative courtyard lamp switches (${state.litLanternSwitches.length}/3)`;
    }
    if (q.id === 'q4_ofrenda') {
      if (state.collectedOfrendaItems.length < 6) {
        return `Recover family memorial keepsakes (${state.collectedOfrendaItems.length}/6) · Placed (${state.placedOfrendaItems.length}/6)`;
      }
      return `Place recovered offerings onto Abuela Elena’s Courtyard Ofrenda (${state.placedOfrendaItems.length}/6)`;
    }
    if (q.id === 'q5_bridge') {
      const bm = state.bridgeMath;
      if (!bm.trajectory) return 'Align Mechanism I: Quadratic Trajectory y = -0.5(x - 6)² + 4';
      if (!bm.arch) return 'Align Mechanism II: Central Bridge Arch y = -0.5(x - 14)² + 3';
      if (!bm.linear) return 'Align Mechanism III: Linear Ascent Ramp y = 0.25x - 3';
      return 'Leap across the 7 Marigold Bridge platforms to the Destiny Gate!';
    }
    if (q.id === 'q8_memories') {
      return `Restore Forgotten Family Memories (${state.restoredMemories.length}/4)`;
    }
    return q.steps[0]?.label ?? q.summary;
  }

  function renderHudAndTutorial() {
    if (mode !== 'adventure') {
      hudEl.hidden = true;
      tutorialEl.hidden = true;
      return;
    }
    hudEl.hidden = false;
    const state = store.getState();
    const ch = ADVENTURE_CHAPTERS.find(c => c.id === state.chapter) ?? ADVENTURE_CHAPTERS[0];
    const q = ADVENTURE_QUESTS.find(item => item.id === state.activeQuestId) ?? ADVENTURE_QUESTS[0];
    const milestone =
      [...FESTIVAL_READINESS_MILESTONES].reverse().find(m => state.festivalReadiness >= m.percent) ??
      FESTIVAL_READINESS_MILESTONES[0];

    hudEl.innerHTML = `
      <div class="nom-chapter-pill">${escapeHtml(PROTAGONIST_PROFILE.name)} · Chapter ${ch.number}/10 · ${escapeHtml(ch.title)}</div>
      <h2 class="nom-quest-title">${escapeHtml(q.title)}</h2>
      <p class="nom-quest-step">${escapeHtml(currentQuestProgressLabel(state))}</p>
      <div id="nom-wayfinder-readout" style="font-size:11.5px;color:#fcd34d;margin:-4px 0 8px;font-weight:600"></div>
      <div class="nom-meters">
        <div>
          <div class="nom-meter-row">
            <span>Festival Readiness · ${escapeHtml(milestone.label)}</span>
            <strong>${state.festivalReadiness}%</strong>
          </div>
          <div class="nom-bar"><div class="nom-bar-fill" style="width:${state.festivalReadiness}%"></div></div>
        </div>
        <div class="nom-meter-row">
          <span>Ofrenda: <strong>${state.placedOfrendaItems.length}/6${state.collectedOfrendaItems.length > state.placedOfrendaItems.length ? ` (+${state.collectedOfrendaItems.length - state.placedOfrendaItems.length})` : ''}</strong></span>
          <span>Memories: <strong>${state.restoredMemories.length}/4</strong></span>
          <span>Tokens: <strong>${state.collectibles.length}/${OPTIONAL_COLLECTIBLES.length}</strong></span>
        </div>
      </div>
      <div class="nom-hud-actions">
        <button type="button" class="nom-chip-btn" data-hud-open="journal">[J] Journal</button>
        <button type="button" class="nom-chip-btn" data-hud-open="inventory">[I] Bag</button>
        <button type="button" class="nom-chip-btn" data-hud-open="map">[M] Map & Chapters</button>
        <button type="button" class="nom-chip-btn ${studioRecording?.active ? 'is-recording' : ''}" data-hud-open="record">${studioRecording?.active ? '■ [F8] Save Clip' : '● [F8] Rec'}</button>
        <button type="button" class="nom-chip-btn" data-hud-open="studio">[F9] Studio</button>
        <button type="button" class="nom-chip-btn" data-hud-open="pause">[Esc] Menu</button>
      </div>
    `;

    hudEl.querySelectorAll('[data-hud-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = (btn as HTMLElement).dataset.hudOpen!;
        if (target === 'studio') enterStudioMode();
        else if (target === 'record') toggleAVRecording('gameplay');
        else openModal(target);
      });
    });

    // Tutorial banner (Chapter 1 only until completed or skipped)
    if (!state.tutorial.completed && !activeDialogue && !activeModal) {
      tutorialEl.hidden = false;
      tutorialEl.innerHTML = `
        <div class="nom-tutorial-steps">
          <strong>Quick Welcome:</strong>
          <span class="nom-tut-item ${state.tutorial.moved ? 'done' : ''}">1. Move (WASD / Stick)</span>
          <span class="nom-tut-item ${state.tutorial.looked ? 'done' : ''}">2. Drag to Look</span>
          <span class="nom-tut-item ${state.tutorial.interacted ? 'done' : ''}">3. Interact [E]</span>
          <span class="nom-tut-item ${state.tutorial.openedJournal ? 'done' : ''}">4. Journal [J]</span>
        </div>
        <button type="button" class="nom-chip-btn" id="nom-skip-tut">Skip</button>
      `;
      tutorialEl.querySelector('#nom-skip-tut')?.addEventListener('click', () => {
        store.mutate(s => {
          s.tutorial.skipped = true;
          s.tutorial.completed = true;
        });
        renderHudAndTutorial();
      });
    } else {
      tutorialEl.hidden = true;
    }
  }

  // ---- Dialogue System --------------------------------------------------------------------
  function openNpcDialogue(npcId: string) {
    world3d.clearInput();
    store.mutate(s => {
      s.tutorial.interacted = true;
    }, { autosave: false });
    const dlg = resolveNpcDialogue(npcId, store.getState());
    activeDialogue = { data: dlg, pageIndex: 0 };
    renderDialogue();
    updateTouchLayerVisibility();
  }

  function closeDialogue() {
    activeDialogue = null;
    dialogueEl.hidden = true;
    renderHudAndTutorial();
    updateTouchLayerVisibility();
  }

  function handleDialogueAction(action: string) {
    closeDialogue();
    if (!action || action === 'noop') return;

    if (action === 'meet_elena' || action === 'meet_elena_with_clues') {
      store.mutate(s => {
        s.flags.metElena = true;
        s.flags.readInvitation = true;
        if (!s.acceptedQuests.includes('q2_town_welcome')) s.acceptedQuests.push('q2_town_welcome');
        if (!s.acceptedQuests.includes('q4_ofrenda')) s.acceptedQuests.push('q4_ofrenda');
        s.activeQuestId = 'q2_town_welcome';
      });
      showToast('New Quests: Meet Mateo in the Plaza & Restore the 6 Family Offerings!');
      if (action === 'meet_elena_with_clues') openModal('ofrenda');
    } else if (action === 'meet_mateo') {
      store.mutate(s => {
        s.flags.metMateo = true;
        for (const qid of ['q3_flowers', 'q3_bakery', 'q3_workshop', 'q3_lanterns', 'q4_ofrenda']) {
          if (!s.acceptedQuests.includes(qid)) s.acceptedQuests.push(qid);
        }
      });
      showToast('Chapter 3 Unlocked: Help Rosa, Diego, Sofia & light the 3 Courtyard Lamp Switches!');
    } else if (action === 'accept_q3_flowers') {
      store.mutate(s => {
        if (!s.acceptedQuests.includes('q3_flowers')) s.acceptedQuests.push('q3_flowers');
        s.activeQuestId = 'q3_flowers';
      });
    } else if (action === 'complete_q3_flowers') {
      store.mutate(s => {
        if (!s.completedQuests.includes('q3_flowers')) s.completedQuests.push('q3_flowers');
        if (!s.collectedOfrendaItems.includes('ofrenda_marigolds')) {
          s.collectedOfrendaItems.push('ofrenda_marigolds');
        }
      });
      world3d.triggerPlayerActionAnim('celebrating', 1.1);
      showToast('Festival Readiness +25%! Received Braided Cempasúchil Garland for the Ofrenda.');
    } else if (action === 'accept_q3_bakery') {
      store.mutate(s => {
        if (!s.acceptedQuests.includes('q3_bakery')) s.acceptedQuests.push('q3_bakery');
        s.activeQuestId = 'q3_bakery';
      });
    } else if (action === 'complete_q3_bakery') {
      store.mutate(s => {
        if (!s.completedQuests.includes('q3_bakery')) s.completedQuests.push('q3_bakery');
        if (!s.collectedOfrendaItems.includes('ofrenda_bread')) {
          s.collectedOfrendaItems.push('ofrenda_bread');
        }
      });
      world3d.triggerPlayerActionAnim('celebrating', 1.1);
      showToast('Festival Readiness +25%! Received Artisan Pan de Muerto for the Ofrenda.');
    } else if (action === 'open_workshop') {
      openModal('workshop');
    } else if (action === 'place_available_ofrenda') {
      const res = store.placeAvailableOfrendaItems();
      world3d.syncFromState(store.getState());
      if (res.totalPlaced >= 6) {
        world3d.playPresetShot('shot_12', 1.0, () => {
          showToast('The Family Ofrenda is Complete! Head east to the Memorial Garden Bridge of Destiny.');
        });
      } else {
        showToast(`Placed ${res.placed.length} offering(s) on the altar (${res.totalPlaced}/6).`);
      }
    } else if (action === 'open_journal') {
      openModal('journal');
    } else if (action.startsWith('focus_quest:')) {
      const qid = action.split(':')[1];
      store.mutate(s => {
        if (!s.acceptedQuests.includes(qid)) s.acceptedQuests.push(qid);
        s.activeQuestId = qid;
      });
    } else if (action.startsWith('open_academic:')) {
      openModal(`academic:${action.split(':')[1]}`);
    } else if (action === 'open_math_bridge') {
      openModal('math');
    } else if (action === 'toggle_platform_assist') {
      store.mutate(s => {
        s.settings.platformAssist = !s.settings.platformAssist;
      });
      world3d.syncFromState(store.getState());
      showToast(
        store.getState().settings.platformAssist
          ? 'Steady Bridge Assist ON: Continuous golden bridge deck enabled!'
          : 'Steady Bridge Assist OFF: Platforming jump pads active.'
      );
    } else if (action === 'open_brochure') {
      store.mutate(s => {
        s.flags.readInvitation = true;
        s.filmContinuity.inspectedPoster = true;
      });
      openModal('brochure');
    } else if (action === 'guide_to_maya') {
      store.mutate(s => {
        s.flags.readInvitation = true;
        s.filmContinuity.inspectedPoster = true;
        s.filmContinuity.inspectedBrochure = true;
        s.filmContinuity.learnedTimeline = true;
      });
      showToast('Historical Briefing Complete! Follow the golden marigold trail to Maya at the Courtyard Ofrenda.');
    } else if (action === 'open_ofrenda_maya' || action === 'meet_maya') {
      store.mutate(s => {
        s.flags.readInvitation = true;
        s.flags.metElena = true;
        s.filmContinuity.metMaya = true;
        for (const qid of ['q2_town_welcome', 'q3_flowers', 'q3_bakery', 'q3_workshop', 'q3_lanterns', 'q4_ofrenda']) {
          if (!s.acceptedQuests.includes(qid)) s.acceptedQuests.push(qid);
        }
        s.activeQuestId = 'q4_ofrenda';
      });
      if (action === 'open_ofrenda_maya') openModal('ofrenda');
      else showToast('Maya unlocked all Festival Supply stations! Collect & place all 6 offerings onto the Ofrenda.');
    } else if (action === 'open_omar_science') {
      store.mutate(s => {
        s.filmContinuity.inspectedSciencePoster = true;
      });
      openModal('omar-science');
    } else if (action === 'open_hazem_bridge') {
      store.mutate(s => {
        s.filmContinuity.inspectedMathPoster = true;
      });
      openModal('car-bridge');
    } else if (action === 'open_sara_languages') {
      openModal('sara-languages');
    } else if (action === 'start_malek_crossing') {
      store.mutate(s => {
        s.filmContinuity.metMalek = true;
      });
      triggerSkyBridgeCrossing();
    } else if (action === 'start_bridge_crossing') {
      triggerSkyBridgeCrossing();
    } else if (action === 'meet_camila') {
      store.mutate(s => {
        s.flags.metCamila = true;
        if (!s.acceptedQuests.includes('q8_memories')) s.acceptedQuests.push('q8_memories');
        s.activeQuestId = 'q8_memories';
      });
      showToast('Chapter 8: Restore the 4 Forgotten Family Memories across Spirit Street!');
    } else if (action === 'return_to_living_world' || action === 'start_finale_return') {
      triggerReturnToLivingWorld();
    } else if (action.startsWith('open_memory:')) {
      openModal(`memory:${action.split(':')[1]}`);
    } else if (action === 'open_rhythm_stage') {
      openModal('rhythm');
    } else if (action === 'trigger_finale_summary') {
      store.mutate(s => {
        s.flags.finaleSeen = true;
      });
      world3d.setForceCelebrate(true);
      openModal('finale');
    } else if (action === 'advance_finale_step') {
      store.mutate(s => {
        s.flags.finaleSeen = true;
      });
      showToast(ADVENTURE_CLOSING_MESSAGE);
    }

    world3d.syncFromState(store.getState());
    renderHudAndTutorial();
  }

  function renderDialogue() {
    if (!activeDialogue) {
      dialogueEl.hidden = true;
      return;
    }
    dialogueEl.hidden = false;
    const { data, pageIndex } = activeDialogue;
    const npcDef = ADVENTURE_NPCS.find(n => n.id === data.npcId);
    const isLastPage = pageIndex >= data.pages.length - 1;
    const initials = data.speaker
      .split(' ')
      .map((w: string) => w[0])
      .slice(0, 2)
      .join('');

    dialogueEl.innerHTML = `
      <div class="nom-dlg-header">
        <div class="nom-dlg-avatar" style="background:${npcDef?.portraitColor ?? '#fbbf24'}">${escapeHtml(initials)}</div>
        <div>
          <h3 class="nom-dlg-speaker">${escapeHtml(data.speaker)}</h3>
          <p class="nom-dlg-role">${escapeHtml(data.role)} · Page ${pageIndex + 1}/${data.pages.length}</p>
        </div>
      </div>
      <p class="nom-dlg-text">${escapeHtml(data.pages[pageIndex])}</p>
      ${isLastPage && data.academicNote ? `<div class="nom-dlg-note"><strong>Cultural & Academic Context:</strong> ${escapeHtml(data.academicNote)}</div>` : ''}
      <div class="nom-dlg-choices">
        ${
          !isLastPage
            ? `<button type="button" class="nom-btn" id="nom-dlg-next">Continue [Space / E]</button>`
            : (data.choices ?? [{ label: 'Close', action: 'noop' }])
                .map(
                  (ch: any, idx: number) =>
                    `<button type="button" class="nom-btn ${idx > 0 ? 'secondary' : ''}" data-dlg-choice="${idx}">${escapeHtml(ch.label)}</button>`
                )
                .join('')
        }
        <button type="button" class="nom-btn secondary" id="nom-dlg-close">Close</button>
      </div>
    `;

    dialogueEl.querySelector('#nom-dlg-next')?.addEventListener('click', () => {
      if (!activeDialogue) return;
      activeDialogue.pageIndex++;
      renderDialogue();
    });
    dialogueEl.querySelector('#nom-dlg-close')?.addEventListener('click', closeDialogue);
    dialogueEl.querySelectorAll('[data-dlg-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).dataset.dlgChoice);
        const choice = data.choices?.[idx];
        handleDialogueAction(choice?.action ?? 'noop');
      });
    });
  }

  // ---- World Crossing Transitions ---------------------------------------------------------
  function triggerSkyBridgeCrossing() {
    store.mutate(s => {
      s.bridgeMath.crossedPlatforms = true;
      s.flags.crossedBridge = true;
      s.currentWorld = 'afterlife';
      s.checkpoint = { world: 'afterlife', position: [58.0, 82.0, -101.2], yaw: 0 };
    });
    world3d.syncFromState(store.getState());
    showToast('Chapter 6: Crossing the Marigold Bridge into the City of Memories...');
    world3d.playBridgeCrossingCutscene(() => {
      renderHudAndTutorial();
      showToast('Arrived at the City of Memories! Speak with Guide Camila on the Arrival Terrace.');
    });
  }

  function triggerReturnToLivingWorld() {
    store.mutate(s => {
      s.currentWorld = 'living';
      if (s.rhythmCompleted) s.chapter = 'ch10';
      s.checkpoint = { world: 'living', position: [-10.4, 0.0, -28.6], yaw: 0.75 };
    });
    world3d.teleportPlayer('living', [-10.4, 0.0, -28.6], 0.75);
    world3d.syncFromState(store.getState());
    if (store.getState().rhythmCompleted) {
      world3d.playPresetShot('shot_12', 1.0, () => {
        showToast('Returned to Abuela Elena’s illuminated Courtyard Ofrenda!');
        renderHudAndTutorial();
      });
    } else {
      renderHudAndTutorial();
      showToast('Returned to the Living World Courtyard.');
    }
  }

  // ---- Primary Contextual Interaction ([E] / Tap) -----------------------------------------
  function triggerPrimaryInteract() {
    if (activeDialogue) {
      if (activeDialogue.pageIndex < activeDialogue.data.pages.length - 1) {
        activeDialogue.pageIndex++;
        renderDialogue();
      } else {
        const firstChoice = activeDialogue.data.choices?.[0];
        handleDialogueAction(firstChoice?.action ?? 'noop');
      }
      return;
    }
    if (activeModal) return;
    if (world3d.isCutscenePlaying()) {
      world3d.skipCutscene();
      return;
    }

    const target = world3d.findNearestTarget();
    nearestTarget = target;
    if (!target) return;

    world3d.triggerPlayerActionAnim(target.kind === 'npc' ? 'interacting' : 'picking-up', 0.65);

    if (target.kind === 'npc') {
      openNpcDialogue(target.id);
    } else if (target.kind === 'ofrenda-pickup') {
      store.pickupOfrendaItem(target.id);
      synth.playGuitarPluck(587.33, store.getState().settings.sfxVolume * 0.7, 0.4);
      world3d.syncFromState(store.getState());
      renderHudAndTutorial();
    } else if (target.kind === 'collectible') {
      store.collectOptionalToken(target.id);
      synth.playGuitarPluck(659.25, store.getState().settings.sfxVolume * 0.7, 0.35);
      world3d.syncFromState(store.getState());
      renderHudAndTutorial();
    } else if (target.kind === 'interactable') {
      const inter = target.data;
      if (inter.type === 'pickup') {
        store.pickupWorldItem(inter);
        synth.playGuitarPluck(523.25, store.getState().settings.sfxVolume * 0.7, 0.35);
        world3d.syncFromState(store.getState());
        renderHudAndTutorial();
      } else if (inter.type === 'switch') {
        const res = store.toggleLanternSwitch(inter.id);
        synth.playGuitarPluck(440 + res.count * 80, store.getState().settings.sfxVolume * 0.75, 0.4);
        world3d.syncFromState(store.getState());
        showToast(
          res.count >= 3
            ? 'All 3 Festive Courtyard Lamp Circuits Lit! (+25% Festival Readiness)'
            : `Lit ${inter.name} (${res.count}/3) · Readiness ${res.readiness}%`
        );
        renderHudAndTutorial();
      } else if (inter.type === 'invitation') {
        store.mutate(s => {
          s.flags.readInvitation = true;
          s.tutorial.interacted = true;
        });
        openModal('invitation');
      } else if (inter.type === 'poster-arch') {
        store.mutate(s => {
          s.flags.readInvitation = true;
          s.filmContinuity.inspectedPoster = true;
          s.tutorial.interacted = true;
        });
        openModal('brochure');
      } else if (inter.type === 'ofrenda') {
        openModal('ofrenda');
      } else if (inter.type === 'workshop') {
        openModal('workshop');
      } else if (inter.type === 'science-poster') {
        store.mutate(s => {
          s.filmContinuity.inspectedSciencePoster = true;
          s.tutorial.interacted = true;
        });
        openModal('omar-science');
      } else if (inter.type === 'math-car-bridge') {
        store.mutate(s => {
          s.filmContinuity.inspectedMathPoster = true;
          s.tutorial.interacted = true;
        });
        openModal('car-bridge');
      } else if (inter.type === 'math-bridge') {
        openModal('math');
      } else if (inter.type === 'french-pavilion') {
        store.mutate(s => {
          s.tutorial.interacted = true;
        });
        openModal('sara-languages');
      } else if (inter.type === 'memory') {
        openModal(`memory:${inter.memoryId}`);
      } else if (inter.type === 'rhythm-stage') {
        openModal('rhythm');
      } else if (inter.type === 'portal-return') {
        triggerReturnToLivingWorld();
      }
    }
  }

  promptEl.addEventListener('click', triggerPrimaryInteract);

  // ---- Modals (Journal, Inventory, Map, Workshop, Math, Memories, Rhythm, Pause, Finale) ---
  let bridgeCarCleanup: (() => void) | null = null;
  function stopBridgeCarLoop() {
    if (bridgeCarCleanup) {
      bridgeCarCleanup();
      bridgeCarCleanup = null;
    }
  }

  function stopRhythmLoop() {
    if (rhythmRaf) {
      cancelAnimationFrame(rhythmRaf);
      rhythmRaf = 0;
    }
    rhythmSession?.pause();
    rhythmSession = null;
    world3d.setRhythmStageEnergy(0);
  }

  let lastModalTrigger: HTMLElement | null = null;

  function closeModal() {
    stopRhythmLoop();
    stopBridgeCarLoop();
    modalBackdropEl.querySelectorAll<HTMLMediaElement>('video, audio').forEach(m => {
      try {
        m.pause();
        m.removeAttribute('src');
        m.load();
      } catch {}
    });
    activeModal = null;
    modalBackdropEl.hidden = true;
    modalBackdropEl.classList.remove('nom-concert-stage-mode', 'nom-math-live-mode');
    modalBackdropEl.innerHTML = '';
    world3d.setForceCelebrate(false);
    nearestTarget = world3d.findNearestTarget();
    renderHudAndTutorial();
    updateTouchLayerVisibility();
    if (lastModalTrigger && document.contains(lastModalTrigger)) {
      lastModalTrigger.focus({ preventScroll: true });
    } else {
      hooks.canvas?.focus?.({ preventScroll: true });
    }
    lastModalTrigger = null;
  }

  function openModal(id: string) {
    lastModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    world3d.clearInput();
    closeDialogue();
    stopRhythmLoop();
    stopBridgeCarLoop();
    activeModal = id;
    modalBackdropEl.hidden = false;
    modalBackdropEl.classList.toggle('nom-concert-stage-mode', id === 'rhythm');
    modalBackdropEl.classList.toggle('nom-math-live-mode', id === 'math');
    if (id === 'journal') markTutorial('openedJournal');
    renderActiveModal();
    updateTouchLayerVisibility();
    modalBackdropEl.querySelector<HTMLElement>('[data-close-modal], button, [href]')?.focus({ preventScroll: true });
  }

  function renderActiveModal() {
    if (!activeModal) return;
    const state = store.getState();

    // 1. Invitation Card (Chapter 1)
    if (activeModal === 'invitation') {
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Midnight Festival Invitation">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">✉️ Embossed Midnight Remembrance Invitation</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
          </div>
          <div class="nom-card" style="border-color:#fbbf24;padding:18px">
            <p style="font-style:italic;color:#fde68a;margin-top:0">“Querida familia &amp; neighbors of Calle de las Flores,”</p>
            <p>As golden cempasúchil petals line our threshold tonight, please join me in the <strong>Celebration Courtyard</strong> beside our family home. The afternoon breeze scattered several of our family’s cherished keepsakes, and midnight approaches quickly!</p>
            <p style="margin-bottom:0;color:#fcd34d">— Con cariño, <strong>Abuela Elena</strong></p>
          </div>
          <p style="font-size:12.5px;color:#cbd5e1;margin-top:12px">${escapeHtml(CULTURAL_NOTE)}</p>
          <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:14px">
            <button type="button" class="nom-btn secondary" id="nom-inv-brochure">📜 Inspect Mokhles’s Brochure &amp; Timeline</button>
            <button type="button" class="nom-btn secondary" id="nom-inv-teleport">Guide Me to Maya &amp; Abuela Elena’s Courtyard</button>
            <button type="button" class="nom-btn" data-close-modal>Walk There Along the Street</button>
          </div>
        </div>
      `;
      modalBackdropEl.querySelector('#nom-inv-brochure')?.addEventListener('click', () => {
        store.mutate(s => {
          s.filmContinuity.inspectedPoster = true;
        });
        openModal('brochure');
      });
      modalBackdropEl.querySelector('#nom-inv-teleport')?.addEventListener('click', () => {
        world3d.teleportPlayer('living', [-10.4, 0.0, -28.6], 0.75);
        closeModal();
      });
    }

    // 1b. Mokhles's Angled Arch Poster, Interactive Brochure & Historical Timeline (00:22–00:55)
    else if (activeModal === 'brochure') {
      const base = (import.meta as any).env?.BASE_URL || '/';
      const timelineMilestones = [
        {
          era: 'Pre-Hispanic & Colonial Synthesis',
          title: 'Indigenous Mesoamerican Roots & November 1–2',
          detail:
            'Centuries of Indigenous Mesoamerican remembrance traditions interacted with Catholic All Saints’ and All Souls’ Days, shaping family-centered offerings, cempasúchil pathways, and shared meals.',
        },
        {
          era: '1848 & Cross-Border Ties',
          title: 'Family Continuity Across Mexico & the US Southwest',
          detail:
            'After 1848 and through twentieth-century migration, Mexican-origin communities in California, Texas, Arizona, Illinois, and Colorado sustained home altars and cemetery vigils across borders.',
        },
        {
          era: '1972 Community Art Renewal',
          title: 'Self Help Graphics (East LA) & Galería de la Raza (SF)',
          detail:
            'Chicano/a artists in East Los Angeles and San Francisco brought Día de los Muertos into public community workshops, silkscreen posters, and collaborative neighborhood altars.',
        },
        {
          era: '2000 → 2008 → 2021',
          title: 'Public Festivals & 2008 UNESCO Heritage Inscription',
          detail:
            'Around 2000, large public gatherings such as Hollywood Forever grew; in 2008 UNESCO inscribed Mexico’s Indigenous festivity as Intangible Cultural Heritage; through 2021 bilingual city parades and school exhibits expanded worldwide.',
        },
      ];

      let brochureTab: 'poster' | 'pamphlet' | 'timeline' = 'pamphlet';
      let pamphletSide: 1 | 2 = 1;
      let selectedEraIdx = 0;

      const drawBrochureModal = () => {
        const fc = store.getState().filmContinuity;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Festival Poster, Brochure & Historical Timeline">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">✦ Mokhles’s Historical Briefing · Poster, Brochure &amp; Timeline</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
          </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
              <button type="button" class="nom-chip-btn" data-br-tab="poster" style="${brochureTab === 'poster' ? 'border-color:#fbbf24;color:#fef08a' : ''}">1. Angled Arch Poster (00:22)</button>
              <button type="button" class="nom-chip-btn" data-br-tab="pamphlet" style="${brochureTab === 'pamphlet' ? 'border-color:#fbbf24;color:#fef08a' : ''}">2. Interactive Tri-Fold Brochure (00:55)</button>
              <button type="button" class="nom-chip-btn" data-br-tab="timeline" style="${brochureTab === 'timeline' ? 'border-color:#fbbf24;color:#fef08a' : ''}">3. Historical Timeline (00:32)</button>
              <a class="nom-chip-btn" href="${base}project/brochure.pdf" target="_blank" rel="noopener" style="text-decoration:none">§ Open Official brochure.pdf ↗</a>
            </div>
            ${
              brochureTab === 'poster'
                ? `
              <div class="nom-card" style="border-color:#fbbf24;padding:16px">
                <div style="font-size:11px;color:#fcd34d;text-transform:uppercase;font-weight:700">MV Hyde Park Angled Stone Arch · 00:22</div>
                <h3 style="margin:4px 0 8px;color:#fffbeb">Night of Memories — Día de los Muertos Cultural Showcase</h3>
                <p style="font-size:13px;color:#e2e8f0;margin:0 0 8px">
                  Mokhles placed this invitation poster on the illuminated white stone arch to welcome Ahmed into our town-wide celebration of remembrance, science, mathematics, languages, and music.
                </p>
                <p style="font-size:12.5px;color:#cbd5e1;margin:0">${escapeHtml(CULTURAL_NOTE)}</p>
              </div>`
                : brochureTab === 'pamphlet'
                  ? `
              <div class="nom-card" style="margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
                  <strong style="color:#fde047">Two-Sided Travel &amp; Cultural Brochure (Side ${pamphletSide}/2)</strong>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="nom-chip-btn" data-pamphlet-side="1" style="${pamphletSide === 1 ? 'border-color:#fbbf24' : ''}">Outside Spread (Panels 1–3)</button>
                    <button type="button" class="nom-chip-btn" data-pamphlet-side="2" style="${pamphletSide === 2 ? 'border-color:#fbbf24' : ''}">Inside Spread (Timeline &amp; Map)</button>
                  </div>
                </div>
                <img src="${base}academics/pamphlet-page-${pamphletSide}.jpg" alt="Group Día de los Muertos brochure side ${pamphletSide}" style="width:100%;max-height:330px;object-fit:contain;border-radius:10px;border:1px solid rgba(251,191,36,0.35);background:#0f172a" />
                <p style="font-size:12px;color:#cbd5e1;margin:8px 0 0">
                  ${
                    pamphletSide === 1
                      ? 'Outside tri-fold panels: Welcome threshold, Indigenous & Catholic synthesis on November 1–2, and respectful community etiquette.'
                      : 'Inside tri-fold spread: US community geography (California, Texas, Arizona, Illinois, Colorado), 1972–2021 public art milestones, and Cause → Practice → Effect.'
                  }
                </p>
              </div>`
                  : `
              <div class="nom-grid-2" style="margin-bottom:10px">
                <div style="display:grid;gap:6px">
                  ${timelineMilestones
                    .map(
                      (m, idx) => `
                    <button type="button" class="nom-card" data-era-idx="${idx}" style="text-align:left;cursor:pointer;${selectedEraIdx === idx ? 'border-color:#fbbf24;background:rgba(251,191,36,0.12)' : ''}">
                      <div style="font-size:11px;color:#fcd34d;font-weight:700">${escapeHtml(m.era)}</div>
                      <strong style="font-size:13px;color:#f8fafc">${escapeHtml(m.title)}</strong>
                    </button>`
                    )
                    .join('')}
                </div>
                <div class="nom-card" style="border-color:#2dd4bf">
                  <div style="font-size:11px;color:#5eead4;font-weight:700;text-transform:uppercase">${escapeHtml(timelineMilestones[selectedEraIdx].era)}</div>
                  <h3 style="margin:6px 0;color:#fffbeb;font-size:15px">${escapeHtml(timelineMilestones[selectedEraIdx].title)}</h3>
                  <p style="font-size:13px;color:#e2e8f0;line-height:1.55">${escapeHtml(timelineMilestones[selectedEraIdx].detail)}</p>
                  <div style="font-size:12px;color:#fde68a;margin-top:10px">
                    <strong>Cause → Practice → Effect:</strong> Cross-border family ties &amp; community art workshops → locally adapted ofrendas → intergenerational cultural memory.
                  </div>
                </div>
              </div>`
            }
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px">
              <span style="font-size:12px;color:${fc.learnedTimeline ? '#4ade80' : '#fcd34d'}">
                ${fc.learnedTimeline ? '✓ Brochure & Historical Timeline Verified' : 'Inspect the brochure & timeline, then continue to Maya’s Ofrenda!'}
              </span>
              <div style="display:flex;gap:8px">
                <button type="button" class="nom-btn secondary" id="br-walk-maya">Teleport to Maya (Courtyard Ofrenda)</button>
                <button type="button" class="nom-btn" id="br-complete-history">Complete Historical Briefing ✓</button>
              </div>
            </div>
          </div>
        `;
        wireCloseModalButtons();
        modalBackdropEl.querySelectorAll('[data-br-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            brochureTab = (btn as HTMLElement).dataset.brTab as any;
            store.mutate(s => {
              s.filmContinuity.inspectedBrochure = true;
              if (brochureTab === 'timeline') s.filmContinuity.learnedTimeline = true;
            });
            drawBrochureModal();
          });
        });
        modalBackdropEl.querySelectorAll('[data-pamphlet-side]').forEach(btn => {
          btn.addEventListener('click', () => {
            pamphletSide = Number((btn as HTMLElement).dataset.pamphletSide) as 1 | 2;
            store.mutate(s => {
              s.filmContinuity.inspectedBrochure = true;
            });
            drawBrochureModal();
          });
        });
        modalBackdropEl.querySelectorAll('[data-era-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            selectedEraIdx = Number((btn as HTMLElement).dataset.eraIdx);
            store.mutate(s => {
              s.filmContinuity.learnedTimeline = true;
            });
            drawBrochureModal();
          });
        });
        modalBackdropEl.querySelector('#br-complete-history')?.addEventListener('click', () => {
          store.mutate(s => {
            s.flags.readInvitation = true;
            s.filmContinuity.inspectedPoster = true;
            s.filmContinuity.inspectedBrochure = true;
            s.filmContinuity.learnedTimeline = true;
          });
          synth.playGuitarPluck(523.25, store.getState().settings.sfxVolume * 0.75, 0.45);
          world3d.triggerCelebrationBurst([3.4, 0.9, -15.4]);
          world3d.syncFromState(store.getState());
          closeModal();
          showToast('Brochure & Historical Timeline Complete! Next stop: Maya at the Courtyard Ofrenda (01:23).');
        });
        modalBackdropEl.querySelector('#br-walk-maya')?.addEventListener('click', () => {
          store.mutate(s => {
            s.flags.readInvitation = true;
            s.filmContinuity.inspectedPoster = true;
            s.filmContinuity.inspectedBrochure = true;
            s.filmContinuity.learnedTimeline = true;
          });
          world3d.teleportPlayer('living', [-10.4, 0.0, -28.6], 0.75);
          world3d.syncFromState(store.getState());
          closeModal();
          showToast('Arrived at the Courtyard Ofrenda — speak with Maya!');
        });
      };
      drawBrochureModal();
      return;
    }

    // 1c. Omar's Science Poster, 16-Bone Skeleton, Joint Mechanics & Chemistry Lab (02:19)
    else if (activeModal === 'omar-science') {
      const base = (import.meta as any).env?.BASE_URL || '/';
      let sciTab: 'poster' | 'anatomy' | 'chemistry' = 'anatomy';
      let boneIdx = 0;
      let jointKind: 'hinge' | 'ball' | 'pivot' = 'hinge';
      let jointAngle = 65;
      let selectedChemIdx = 0;

      const chemModules = [
        {
          title: 'Bone Composite Matrix · Hydroxyapatite & Collagen',
          formula: 'Ca₁₀(PO₄)₆(OH)₂ + Type I Collagen',
          note: 'Calcium hydroxyapatite mineral crystals provide compressive stiffness, while triple-helix collagen fibers give tensile toughness so bones act as resilient levers rather than brittle chalk.',
        },
        {
          title: 'Cempasúchil (Tagetes erecta) Phytochemistry',
          formula: 'α-Terthienyl & Carotenoid Lutein Esters',
          note: 'Warm golden lutein pigments create the iconic marigold glow on the ofrenda, while root thiophenes such as α-terthienyl show biological activity in soil ecology.',
        },
        {
          title: 'Conceptual Specimen Preservation Chemistry',
          formula: 'CH₂O (Formaldehyde) Protein Cross-Linking',
          note: 'In anatomical museum models, formaldehyde cross-links amino acid side chains to slow enzymatic decay, stabilized with methanol or humectants (distinct from Día de los Muertos family remembrance).',
        },
        {
          title: 'Copal & Cellulose Incense Combustion',
          formula: '(C₆H₁₀O₅)ₙ + 6nO₂ → 6nCO₂ + 5nH₂O + Energy',
          note: 'Ideal complete combustion yields carbon dioxide and water vapor; real aromatic resins also release airborne particulates and volatile terpenes.',
        },
      ];

      const jointSpecs = {
        hinge: {
          name: 'Hinge Joint (Elbow · Humeroulnar)',
          desc: 'Permits flexion and extension in one primary plane as antagonistic biceps brachii (flexor) and triceps brachii (extensor) pull across tendons.',
        },
        ball: {
          name: 'Ball-and-Socket Joint (Shoulder · Glenohumeral)',
          desc: 'Rounded humeral head articulates with the scapular glenoid cavity, allowing multi-axial flexion, abduction, and circumduction.',
        },
        pivot: {
          name: 'Pivot Joint (Forearm · Proximal Radioulnar)',
          desc: 'Head of the radius rotates within the radial notch and annular ligament around the ulna to pronate and supinate the palm.',
        },
      };

      const drawScienceModal = () => {
        const [bName, bRole] = boneFacts[boneIdx] ?? boneFacts[0];
        const rad = (jointAngle * Math.PI) / 180;
        const armX = 110 + Math.cos(-rad * 0.85) * 62;
        const armY = 78 + Math.sin(-rad * 0.85) * 62;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Omar Science Poster, Skeletal Anatomy & Chemistry Lab">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">✦ Omar’s Science Station · Anatomy, Joints &amp; Chemistry (02:19)</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
              <button type="button" class="nom-chip-btn" data-sci-tab="poster" style="${sciTab === 'poster' ? 'border-color:#38bdf8;color:#bae6fd' : ''}">1. Actual Science Poster</button>
              <button type="button" class="nom-chip-btn" data-sci-tab="anatomy" style="${sciTab === 'anatomy' ? 'border-color:#38bdf8;color:#bae6fd' : ''}">2. 16-Bone Skeleton &amp; 3 Joints</button>
              <button type="button" class="nom-chip-btn" data-sci-tab="chemistry" style="${sciTab === 'chemistry' ? 'border-color:#38bdf8;color:#bae6fd' : ''}">3. Chemistry &amp; Preservation</button>
              <a class="nom-chip-btn" href="${base}project/science-poster.pdf" target="_blank" rel="noopener" style="text-decoration:none">§ Open science-poster.pdf ↗</a>
            </div>
            ${
              sciTab === 'poster'
                ? `
              <div class="nom-card" style="margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                  <strong style="color:#7dd3fc">Official Group A3 Biology &amp; Chemistry Poster</strong>
                  <span style="font-size:12px;color:#cbd5e1">Adult: <strong>206 bones</strong> (Newborn ~270 fusing with growth) · Skull 22 · Hand 27 · Foot 26</span>
                </div>
                <object data="${base}project/science-poster.pdf#view=FitH" type="application/pdf" style="width:100%;height:300px;border-radius:8px;border:1px solid rgba(56,189,248,0.35);background:#0f172a">
                  <p style="padding:14px;font-size:13px">Preview ready — <a href="${base}project/science-poster.pdf" target="_blank" rel="noopener" style="color:#38bdf8">open science-poster.pdf in a new tab</a>.</p>
                </object>
              </div>`
                : sciTab === 'anatomy'
                  ? `
              <div class="nom-grid-2" style="margin-bottom:10px">
                <div class="nom-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <strong style="color:#fde047">16 Labelled Skeletal Parts (${boneIdx + 1}/16)</strong>
                    <div style="display:flex;gap:4px">
                      <button type="button" class="nom-chip-btn" id="sci-bone-prev">◀ Prev</button>
                      <button type="button" class="nom-chip-btn" id="sci-bone-next">Next ▶</button>
                    </div>
                  </div>
                  <div style="padding:10px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(251,191,36,0.3);margin-bottom:8px">
                    <div style="font-size:15px;font-weight:800;color:#fffbeb">✦ ${escapeHtml(bName)}</div>
                    <p style="font-size:12.5px;color:#cbd5e1;margin:4px 0 0">${escapeHtml(bRole)}</p>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px">
                    ${boneFacts
                      .map(
                        ([nm], idx) =>
                          `<button type="button" class="nom-chip-btn" data-bone-idx="${idx}" style="font-size:11px;padding:3px 7px;${idx === boneIdx ? 'border-color:#fbbf24;color:#fef08a' : ''}">${escapeHtml(nm)}</button>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="nom-card">
                  <strong style="color:#38bdf8">Interactive Synovial Joint Simulator</strong>
                  <div style="display:flex;gap:5px;margin:6px 0">
                    <button type="button" class="nom-chip-btn" data-joint-kind="hinge" style="${jointKind === 'hinge' ? 'border-color:#38bdf8' : ''}">Hinge</button>
                    <button type="button" class="nom-chip-btn" data-joint-kind="ball" style="${jointKind === 'ball' ? 'border-color:#38bdf8' : ''}">Ball &amp; Socket</button>
                    <button type="button" class="nom-chip-btn" data-joint-kind="pivot" style="${jointKind === 'pivot' ? 'border-color:#38bdf8' : ''}">Pivot</button>
                  </div>
                  <svg viewBox="0 0 220 120" style="width:100%;height:110px;background:#09101d;border-radius:8px;border:1px solid rgba(56,189,248,0.25)">
                    <line x1="38" y1="78" x2="110" y2="78" stroke="#f8fafc" stroke-width="8" stroke-linecap="round" />
                    <line x1="110" y1="78" x2="${armX.toFixed(1)}" y2="${armY.toFixed(1)}" stroke="#38bdf8" stroke-width="7" stroke-linecap="round" />
                    <circle cx="110" cy="78" r="8" fill="#fbbf24" />
                    <path d="M 65 72 Q 92 ${Math.max(34, 68 - jointAngle * 0.22).toFixed(1)} ${(110 + (armX - 110) * 0.42).toFixed(1)} ${(78 + (armY - 78) * 0.42).toFixed(1)}" fill="none" stroke="#f43f5e" stroke-width="3" stroke-dasharray="4 2" />
                    <text x="12" y="20" fill="#bae6fd" font-size="11" font-family="sans-serif">${escapeHtml(jointSpecs[jointKind].name)} · ${jointAngle}°</text>
                  </svg>
                  <label style="display:block;font-size:12px;margin-top:6px;color:#e2e8f0">
                    Articulation Angle (${jointAngle}°):
                    <input type="range" id="sci-joint-slider" min="10" max="135" step="5" value="${jointAngle}" style="width:100%" />
                  </label>
                  <p style="font-size:11.5px;color:#cbd5e1;margin:4px 0 0">${escapeHtml(jointSpecs[jointKind].desc)}</p>
                </div>
              </div>`
                  : `
              <div class="nom-grid-2" style="margin-bottom:10px">
                <div style="display:grid;gap:6px">
                  ${chemModules
                    .map(
                      (cm, idx) => `
                    <button type="button" class="nom-card" data-chem-idx="${idx}" style="text-align:left;cursor:pointer;${selectedChemIdx === idx ? 'border-color:#38bdf8;background:rgba(56,189,248,0.12)' : ''}">
                      <strong style="font-size:12.5px;color:#f8fafc">${escapeHtml(cm.title)}</strong>
                      <div style="font-size:11px;color:#7dd3fc;margin-top:2px"><code>${escapeHtml(cm.formula)}</code></div>
                    </button>`
                    )
                    .join('')}
                </div>
                <div class="nom-card" style="border-color:#38bdf8">
                  <div style="font-size:11px;color:#7dd3fc;font-weight:700;text-transform:uppercase">Chemical Equation &amp; Structure</div>
                  <h3 style="margin:6px 0;color:#fffbeb;font-size:15px">${escapeHtml(chemModules[selectedChemIdx].title)}</h3>
                  <div style="padding:8px 10px;border-radius:8px;background:#09101d;color:#fde047;font-family:monospace;font-size:13px;margin-bottom:8px">
                    ${escapeHtml(chemModules[selectedChemIdx].formula)}
                  </div>
                  <p style="font-size:13px;color:#e2e8f0;line-height:1.55;margin:0">${escapeHtml(chemModules[selectedChemIdx].note)}</p>
                </div>
              </div>`
            }
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px">
              <span style="font-size:12px;color:${store.getState().filmContinuity.completedOmarScience ? '#4ade80' : '#bae6fd'}">
                ${store.getState().filmContinuity.completedOmarScience ? '✓ Omar’s Science Station Completed!' : 'Explore the 16 bones, 3 joint types & preservation chemistry, then verify below.'}
              </span>
              <div style="display:flex;gap:8px">
                <button type="button" class="nom-btn secondary" id="sci-jump-hazem">Next: Hazem’s Bridge Math (03:04)</button>
                <button type="button" class="nom-btn" id="sci-complete-btn">Complete Science Exhibits ✓</button>
              </div>
            </div>
          </div>
        `;
        wireCloseModalButtons();
        modalBackdropEl.querySelectorAll('[data-sci-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            sciTab = (btn as HTMLElement).dataset.sciTab as any;
            drawScienceModal();
          });
        });
        modalBackdropEl.querySelector('#sci-bone-prev')?.addEventListener('click', () => {
          boneIdx = (boneIdx - 1 + boneFacts.length) % boneFacts.length;
          drawScienceModal();
        });
        modalBackdropEl.querySelector('#sci-bone-next')?.addEventListener('click', () => {
          boneIdx = (boneIdx + 1) % boneFacts.length;
          drawScienceModal();
        });
        modalBackdropEl.querySelectorAll('[data-bone-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            boneIdx = Number((btn as HTMLElement).dataset.boneIdx);
            drawScienceModal();
          });
        });
        modalBackdropEl.querySelectorAll('[data-joint-kind]').forEach(btn => {
          btn.addEventListener('click', () => {
            jointKind = (btn as HTMLElement).dataset.jointKind as any;
            drawScienceModal();
          });
        });
        modalBackdropEl.querySelector('#sci-joint-slider')?.addEventListener('input', e => {
          jointAngle = Number((e.target as HTMLInputElement).value);
          drawScienceModal();
        });
        modalBackdropEl.querySelectorAll('[data-chem-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            selectedChemIdx = Number((btn as HTMLElement).dataset.chemIdx);
            drawScienceModal();
          });
        });
        modalBackdropEl.querySelector('#sci-complete-btn')?.addEventListener('click', () => {
          store.mutate(s => {
            s.filmContinuity.inspectedSciencePoster = true;
            s.filmContinuity.completedOmarScience = true;
            s.academicCompleted.science = true;
          });
          synth.playGuitarPluck(659.25, store.getState().settings.sfxVolume * 0.8, 0.5);
          world3d.triggerCelebrationBurst([16.2, 0.9, -27.4]);
          world3d.syncFromState(store.getState());
          closeModal();
          showToast('Omar’s Biology & Chemistry Station Complete! Next stop: Hazem at the Bridge of Destiny.');
        });
        modalBackdropEl.querySelector('#sci-jump-hazem')?.addEventListener('click', () => {
          store.mutate(s => {
            s.filmContinuity.inspectedSciencePoster = true;
            s.filmContinuity.completedOmarScience = true;
            s.academicCompleted.science = true;
          });
          world3d.teleportPlayer('living', [54.2, 0.0, -6.9], 0.15);
          world3d.syncFromState(store.getState());
          closeModal();
          showToast('Arrived at the Bridge of Destiny — speak with Hazem or inspect the Six-Function Car Station!');
        });
      };
      drawScienceModal();
      return;
    }

    // 1d. Hazem's Math Poster & Integrated Six-Function Bridge Car Game (03:04–03:59)
    else if (activeModal === 'car-bridge') {
      const base = (import.meta as any).env?.BASE_URL || '/';
      stopBridgeCarLoop();
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Hazem Six-Function Mathematical Bridge Car Game" style="max-width:920px">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">✦ Hazem’s Six-Function Bridge Car Course &amp; Task Sheet 2 (03:04–03:59)</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
            <span style="font-size:12.5px;color:#e2e8f0">
              Drive across <strong>3 Linear + 3 Quadratic</strong> continuous bridge segments (<code>0 ≤ x ≤ 24</code>) from <code>(0, 0)</code> to <code>(24, 2)</code>!
            </span>
            <div style="display:flex;flex-wrap:wrap;gap:5px">
              <a class="nom-chip-btn" href="${base}project/math.pdf" target="_blank" rel="noopener" style="text-decoration:none">§ math.pdf ↗</a>
              <a class="nom-chip-btn" href="${base}project/car-road-math.pdf" target="_blank" rel="noopener" style="text-decoration:none">§ car-road-math.pdf ↗</a>
              <a class="nom-chip-btn" href="${base}project/route-graph.pdf" target="_blank" rel="noopener" style="text-decoration:none">§ route-graph.pdf ↗</a>
              <a class="nom-chip-btn" href="${base}project/car-road-measurements.csv" target="_blank" rel="noopener" style="text-decoration:none">§ measurements.csv ↗</a>
            </div>
          </div>

          <div class="nom-card" style="padding:10px;border-color:#fbbf24;margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
              <div>
                <span id="cb-piece-badge" style="font-size:11px;font-weight:800;color:#fcd34d;text-transform:uppercase">Piece 1 of 6 · Linear</span>
                <div id="cb-eq-live" style="font-size:16px;font-weight:800;color:#fffbeb;font-family:monospace">y = 0.5x &nbsp; (0 ≤ x ≤ 4)</div>
              </div>
              <div style="text-align:right;font-size:12px;color:#bae6fd;font-family:monospace">
                <div id="cb-coords-live">x = 0.00 m · y = 0.00 m · Jump h(t) = 0.00 m</div>
                <div id="cb-status-live" style="color:#fde68a">Hold [→ / D] or Drive ▶ to traverse all 6 functions!</div>
              </div>
            </div>

            <canvas id="cb-canvas" width="840" height="220" style="width:100%;height:200px;border-radius:10px;background:#070d19;border:1px solid rgba(56,189,248,0.35);display:block"></canvas>

            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:8px">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="nom-chip-btn" id="cb-btn-left">◀ Reverse [A / ←]</button>
                <button type="button" class="nom-btn" id="cb-btn-right">Drive Forward ▶ [D / →]</button>
                <button type="button" class="nom-chip-btn" id="cb-btn-jump">▲ Parabolic Jump [Space]</button>
                <button type="button" class="nom-chip-btn" id="cb-btn-auto">▶ Auto-Drive All 6 Functions</button>
                <button type="button" class="nom-chip-btn" id="cb-btn-reset">↺ Reset (0,0)</button>
              </div>
              <div id="cb-seg-pills" style="display:flex;gap:4px;flex-wrap:wrap"></div>
            </div>
          </div>

          <div class="nom-grid-2">
            <div class="nom-card" style="padding:10px">
              <strong style="font-size:12.5px;color:#fde047">Official Task Sheet 2 Piecewise Route Graph</strong>
              <div style="margin-top:6px;border-radius:8px;overflow:hidden;border:1px solid rgba(255,255,255,0.12)">
                ${routeGraphSVG({ width: 420, height: 185 })}
              </div>
              <p style="font-size:11.5px;color:#cbd5e1;margin:6px 0 0">
                Continuous joins verified at <code>(4,2)</code>, <code>(8,2)</code>, <code>(12,1)</code>, <code>(16,1)</code>, <code>(20,2)</code> → Goal <code>(24,2)</code>. Jump arc: <code>h(t) = 11.2(t/${raceJump.duration})(1 - t/${raceJump.duration})</code> (peak <code>${raceJump.peakHeight} m</code>).
              </p>
            </div>
            <div class="nom-card" style="padding:10px;max-height:255px;overflow:auto">
              <strong style="font-size:12.5px;color:#38bdf8">6 Equations, Domains &amp; 03:42 Real-World Quadratics</strong>
              <div style="display:grid;gap:4px;margin-top:6px;font-size:11.5px">
                ${routeFunctions
                  .map(
                    (fn: any, i: number) => `
                  <div data-fn-row="${i}" style="padding:4px 7px;border-radius:6px;background:rgba(15,23,42,0.7);border-left:3px solid ${fn.kind === 'Linear' ? '#2dd4bf' : '#f59e0b'}">
                    <strong>f${i + 1} (${escapeHtml(fn.kind)}):</strong> <code>${escapeHtml(fn.equation)}</code> · <span style="color:#94a3b8">${escapeHtml(fn.domain)}</span>
                  </div>`
                  )
                  .join('')}
                <div style="padding:5px 7px;border-radius:6px;background:rgba(251,191,36,0.1);margin-top:3px">
                  <strong>03:42 Everyday Quadratics:</strong> Basketball <code>h(t) = -4.9t² + 6t + 2</code> · Garden max area <code>A(x) = -2x² + 20x</code> (<code>50 m²</code> at <code>x = 5</code>) · Plaza Arch <code>y = -0.25(x - 6)² + 9</code>.
                </div>
              </div>
            </div>
          </div>

          <details class="nom-math-evidence-drawer" style="margin-top:10px;border:1px solid rgba(251,191,36,0.32);border-radius:10px;padding:8px 12px;background:rgba(15,23,42,0.72)">
            <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:#fde68a">
              📐 Show Complete Task Sheet 2 Measured Scale Table, Continuity Proof &amp; Printable Files (s = 0.08)
            </summary>
            <div style="margin-top:8px;max-height:220px;overflow:auto;font-size:12px;color:#e2e8f0">
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                <a class="nom-chip-btn" href="${base}project/car-road-math.pdf" target="_blank" rel="noopener" style="text-decoration:none">📄 car-road-math.pdf ↗</a>
                <a class="nom-chip-btn" href="${base}project/car-road-measurements.csv" download style="text-decoration:none">⬇ car-road-measurements.csv</a>
                <a class="nom-chip-btn" href="${base}project/route-graph.pdf" target="_blank" rel="noopener" style="text-decoration:none">📈 route-graph.pdf ↗</a>
                <a class="nom-chip-btn" href="${base}project/math.pdf" target="_blank" rel="noopener" style="text-decoration:none">📘 math.pdf ↗</a>
              </div>
              ${mathEvidenceHTML()}
            </div>
          </details>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px">
            <span id="cb-unlock-banner" style="font-size:12.5px;font-weight:700;color:${state.filmContinuity.completedBridgeCar ? '#4ade80' : '#fcd34d'}">
              ${
                state.filmContinuity.completedBridgeCar
                  ? '✓ Bridge of Destiny & Next Destination Unlocked! Visit Sara (French Showcase) or Malek (Portal).'
                  : 'Drive to x = 24.0 m (Goal Portal) to lock all Bridge Equations & unlock the next destination!'
              }
            </span>
            <div style="display:flex;gap:8px">
              <button type="button" class="nom-btn secondary" id="cb-go-sara">Teleport to Sara (04:34 French)</button>
              <button type="button" class="nom-btn" data-close-modal>Return to 3D Bridge</button>
            </div>
          </div>
        </div>
      `;
      wireCloseModalButtons();

      const canvas = modalBackdropEl.querySelector('#cb-canvas') as HTMLCanvasElement;
      const ctx2d = canvas.getContext('2d')!;
      const badgeEl = modalBackdropEl.querySelector('#cb-piece-badge') as HTMLElement;
      const eqEl = modalBackdropEl.querySelector('#cb-eq-live') as HTMLElement;
      const coordsEl = modalBackdropEl.querySelector('#cb-coords-live') as HTMLElement;
      const statusEl = modalBackdropEl.querySelector('#cb-status-live') as HTMLElement;
      const pillsEl = modalBackdropEl.querySelector('#cb-seg-pills') as HTMLElement;
      const bannerEl = modalBackdropEl.querySelector('#cb-unlock-banner') as HTMLElement;

      let carX = 0;
      let carVx = 0;
      let holdLeft = false;
      let holdRight = false;
      let autoDrive = false;
      let jumpTime = -1;
      let finishedOnce = Boolean(store.getState().filmContinuity.completedBridgeCar);
      const visitedSegs = new Set<number>([0]);

      const triggerCarJump = () => {
        if (jumpTime < 0) {
          jumpTime = 0;
          synth.playGuitarPluck(523.25, store.getState().settings.sfxVolume * 0.55, 0.25);
        }
      };

      const onCarKeyDown = (ev: KeyboardEvent) => {
        if (ev.code === 'ArrowRight' || ev.code === 'KeyD') {
          holdRight = true;
          autoDrive = false;
        } else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') {
          holdLeft = true;
          autoDrive = false;
        } else if (ev.code === 'Space' || ev.code === 'ArrowUp' || ev.code === 'KeyW') {
          ev.preventDefault();
          triggerCarJump();
        }
      };
      const onCarKeyUp = (ev: KeyboardEvent) => {
        if (ev.code === 'ArrowRight' || ev.code === 'KeyD') holdRight = false;
        if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') holdLeft = false;
      };
      window.addEventListener('keydown', onCarKeyDown);
      window.addEventListener('keyup', onCarKeyUp);

      const bindHoldBtn = (sel: string, setter: (v: boolean) => void) => {
        const b = modalBackdropEl.querySelector(sel) as HTMLElement | null;
        if (!b) return;
        b.addEventListener('pointerdown', () => {
          autoDrive = false;
          setter(true);
        });
        b.addEventListener('pointerup', () => setter(false));
        b.addEventListener('pointerleave', () => setter(false));
        b.addEventListener('pointercancel', () => setter(false));
      };
      bindHoldBtn('#cb-btn-left', v => { holdLeft = v; });
      bindHoldBtn('#cb-btn-right', v => { holdRight = v; });
      modalBackdropEl.querySelector('#cb-btn-jump')?.addEventListener('click', triggerCarJump);
      modalBackdropEl.querySelector('#cb-btn-auto')?.addEventListener('click', () => {
        if (carX >= 23.9) carX = 0;
        autoDrive = !autoDrive;
      });
      modalBackdropEl.querySelector('#cb-btn-reset')?.addEventListener('click', () => {
        carX = 0;
        carVx = 0;
        autoDrive = false;
        jumpTime = -1;
      });
      modalBackdropEl.querySelector('#cb-go-sara')?.addEventListener('click', () => {
        world3d.teleportPlayer('living', [-19.6, 0.0, -29.0], 0.45);
        closeModal();
        showToast('Arrived at Sara’s International Festival Pavilion (04:34)!');
      });

      const mapX = (x: number) => 46 + (x / 24) * 748;
      const mapY = (y: number) => 182 - y * 28;

      let lastTs = performance.now();
      let carRaf = 0;
      const stepCar = (now: number) => {
        const dt = Math.min(0.4, Math.max(0.005, (now - lastTs) / 1000));
        lastTs = now;

        const prevCarX = carX;
        const targetDir = autoDrive ? 1 : (holdRight ? 1 : 0) - (holdLeft ? 1 : 0);
        if (targetDir !== 0) {
          carVx = Math.max(-7.5, Math.min(8.2, carVx + targetDir * 18 * dt));
        } else {
          carVx *= Math.pow(0.08, dt);
          if (Math.abs(carVx) < 0.04) carVx = 0;
        }
        carX = Math.max(0, Math.min(24, carX + carVx * dt));

        let jumpH = 0;
        if (jumpTime >= 0) {
          jumpTime += dt;
          if (jumpTime >= raceJump.duration) {
            jumpTime = -1;
          } else {
            jumpH = raceJumpHeight(jumpTime);
          }
        }

        const segIdx = Math.min(5, Math.floor(carX / 4));
        const loSeg = Math.min(segIdx, Math.min(5, Math.floor(prevCarX / 4)));
        const hiSeg = Math.max(segIdx, Math.min(5, Math.floor(prevCarX / 4)));
        for (let s = loSeg; s <= hiSeg; s++) visitedSegs.add(s);
        const fnMeta = routeFunctions[segIdx];
        const { height: roadY } = measureBridge(carX);
        const { height: aheadY } = measureBridge(Math.min(24, carX + 0.2));
        const slopeAngle = Math.atan2(aheadY - roadY, 0.2);

        if (carX >= 23.85 && !finishedOnce) {
          finishedOnce = true;
          autoDrive = false;
          store.completeBridgeCarDrive();
          synth.playSuccessArpeggio(store.getState().settings.sfxVolume * 0.85);
          world3d.triggerCelebrationBurst([18.4, 1.1, -32.2]);
          world3d.syncFromState(store.getState());
          statusEl.textContent = '✦ Goal (24, 2) Reached! All 6 Functions Verified & Bridge Unlocked!';
          statusEl.style.color = '#4ade80';
          bannerEl.textContent = '✓ Bridge of Destiny & Next Destination Unlocked! Visit Sara (French Showcase) or Malek (Portal).';
          bannerEl.style.color = '#4ade80';
          showToast('Six-Function Bridge Drive Complete! Bridge of Destiny & Portal Crossing Unlocked!');
        }

        badgeEl.textContent = `Piece ${fnMeta.id} of 6 · ${fnMeta.kind}`;
        eqEl.textContent = `${fnMeta.equation}   (${fnMeta.domain})`;
        coordsEl.textContent = `x = ${carX.toFixed(2)} m · y = ${roadY.toFixed(2)} m · Jump h(t) = ${jumpH.toFixed(2)} m`;

        pillsEl.innerHTML = routeFunctions
          .map((_: any, idx: number) => {
            const done = visitedSegs.has(idx) || finishedOnce;
            const cur = idx === segIdx;
            return `<span style="font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid ${cur ? '#fbbf24' : done ? '#4ade80' : '#475569'};color:${cur ? '#fef08a' : done ? '#86efac' : '#94a3b8'};background:${cur ? 'rgba(251,191,36,0.18)' : 'rgba(15,23,42,0.7)'}">f${idx + 1}${done ? '✓' : ''}</span>`;
          })
          .join('');

        // Render interactive 2D bridge + marigold stars + roadster
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        // Subtle coordinate grid
        ctx2d.strokeStyle = 'rgba(148,163,184,0.14)';
        ctx2d.lineWidth = 1;
        for (let gx = 0; gx <= 24; gx += 4) {
          const px = mapX(gx);
          ctx2d.beginPath();
          ctx2d.moveTo(px, 16);
          ctx2d.lineTo(px, 196);
          ctx2d.stroke();
          ctx2d.fillStyle = '#94a3b8';
          ctx2d.font = '11px monospace';
          ctx2d.fillText(`x=${gx}`, px - 12, 210);
        }
        for (let gy = 0; gy <= 5; gy++) {
          const py = mapY(gy);
          ctx2d.beginPath();
          ctx2d.moveTo(36, py);
          ctx2d.lineTo(804, py);
          ctx2d.stroke();
        }

        // Draw each of the 6 piecewise segments
        for (let s = 0; s < 6; s++) {
          const xStart = s * 4;
          const xEnd = xStart + 4;
          ctx2d.beginPath();
          for (let step = 0; step <= 24; step++) {
            const sx = xStart + (step / 24) * (xEnd - xStart);
            const sy = measureBridge(sx).height;
            const px = mapX(sx);
            const py = mapY(sy);
            if (step === 0) ctx2d.moveTo(px, py);
            else ctx2d.lineTo(px, py);
          }
          ctx2d.strokeStyle = s === segIdx ? '#fde047' : s % 2 === 0 ? '#2dd4bf' : '#fb923c';
          ctx2d.lineWidth = s === segIdx ? 5.5 : 3.5;
          ctx2d.stroke();
        }

        // Draw continuous join nodes (0,0), (4,2), (8,2), (12,1), (16,1), (20,2), (24,2)
        for (const jx of [0, 4, 8, 12, 16, 20, 24]) {
          const jy = measureBridge(jx).height;
          ctx2d.beginPath();
          ctx2d.arc(mapX(jx), mapY(jy), jx === 24 ? 7 : 4.5, 0, Math.PI * 2);
          ctx2d.fillStyle = jx === 24 ? '#38bdf8' : '#fffbeb';
          ctx2d.fill();
        }

        // Draw Festival Roadster at (carX, roadY + jumpH * 0.45)
        const cx = mapX(carX);
        const cy = mapY(roadY + jumpH * 0.45);
        ctx2d.save();
        ctx2d.translate(cx, cy - 8);
        ctx2d.rotate(-slopeAngle * 0.65);
        ctx2d.fillStyle = '#f97316';
        ctx2d.fillRect(-16, -8, 32, 11);
        ctx2d.fillStyle = '#fef3c7';
        ctx2d.fillRect(-9, -15, 18, 8);
        ctx2d.fillStyle = '#0f172a';
        ctx2d.beginPath();
        ctx2d.arc(-10, 4, 5, 0, Math.PI * 2);
        ctx2d.arc(10, 4, 5, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.restore();

        carRaf = requestAnimationFrame(stepCar);
      };
      carRaf = requestAnimationFrame(stepCar);

      bridgeCarCleanup = () => {
        cancelAnimationFrame(carRaf);
        window.removeEventListener('keydown', onCarKeyDown);
        window.removeEventListener('keyup', onCarKeyUp);
      };
      return;
    }

    // 1e. Sara's French Cultural Conversation + Separate German Showcase (04:34)
    else if (activeModal === 'sara-languages') {
      const base = (import.meta as any).env?.BASE_URL || '/';
      const frData = (languageInterviews as any).fr;
      const deData = (languageInterviews as any).de;
      let langTrack: 'fr' | 'de' = 'fr';

      const drawSaraModal = () => {
        const fc = store.getState().filmContinuity;
        const activePack = langTrack === 'fr' ? frData : deData;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Sara International Festival Languages">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">✦ Sara’s International Pavilion · French Encounter (04:34) &amp; German Track</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px">
              <div style="display:flex;gap:6px">
                <button type="button" class="nom-chip-btn" data-sara-tab="fr" style="${langTrack === 'fr' ? 'border-color:#fbbf24;color:#fef08a' : ''}">FR · French Cultural Conversation (04:34)</button>
                <button type="button" class="nom-chip-btn" data-sara-tab="de" style="${langTrack === 'de' ? 'border-color:#38bdf8;color:#bae6fd' : ''}">DE · Separate German Track &amp; Comic</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <a class="nom-chip-btn" href="${base}project/interviews/${langTrack}.mp4" download style="text-decoration:none">⬇ Download ${langTrack.toUpperCase()} Video (.mp4)</a>
                <a class="nom-chip-btn" href="${base}project/interviews/${langTrack}.vtt" download style="text-decoration:none">⬇ Captions (.vtt)</a>
                <a class="nom-chip-btn" href="${base}project/${langTrack === 'fr' ? 'french-interview.pdf' : 'german-interview.pdf'}" target="_blank" rel="noopener" style="text-decoration:none">§ Open ${langTrack === 'fr' ? 'french-interview.pdf' : 'german-interview.pdf'} ↗</a>
              </div>
            </div>

            <div class="nom-grid-2" style="margin-bottom:10px">
              <div class="nom-card">
                <strong style="color:#fde047">${escapeHtml(activePack.title)} (${escapeHtml(activePack.language)})</strong>
                <video controls preload="metadata" poster="${base}project/interviews/${langTrack}.jpg" style="width:100%;border-radius:8px;margin-top:6px;background:#09101d;max-height:210px">
                  <source src="${base}project/interviews/${langTrack}.mp4" type="video/mp4" />
                  <track kind="captions" src="${base}project/interviews/${langTrack}.vtt" srclang="${langTrack}" label="${escapeHtml(activePack.language)} captions" default />
                </video>
                ${
                  langTrack === 'de'
                    ? `<div style="margin-top:8px">
                        <strong style="font-size:12px;color:#7dd3fc">8-Panel Comic · “Eine Zitrone für Oma” (Malek &amp; Mokhles)</strong>
                        <img src="${base}academics/german-comic.jpg" alt="Eine Zitrone für Oma German comic" style="width:100%;max-height:150px;object-fit:contain;border-radius:8px;margin-top:4px;border:1px solid rgba(56,189,248,0.3)" />
                      </div>`
                    : `<p style="font-size:12px;color:#cbd5e1;margin:8px 0 0">Voiced French festival reportage hosted at Sara’s pavilion with synchronized French captions (<code>fr.vtt</code>) and Class 10E Group 2 presenters.</p>`
                }
              </div>
              <div class="nom-card" style="max-height:310px;overflow:auto">
                <strong style="color:#38bdf8">8-Turn Cultural Dialogue (${langTrack.toUpperCase()} + English)</strong>
                ${activePack.turns
                  .map(
                    (t: any) => `
                  <div style="margin:7px 0;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:12px">
                    <strong style="color:#fde68a">${escapeHtml(t.role === 'reporter' ? activePack.reporter : activePack.tourist)}:</strong> ${escapeHtml(t.text)}
                    <div style="color:#94a3b8;font-size:11px;margin-top:2px"><em>EN:</em> ${escapeHtml(t.translation)}</div>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="nom-card">
              <strong style="font-size:13px;color:#fef08a">
                ${
                  langTrack === 'fr'
                    ? 'French Cultural Check: Which respectful French greeting & register welcomes festival guests and honors remembrance?'
                    : 'German Cultural Check: How does the tourist explain Día de los Muertos in German?'
                }
              </strong>
              <div style="display:grid;gap:6px;margin-top:8px">
                ${
                  langTrack === 'fr'
                    ? `
                  <button type="button" class="nom-btn secondary" data-sara-ans="fr-correct" style="text-align:left">« Bonsoir ! Bienvenue — c’est une fête de mémoire qui célèbre la vie de nos proches avec respect. » (Courteous « vous »)</button>
                  <button type="button" class="nom-btn secondary" data-sara-ans="fr-wrong" style="text-align:left">« Salut, c’est seulement une fête d’horreur sans histoire familiale. »</button>`
                    : `
                  <button type="button" class="nom-btn secondary" data-sara-ans="de-correct" style="text-align:left">„Es ist kein trauriges Fest, sondern Erinnerung mit Kerzen, Studentenblumen und Lieblingsessen.“</button>
                  <button type="button" class="nom-btn secondary" data-sara-ans="de-wrong" style="text-align:left">„Es hat nichts mit Familie oder Erinnerung zu tun.“</button>`
                }
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px">
              <span style="font-size:12px;color:${fc.completedSaraFrench ? '#4ade80' : '#fcd34d'}">
                French Encounter: <strong>${fc.completedSaraFrench ? 'Completed ✓' : 'Pending'}</strong> · Separate German Track: <strong>${fc.reviewedGermanContent ? 'Explored ✓' : 'Available in Tab 2'}</strong>
              </span>
              <button type="button" class="nom-btn secondary" id="sara-jump-malek">Next: Malek at the Sky Portal →</button>
            </div>
          </div>
        `;
        wireCloseModalButtons();
        modalBackdropEl.querySelectorAll('[data-sara-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            langTrack = (btn as HTMLElement).dataset.saraTab as 'fr' | 'de';
            if (langTrack === 'de') {
              store.mutate(s => {
                s.filmContinuity.reviewedGermanContent = true;
              });
            }
            drawSaraModal();
          });
        });
        modalBackdropEl.querySelectorAll('[data-sara-ans]').forEach(btn => {
          btn.addEventListener('click', () => {
            const ans = (btn as HTMLElement).dataset.saraAns;
            if (ans === 'fr-correct') {
              store.mutate(s => {
                s.filmContinuity.completedSaraFrench = true;
                s.academicCompleted.languages = true;
              });
              synth.playGuitarPluck(587.33, store.getState().settings.sfxVolume * 0.8, 0.5);
              world3d.triggerCelebrationBurst([-18.8, 1.0, -29.8]);
              world3d.syncFromState(store.getState());
              showToast('Sara’s French Cultural Encounter Complete! Speak with Guardian Malek at the Portal!');
              drawSaraModal();
            } else if (ans === 'de-correct') {
              store.mutate(s => {
                s.filmContinuity.reviewedGermanContent = true;
              });
              synth.playGuitarPluck(659.25, store.getState().settings.sfxVolume * 0.8, 0.45);
              world3d.triggerCelebrationBurst([-18.8, 1.0, -29.8]);
              showToast('German Cultural Showcase & Comic Verified!');
              drawSaraModal();
            } else {
              showToast('Remember: Día de los Muertos honors loved ones with warmth, courtesy, and joyful remembrance!');
            }
          });
        });
        modalBackdropEl.querySelector('#sara-jump-malek')?.addEventListener('click', () => {
          world3d.teleportPlayer('living', [58.0, 0.0, -10.2], -0.65);
          closeModal();
          showToast('Arrived at the Portal Threshold — speak with Guardian Malek!');
        });
      };
      drawSaraModal();
      return;
    }

    // 2. Courtyard Ofrenda Inspector & Physical Placement (Chapter 4)
    else if (activeModal === 'ofrenda') {
      const unplacedCount = state.collectedOfrendaItems.filter((id: string) => !state.placedOfrendaItems.includes(id)).length;
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Courtyard Ofrenda">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">🕯️ Abuela Elena’s Family Ofrenda (${state.placedOfrendaItems.length}/6 Placed)</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
          </div>
          <p style="margin-top:0;font-size:13.5px;color:#e2e8f0">Each memorial object carries a personal memory. Recover all six across town and place them physically onto the three-tier courtyard altar.</p>
          <div class="nom-grid-2">
            ${OFRENDA_ITEMS.map(item => {
              const placed = state.placedOfrendaItems.includes(item.id);
              const collected = state.collectedOfrendaItems.includes(item.id);
              return `
                <div class="nom-card ${placed ? 'done' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>${item.icon} ${escapeHtml(item.name)}</strong>
                    <span style="font-size:11px;color:${placed ? '#4ade80' : collected ? '#facc15' : '#94a3b8'}">
                      ${placed ? 'Placed on Altar ✓' : collected ? 'In Satchel (Ready)' : 'Missing'}
                    </span>
                  </div>
                  <p style="font-size:12px;color:#cbd5e1;margin:6px 0 0">
                    ${collected || placed ? escapeHtml(item.story) : `<strong>Clue:</strong> ${escapeHtml(item.clue)}`}
                  </p>
                </div>
              `;
            }).join('')}
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
            ${
              unplacedCount > 0
                ? `<button type="button" class="nom-btn" id="nom-place-ofrenda-btn">Place ${unplacedCount} Recovered Offering(s) on 3D Altar</button>`
                : ''
            }
            <button type="button" class="nom-btn secondary" data-close-modal>Done</button>
          </div>
        </div>
      `;
      modalBackdropEl.querySelector('#nom-place-ofrenda-btn')?.addEventListener('click', () => {
        const res = store.placeAvailableOfrendaItems();
        synth.playGuitarPluck(587.33, state.settings.sfxVolume * 0.85, 0.6);
        world3d.triggerCelebrationBurst([-13.5, 1.2, -27.5]);
        world3d.syncFromState(store.getState());
        if (res.totalPlaced >= 6) {
          closeModal();
          world3d.playPresetShot('shot_12', 1.0, () => {
            showToast('All 6 Offerings Placed! The Bridge of Destiny in the Memorial Garden is now unlocked!');
          });
        } else {
          renderActiveModal();
        }
      });
    }

    // 3. Sofia's Papel Picado & ICT Print Studio (Chapter 3)
    else if (activeModal === 'workshop') {
      const cur = { ...state.papelPicado };
      const drawWorkshopModal = () => {
        const selectedMode =
          PAPEL_PICADO_OPTIONS.colorModes.find(m => m.id === cur.colorModeId) ?? PAPEL_PICADO_OPTIONS.colorModes[0];
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Papel Picado & ICT Print Studio">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">✂️ Sofia’s Papel Picado &amp; 300 PPI Digital Print Studio</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <div class="nom-grid-2">
              <div>
                <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px">1. Festive Color Palette</label>
                <select class="nom-studio-select" id="nom-pp-palette" style="width:100%;margin-bottom:10px">
                  ${PAPEL_PICADO_OPTIONS.palettes
                    .map(p => `<option value="${p.id}" ${p.id === cur.paletteId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`)
                    .join('')}
                </select>
                <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px">2. Chiseled Cutout Pattern</label>
                <select class="nom-studio-select" id="nom-pp-pattern" style="width:100%;margin-bottom:10px">
                  ${PAPEL_PICADO_OPTIONS.patterns
                    .map(p => `<option value="${p.id}" ${p.id === cur.patternId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`)
                    .join('')}
                </select>
                <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px">3. ICT Color Mode &amp; Print Resolution</label>
                <select class="nom-studio-select" id="nom-pp-mode" style="width:100%;margin-bottom:10px">
                  ${PAPEL_PICADO_OPTIONS.colorModes
                    .map(m => `<option value="${m.id}" ${m.id === cur.colorModeId ? 'selected' : ''}>${escapeHtml(m.name)}</option>`)
                    .join('')}
                </select>
                <div class="nom-card" style="font-size:12px;line-height:1.45">
                  <strong>ICT Specification Check:</strong><br/>
                  ${escapeHtml(selectedMode.useCase)}<br/>
                  <em>Print formula:</em> 120 mm ÷ 25.4 mm/in × 300 PPI = <strong>1417 × 1417 px</strong> (GIMP .ora/.png master).
                </div>
              </div>
              <div style="display:grid;place-items:center">
                <div id="nom-pp-preview-wrap" class="nom-card" style="text-align:center;width:100%">
                  <div style="font-size:12px;color:#fcd34d;margin-bottom:6px">Live 3D Banner Texture Preview</div>
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
              <button type="button" class="nom-btn" id="nom-pp-apply">Hang Custom Banners Across Main Plaza (+25% Readiness)</button>
            </div>
          </div>
        `;
        const tex = buildPapelPicadoTexture(cur);
        const previewCanvas = tex.image as HTMLCanvasElement;
        previewCanvas.style.maxWidth = '240px';
        previewCanvas.style.borderRadius = '8px';
        modalBackdropEl.querySelector('#nom-pp-preview-wrap')?.append(previewCanvas);
        tex.dispose();

        modalBackdropEl.querySelector('#nom-pp-palette')?.addEventListener('change', e => {
          cur.paletteId = (e.target as HTMLSelectElement).value;
          drawWorkshopModal();
        });
        modalBackdropEl.querySelector('#nom-pp-pattern')?.addEventListener('change', e => {
          cur.patternId = (e.target as HTMLSelectElement).value;
          drawWorkshopModal();
        });
        modalBackdropEl.querySelector('#nom-pp-mode')?.addEventListener('change', e => {
          cur.colorModeId = (e.target as HTMLSelectElement).value;
          drawWorkshopModal();
        });
        modalBackdropEl.querySelector('#nom-pp-apply')?.addEventListener('click', () => {
          store.savePapelPicadoDesign(cur);
          synth.playGuitarPluck(523.25, state.settings.sfxVolume * 0.8, 0.5);
          world3d.syncFromState(store.getState());
          closeModal();
          showToast('Custom 3D Papel Picado Banners hung across the Main Plaza! (ICT Challenge Complete)');
        });
        wireCloseModalButtons();
      };
      drawWorkshopModal();
      return;
    }

    // 4. Bridge of Destiny 3D Mathematical Console (Chapter 5 — Live Sliders + Coordinate Graph + 3D Arches)
    else if (activeModal === 'math') {
      const bm = state.bridgeMath;
      const p = { ...bm.params };

      const paintMathGraph = () => {
        const cv = modalBackdropEl.querySelector('#m-live-graph') as HTMLCanvasElement | null;
        const g = cv?.getContext('2d');
        if (!cv || !g) return;
        const W = cv.width;
        const H = cv.height;
        g.clearRect(0, 0, W, H);
        g.fillStyle = 'rgba(11, 10, 28, 0.92)';
        g.fillRect(0, 0, W, H);

        const toPx = (x: number, y: number): [number, number] => [
          28 + (x / 21) * (W - 42),
          H - 22 - ((y + 0.8) / 5.8) * (H - 34),
        ];

        // Subtle coordinate grid
        g.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        g.lineWidth = 1;
        for (let gx = 2; gx <= 20; gx += 2) {
          const [px] = toPx(gx, 0);
          g.beginPath(); g.moveTo(px, 8); g.lineTo(px, H - 16); g.stroke();
        }
        for (let gy = 0; gy <= 4; gy += 1) {
          const [, py] = toPx(0, gy);
          g.beginPath(); g.moveTo(28, py); g.lineTo(W - 12, py); g.stroke();
        }

        // X & Y axes
        const [ox, oy] = toPx(0, 0);
        g.strokeStyle = 'rgba(254, 243, 199, 0.55)';
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(28, oy); g.lineTo(W - 10, oy); g.stroke();
        g.beginPath(); g.moveTo(ox, 8); g.lineTo(ox, H - 14); g.stroke();

        // Dotted Golden Target Curves
        g.save();
        g.setLineDash([4, 4]);
        g.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        g.lineWidth = 2;
        const drawPiece = (x0: number, x1: number, fn: (x: number) => number) => {
          g.beginPath();
          for (let i = 0; i <= 32; i++) {
            const x = x0 + (i / 32) * (x1 - x0);
            const [px, py] = toPx(x, Math.max(-0.8, Math.min(5.2, fn(x))));
            if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.stroke();
        };
        drawPiece(2, 10, x => -0.5 * (x - 6) ** 2 + 4);
        drawPiece(12, 16, x => -0.5 * (x - 14) ** 2 + 3);
        drawPiece(16, 20, x => 0.25 * x - 3);
        g.restore();

        // Live Player Curves (Gold when locked, Cyan while shaping)
        const sNow = store.getState().bridgeMath;
        g.lineWidth = 3;
        g.strokeStyle = sNow.trajectory ? '#fbbf24' : '#38bdf8';
        drawPiece(2, 10, x => p.trajA * (x - p.trajH) ** 2 + p.trajK);

        g.strokeStyle = sNow.arch ? '#fbbf24' : '#38bdf8';
        drawPiece(12, 16, x => p.archA * (x - p.archH) ** 2 + p.archK);

        g.strokeStyle = sNow.linear ? '#fbbf24' : '#2dd4bf';
        drawPiece(16, 20, x => p.linM * x + p.linB);

        // Vertex Markers
        for (const [vx, vy] of [[p.trajH, p.trajK], [p.archH, p.archK]]) {
          const [px, py] = toPx(vx, Math.max(-0.5, Math.min(5.0, vy)));
          g.fillStyle = '#fde047';
          g.beginPath(); g.arc(px, py, 4, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#cbd5e1';
        g.font = '10px system-ui, sans-serif';
        g.fillText('I: Trajectory [2..10]', 34, 18);
        g.fillText('II: Arch [12..16]', 235, 18);
        g.fillText('III: Ramp [16..20]', 365, 18);
      };

      const drawMathModal = (feedbackMsg = '') => {
        const evalTraj = evaluateBridgeMechanism('trajectory', { a: p.trajA, h: p.trajH, k: p.trajK });
        const evalArch = evaluateBridgeMechanism('arch', { a: p.archA, h: p.archH, k: p.archK });
        const evalLin = evaluateBridgeMechanism('linear', { m: p.linM, b: p.linB });
        const curBm = store.getState().bridgeMath;
        const allThreeDone = curBm.trajectory && curBm.arch && curBm.linear;

        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Bridge of Destiny Mathematical Console">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">📐 Bridge of Destiny · Live 3D Function Sculptor</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p style="margin-top:0;font-size:12.5px;color:#e2e8f0">Drag any slider or type values to bend the real 3D glowing marigold arches right beside you! Dotted gold = target path.</p>
            <canvas id="m-live-graph" width="480" height="132" style="width:100%;border-radius:10px;border:1px solid rgba(251,191,36,0.4);margin-bottom:10px;display:block"></canvas>
            ${feedbackMsg ? `<div class="nom-dlg-note">${escapeHtml(feedbackMsg)}</div>` : ''}

            <div class="nom-card ${curBm.trajectory ? 'done' : ''}" style="margin-bottom:8px;padding:10px">
              <div style="display:flex;justify-content:space-between;font-size:12.5px">
                <strong>${escapeHtml(BRIDGE_MATH_CHALLENGES.trajectory.title)}</strong>
                <span>Target: <code>y = -0.5(x - 6)² + 4</code></span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;margin-top:6px">
                <label>a <input type="range" min="-1.5" max="0.5" step="0.25" value="${p.trajA}" data-m-sl="trajA" style="width:56px"><input type="number" step="0.25" min="-2" max="1" value="${p.trajA}" id="m-traj-a" class="nom-input" style="width:58px"></label>
                <label>h <input type="range" min="2" max="10" step="0.5" value="${p.trajH}" data-m-sl="trajH" style="width:56px"><input type="number" step="0.5" min="2" max="10" value="${p.trajH}" id="m-traj-h" class="nom-input" style="width:54px"></label>
                <label>k <input type="range" min="0" max="5" step="0.5" value="${p.trajK}" data-m-sl="trajK" style="width:56px"><input type="number" step="0.5" min="0" max="6" value="${p.trajK}" id="m-traj-k" class="nom-input" style="width:54px"></label>
                <button type="button" class="nom-btn" id="m-traj-check" style="padding:6px 10px">Lock I</button>
              </div>
              <div id="m-hint-traj" style="font-size:11px;color:#fde68a;margin-top:4px">${escapeHtml(evalTraj.hint)} · <em>Roots: ${BRIDGE_MATH_CHALLENGES.trajectory.rootsLabel}</em></div>
            </div>

            <div class="nom-card ${curBm.arch ? 'done' : ''}" style="margin-bottom:8px;padding:10px">
              <div style="display:flex;justify-content:space-between;font-size:12.5px">
                <strong>${escapeHtml(BRIDGE_MATH_CHALLENGES.arch.title)}</strong>
                <span>Target: <code>y = -0.5(x - 14)² + 3</code></span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;margin-top:6px">
                <label>a <input type="range" min="-1.5" max="0.5" step="0.25" value="${p.archA}" data-m-sl="archA" style="width:56px"><input type="number" step="0.25" min="-2" max="1" value="${p.archA}" id="m-arch-a" class="nom-input" style="width:58px"></label>
                <label>h <input type="range" min="12" max="16" step="0.5" value="${p.archH}" data-m-sl="archH" style="width:56px"><input type="number" step="0.5" min="12" max="16" value="${p.archH}" id="m-arch-h" class="nom-input" style="width:54px"></label>
                <label>k <input type="range" min="0" max="5" step="0.5" value="${p.archK}" data-m-sl="archK" style="width:56px"><input type="number" step="0.5" min="0" max="5" value="${p.archK}" id="m-arch-k" class="nom-input" style="width:54px"></label>
                <button type="button" class="nom-btn" id="m-arch-check" style="padding:6px 10px">Lock II</button>
              </div>
              <div id="m-hint-arch" style="font-size:11px;color:#fde68a;margin-top:4px">${escapeHtml(evalArch.hint)}</div>
            </div>

            <div class="nom-card ${curBm.linear ? 'done' : ''}" style="margin-bottom:8px;padding:10px">
              <div style="display:flex;justify-content:space-between;font-size:12.5px">
                <strong>${escapeHtml(BRIDGE_MATH_CHALLENGES.linear.title)}</strong>
                <span>Target: <code>y = 0.25x - 3</code></span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;margin-top:6px">
                <label>Slope m <input type="range" min="-0.5" max="0.75" step="0.05" value="${p.linM}" data-m-sl="linM" style="width:68px"><input type="number" step="0.05" min="-1" max="1" value="${p.linM}" id="m-lin-m" class="nom-input" style="width:62px"></label>
                <label>Intercept b <input type="range" min="-6" max="2" step="0.5" value="${p.linB}" data-m-sl="linB" style="width:68px"><input type="number" step="0.5" min="-8" max="6" value="${p.linB}" id="m-lin-b" class="nom-input" style="width:58px"></label>
                <button type="button" class="nom-btn" id="m-lin-check" style="padding:6px 10px">Lock III</button>
              </div>
              <div id="m-hint-lin" style="font-size:11px;color:#fde68a;margin-top:4px">${escapeHtml(evalLin.hint)}</div>
            </div>

            <details style="font-size:11.5px;color:#cbd5e1;margin-bottom:10px">
              <summary style="cursor:pointer;color:#2dd4bf;font-weight:700">Show Step-by-Step Worked Examples</summary>
              <p>${escapeHtml(BRIDGE_MATH_CHALLENGES.trajectory.workedExample)}</p>
              <p>${escapeHtml(BRIDGE_MATH_CHALLENGES.arch.workedExample)}</p>
              <p>${escapeHtml(BRIDGE_MATH_CHALLENGES.linear.workedExample)}</p>
            </details>

            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
              <label style="font-size:12px;display:flex;align-items:center;gap:6px">
                <input type="checkbox" id="m-assist-toggle" ${store.getState().settings.platformAssist ? 'checked' : ''}>
                Steady Bridge Assist (golden safety deck)
              </label>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${
                  allThreeDone
                    ? `<button type="button" class="nom-btn" id="m-jump-pad0">Step onto Bridge Pad 0</button>
                       <button type="button" class="nom-btn secondary" id="m-cross-now">Ceremonial Sky-Bridge Crossing →</button>`
                    : ''
                }
                <button type="button" class="nom-btn secondary" data-close-modal>Done</button>
              </div>
            </div>
          </div>
        `;

        paintMathGraph();

        const syncLiveCurvePreview = () => {
          store.mutate(s => {
            Object.assign(s.bridgeMath.params, p);
          }, { autosave: false });
          world3d.syncFromState(store.getState());
          paintMathGraph();
        };

        const idMap: Record<string, string> = {
          trajA: '#m-traj-a', trajH: '#m-traj-h', trajK: '#m-traj-k',
          archA: '#m-arch-a', archH: '#m-arch-h', archK: '#m-arch-k',
          linM: '#m-lin-m', linB: '#m-lin-b',
        };
        modalBackdropEl.querySelectorAll('[data-m-sl]').forEach(sl => {
          sl.addEventListener('input', e => {
            const key = (e.target as HTMLElement).dataset.mSl!;
            const val = Number((e.target as HTMLInputElement).value);
            (p as any)[key] = val;
            const numEl = modalBackdropEl.querySelector(idMap[key]) as HTMLInputElement | null;
            if (numEl) numEl.value = String(val);
            syncLiveCurvePreview();
          });
        });
        for (const [key, sel] of Object.entries(idMap)) {
          modalBackdropEl.querySelector(sel)?.addEventListener('input', e => {
            const val = Number((e.target as HTMLInputElement).value);
            if (!Number.isNaN(val)) {
              (p as any)[key] = val;
              const slEl = modalBackdropEl.querySelector(`[data-m-sl="${key}"]`) as HTMLInputElement | null;
              if (slEl) slEl.value = String(val);
              syncLiveCurvePreview();
            }
          });
        }

        modalBackdropEl.querySelector('#m-traj-check')?.addEventListener('click', () => {
          p.trajA = Number((modalBackdropEl.querySelector('#m-traj-a') as HTMLInputElement).value);
          p.trajH = Number((modalBackdropEl.querySelector('#m-traj-h') as HTMLInputElement).value);
          p.trajK = Number((modalBackdropEl.querySelector('#m-traj-k') as HTMLInputElement).value);
          const r = store.submitBridgeMechanism('trajectory', { a: p.trajA, h: p.trajH, k: p.trajK });
          if (r.ok) synth.playSuccessArpeggio(state.settings.sfxVolume * 0.75);
          else synth.playGuitarPluck(220, state.settings.sfxVolume * 0.5, 0.25);
          world3d.syncFromState(store.getState());
          drawMathModal(r.hint);
        });

        modalBackdropEl.querySelector('#m-arch-check')?.addEventListener('click', () => {
          p.archA = Number((modalBackdropEl.querySelector('#m-arch-a') as HTMLInputElement).value);
          p.archH = Number((modalBackdropEl.querySelector('#m-arch-h') as HTMLInputElement).value);
          p.archK = Number((modalBackdropEl.querySelector('#m-arch-k') as HTMLInputElement).value);
          const r = store.submitBridgeMechanism('arch', { a: p.archA, h: p.archH, k: p.archK });
          if (r.ok) synth.playSuccessArpeggio(state.settings.sfxVolume * 0.75);
          else synth.playGuitarPluck(220, state.settings.sfxVolume * 0.5, 0.25);
          world3d.syncFromState(store.getState());
          drawMathModal(r.hint);
        });

        modalBackdropEl.querySelector('#m-lin-check')?.addEventListener('click', () => {
          p.linM = Number((modalBackdropEl.querySelector('#m-lin-m') as HTMLInputElement).value);
          p.linB = Number((modalBackdropEl.querySelector('#m-lin-b') as HTMLInputElement).value);
          const r = store.submitBridgeMechanism('linear', { m: p.linM, b: p.linB });
          if (r.ok) synth.playSuccessArpeggio(state.settings.sfxVolume * 0.85);
          else synth.playGuitarPluck(220, state.settings.sfxVolume * 0.5, 0.25);
          world3d.syncFromState(store.getState());
          drawMathModal(r.hint);
        });

        modalBackdropEl.querySelector('#m-assist-toggle')?.addEventListener('change', e => {
          store.mutate(s => {
            s.settings.platformAssist = (e.target as HTMLInputElement).checked;
          });
          world3d.syncFromState(store.getState());
        });

        modalBackdropEl.querySelector('#m-jump-pad0')?.addEventListener('click', () => {
          world3d.teleportPlayer('living', [56.0, 0.56, -8.8], 0);
          closeModal();
          showToast('Use WASD + Space to jump across the 7 glowing Marigold Platforms to the swirling Destiny Portal!');
        });

        modalBackdropEl.querySelector('#m-cross-now')?.addEventListener('click', () => {
          closeModal();
          triggerSkyBridgeCrossing();
        });

        wireCloseModalButtons();
      };
      drawMathModal();
      return;
    }

    // 5. Forgotten Memories (Chapter 8 — 4 Distinct Non-Repetitive Mini-Experiences)
    else if (activeModal.startsWith('memory:')) {
      const memId = activeModal.split(':')[1];
      const mem = FORGOTTEN_MEMORIES.find(m => m.id === memId) ?? FORGOTTEN_MEMORIES[0];
      const alreadyDone = state.restoredMemories.includes(mem.id);

      const renderVignetteSuccess = () => {
        store.completeMemory(mem.id);
        world3d.syncFromState(store.getState());
        synth.playGuitarPluck(587.33, state.settings.sfxVolume * 0.85, 0.7);
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(mem.vignetteTitle)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">✨ ${escapeHtml(mem.vignetteTitle)} (Memory Restored!)</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <canvas id="nom-mem-canvas" width="640" height="240" style="width:100%;border-radius:12px;border:1px solid #fbbf24;margin-bottom:12px"></canvas>
            <p style="font-size:15px;line-height:1.6;color:#fef3c7">${escapeHtml(mem.vignetteText)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px">
              <span style="font-size:12.5px;color:#4ade80">Forgotten Memories Restored: ${store.getState().restoredMemories.length}/4</span>
              <button type="button" class="nom-btn" data-close-modal>Hold This Memory Close</button>
            </div>
          </div>
        `;
        const cv = modalBackdropEl.querySelector('#nom-mem-canvas') as HTMLCanvasElement;
        const ctx2d = cv?.getContext('2d');
        if (ctx2d) {
          const grad = ctx2d.createLinearGradient(0, 0, 640, 240);
          grad.addColorStop(0, '#1e1b4b');
          grad.addColorStop(0.5, mem.palette[0]);
          grad.addColorStop(1, mem.palette[2]);
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(0, 0, 640, 240);
          for (let i = 0; i < 28; i++) {
            ctx2d.fillStyle = i % 2 ? mem.palette[1] : '#fffbeb';
            ctx2d.globalAlpha = 0.55;
            ctx2d.beginPath();
            ctx2d.arc((i * 73) % 640, (i * 47) % 240, 4 + (i % 7), 0, Math.PI * 2);
            ctx2d.fill();
          }
          ctx2d.globalAlpha = 1;
          ctx2d.fillStyle = '#fffbeb';
          ctx2d.font = 'bold 24px Georgia, serif';
          ctx2d.textAlign = 'center';
          ctx2d.fillText(mem.vignetteTitle, 320, 125);
        }
        wireCloseModalButtons();
      };

      if (alreadyDone) {
        renderVignetteSuccess();
        return;
      }

      if (mem.mechanic === 'photo-focus') {
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(mem.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🖼️ ${escapeHtml(mem.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p>${escapeHtml(mem.subtitle)}</p>
            <div class="nom-card" style="display:grid;gap:10px">
              <label>Foreground Bicycle Lens (Target ~40): <input type="range" min="0" max="100" value="15" id="pf-1"></label>
              <label>Courtyard Archway Depth (Target ~70): <input type="range" min="0" max="100" value="25" id="pf-2"></label>
              <label>Afternoon Sunbeam Warmth (Target ~55): <input type="range" min="0" max="100" value="85" id="pf-3"></label>
              <div id="pf-status" style="font-size:12.5px;color:#fde68a">Adjust the three focus rings until the portrait sharpens into golden focus!</div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
              <button type="button" class="nom-btn" id="pf-awaken">Focus Portrait</button>
            </div>
          </div>
        `;
        modalBackdropEl.querySelector('#pf-awaken')?.addEventListener('click', () => {
          const v1 = Number((modalBackdropEl.querySelector('#pf-1') as HTMLInputElement).value);
          const v2 = Number((modalBackdropEl.querySelector('#pf-2') as HTMLInputElement).value);
          const v3 = Number((modalBackdropEl.querySelector('#pf-3') as HTMLInputElement).value);
          if (Math.abs(v1 - 40) <= 18 && Math.abs(v2 - 70) <= 18 && Math.abs(v3 - 55) <= 18) {
            renderVignetteSuccess();
          } else {
            (modalBackdropEl.querySelector('#pf-status') as HTMLElement).textContent =
              `Current rings: (${v1}, ${v2}, ${v3}) — bring them near (40, 70, 55) to clear the blur!`;
          }
        });
      } else if (mem.mechanic === 'craft-restore') {
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(mem.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🏺 ${escapeHtml(mem.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p>${escapeHtml(mem.subtitle)}</p>
            <div class="nom-card" style="display:grid;gap:10px">
              <label>Inner Rim Motif:
                <select id="cr-1" class="nom-studio-select">
                  <option value="marigold-petals">20-Petal Cempasúchil Ring</option>
                  <option value="neon-grid">Modern Neon Grid</option>
                </select>
              </label>
              <label>Center Glaze Band:
                <select id="cr-2" class="nom-studio-select">
                  <option value="cobalt-feather">Puebla Cobalt Feather</option>
                  <option value="plastic-stripe">Chrome Stripe</option>
                </select>
              </label>
              <label>Baker’s Blessing Crest:
                <select id="cr-3" class="nom-studio-select">
                  <option value="wheat-sheaf">Golden Wheat &amp; Orange Blossom</option>
                  <option value="iron-gear">Industrial Gear</option>
                </select>
              </label>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:14px">
              <button type="button" class="nom-btn" id="cr-restore">Restore Ceremonial Bowl</button>
            </div>
          </div>
        `;
        modalBackdropEl.querySelector('#cr-restore')?.addEventListener('click', () => {
          const c1 = (modalBackdropEl.querySelector('#cr-1') as HTMLSelectElement).value;
          const c2 = (modalBackdropEl.querySelector('#cr-2') as HTMLSelectElement).value;
          const c3 = (modalBackdropEl.querySelector('#cr-3') as HTMLSelectElement).value;
          if (c1 === 'marigold-petals' && c2 === 'cobalt-feather' && c3 === 'wheat-sheaf') {
            renderVignetteSuccess();
          } else {
            showToast('Choose the three traditional Mexican ceramic & bakery motifs!');
          }
        });
      } else if (mem.mechanic === 'guitar-echo') {
        const played: number[] = [];
        const freqs = mem.frequencies!;
        const names = mem.melodyNotes!;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(mem.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🎸 ${escapeHtml(mem.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p>${escapeHtml(mem.subtitle)} Target phrase: <strong>D4 → F#4 → A4 → D5</strong></p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
              <button type="button" class="nom-btn secondary" id="ge-listen">🔊 Listen to Emiliano’s Phrase</button>
              <button type="button" class="nom-chip-btn" id="ge-clear">Reset Notes</button>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">
              ${names
                .map(
                  (n, idx) =>
                    `<button type="button" class="nom-btn" data-ge-note="${idx}" style="min-width:92px">${n}</button>`
                )
                .join('')}
            </div>
            <div id="ge-progress" style="font-size:13px;color:#fde68a">Played sequence: (none yet)</div>
          </div>
        `;
        modalBackdropEl.querySelector('#ge-listen')?.addEventListener('click', () => {
          freqs.forEach((hz, i) => {
            setTimeout(() => synth.playGuitarPluck(hz, state.settings.sfxVolume * 0.85, 0.5), i * 380);
          });
        });
        modalBackdropEl.querySelector('#ge-clear')?.addEventListener('click', () => {
          played.length = 0;
          (modalBackdropEl.querySelector('#ge-progress') as HTMLElement).textContent = 'Played sequence: (cleared)';
        });
        modalBackdropEl.querySelectorAll('[data-ge-note]').forEach(btn => {
          btn.addEventListener('click', () => {
            const idx = Number((btn as HTMLElement).dataset.geNote);
            synth.playGuitarPluck(freqs[idx], state.settings.sfxVolume * 0.85, 0.5);
            played.push(idx);
            (modalBackdropEl.querySelector('#ge-progress') as HTMLElement).textContent =
              `Played sequence: ${played.map(i => names[i]).join(' → ')}`;
            if (played.length === 4) {
              if (played[0] === 0 && played[1] === 1 && played[2] === 2 && played[3] === 3) {
                setTimeout(renderVignetteSuccess, 320);
              } else {
                played.length = 0;
                showToast('Almost! Listen again and pluck D4 → F#4 → A4 → D5 in ascending order.');
              }
            }
          });
        });
      } else {
        // Mirador Resonance
        const picked: string[] = [];
        const target = mem.resonanceOrder!;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(mem.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🌟 ${escapeHtml(mem.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p>${escapeHtml(mem.subtitle)} Touch the three golden lantern pillars in order: <strong>Gratitude → Kindness → Remembrance</strong>.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0">
              ${['Kindness', 'Remembrance', 'Gratitude']
                .map(word => `<button type="button" class="nom-btn" data-mr-word="${word}">✨ ${word}</button>`)
                .join('')}
            </div>
            <div id="mr-status" style="font-size:13px;color:#fde68a">Awakened pillars: 0/3</div>
          </div>
        `;
        modalBackdropEl.querySelectorAll('[data-mr-word]').forEach(btn => {
          btn.addEventListener('click', () => {
            const word = (btn as HTMLElement).dataset.mrWord!;
            picked.push(word);
            synth.playGuitarPluck(440 + picked.length * 75, state.settings.sfxVolume * 0.8, 0.45);
            if (picked[picked.length - 1] !== target[picked.length - 1]) {
              picked.length = 0;
              (modalBackdropEl.querySelector('#mr-status') as HTMLElement).textContent =
                'Start with Gratitude, then Kindness, then Remembrance!';
            } else {
              (modalBackdropEl.querySelector('#mr-status') as HTMLElement).textContent =
                `Awakened: ${picked.join(' → ')} (${picked.length}/3)`;
              if (picked.length === 3) setTimeout(renderVignetteSuccess, 260);
            }
          });
        });
      }
    }

    // 6. Chapter 9: Rhythm of the Dead Stage Performance Overlay
    else if (activeModal === 'rhythm') {
      let chosenInstrument: 'guitar' | 'percussion' = (state.rhythmStats.instrument as any) || 'guitar';
      let chosenDiff = state.rhythmStats.difficulty || 'standard';
      let isPractice = false;
      let lastJudgementText = 'Ready on Stage!';

      const renderRhythmSetupOrStage = () => {
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Rhythm of the Dead Performance">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">♪ Rhythm of the Dead · Teatro de los Recuerdos</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Exit Stage</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;font-size:12px">
              <label>Instrument:
                <select id="rh-inst" class="nom-studio-select">
                  <option value="guitar" ${chosenInstrument === 'guitar' ? 'selected' : ''}>Acoustic Guitar</option>
                  <option value="percussion" ${chosenInstrument === 'percussion' ? 'selected' : ''}>Festival Percussion</option>
                </select>
              </label>
              <label>Difficulty:
                <select id="rh-diff" class="nom-studio-select">
                  <option value="relaxed" ${chosenDiff === 'relaxed' ? 'selected' : ''}>Relaxed</option>
                  <option value="standard" ${chosenDiff === 'standard' ? 'selected' : ''}>Standard</option>
                  <option value="virtuoso" ${chosenDiff === 'virtuoso' ? 'selected' : ''}>Virtuoso</option>
                </select>
              </label>
              <label><input type="checkbox" id="rh-practice" ${isPractice ? 'checked' : ''}> Practice</label>
              <label><input type="checkbox" id="rh-assist" ${state.settings.rhythmAssist ? 'checked' : ''}> Auto-Beat / 1-Key Assist</label>
              <label>Offset: <input type="number" id="rh-cal" value="${state.settings.calibrationMs}" min="-100" max="100" step="10" class="nom-input" style="width:62px">ms</label>
              <button type="button" class="nom-btn" id="rh-start">▶ Start Song</button>
              <button type="button" class="nom-chip-btn" id="rh-pause">Pause</button>
            </div>

            <div class="nom-meter-row" style="font-size:13px;margin-bottom:6px">
              <span id="rh-score-readout">Score: <strong>0</strong> · Combo: <strong>0x</strong> · Accuracy: <strong>100%</strong></span>
              <strong id="rh-judge-readout" style="color:#fde047">${escapeHtml(lastJudgementText)}</strong>
            </div>

            <canvas id="rh-highway" width="680" height="196" style="width:100%;background:rgba(13,11,33,0.52);border:1.5px solid rgba(251,191,36,0.55);border-radius:12px;display:block"></canvas>

            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px">
              ${RHYTHM_CHARTS.lanes
                .map(
                  lane => `
                <button type="button" class="nom-btn secondary" data-rh-lane="${lane.index}" style="border-color:${lane.color};padding:8px 6px">
                  <strong>[${lane.label}]</strong><br/><span style="font-size:11px">${escapeHtml(lane.name)}</span>
                </button>`
                )
                .join('')}
            </div>
            <div id="rh-finish-banner" hidden style="margin-top:10px" class="nom-card done"></div>
          </div>
        `;

        const cv = modalBackdropEl.querySelector('#rh-highway') as HTMLCanvasElement;
        const c = cv.getContext('2d')!;
        const scoreEl = modalBackdropEl.querySelector('#rh-score-readout') as HTMLElement;
        const judgeEl = modalBackdropEl.querySelector('#rh-judge-readout') as HTMLElement;
        const finishEl = modalBackdropEl.querySelector('#rh-finish-banner') as HTMLElement;
        const hitBursts: { lane: number; color: string; age: number; kind: string }[] = [];

        const launchSong = () => {
          stopRhythmLoop();
          chosenInstrument = (modalBackdropEl.querySelector('#rh-inst') as HTMLSelectElement).value as any;
          chosenDiff = (modalBackdropEl.querySelector('#rh-diff') as HTMLSelectElement).value;
          isPractice = (modalBackdropEl.querySelector('#rh-practice') as HTMLInputElement).checked;
          const assist = (modalBackdropEl.querySelector('#rh-assist') as HTMLInputElement).checked;
          const calMs = Number((modalBackdropEl.querySelector('#rh-cal') as HTMLInputElement).value) || 0;
          store.mutate(s => {
            s.settings.rhythmAssist = assist;
            s.settings.calibrationMs = calMs;
          });
          finishEl.hidden = true;
          world3d.setForceCelebrate(true);

          rhythmSession = createRhythmSession({
            instrument: chosenInstrument,
            difficulty: chosenDiff,
            practice: isPractice,
            assist,
            calibrationMs: calMs,
            musicVolume: store.getState().settings.musicVolume,
            sfxVolume: store.getState().settings.sfxVolume,
            synth,
            onEvent(ev: any) {
              if (ev.type === 'judgement') {
                lastJudgementText = `${ev.kind.toUpperCase()}! (${ev.combo} combo)`;
                judgeEl.textContent = lastJudgementText;
                world3d.setRhythmStageEnergy(Math.min(1, 0.3 + ev.combo * 0.08));
                if (ev.kind !== 'miss') {
                  const lIdx = Math.max(0, Math.min(3, ev.lane ?? 0));
                  hitBursts.push({ lane: lIdx, color: RHYTHM_CHARTS.lanes[lIdx].color, age: 0, kind: ev.kind });
                }
              } else if (ev.type === 'finish') {
                const sum = ev.summary;
                synth.playSuccessArpeggio(store.getState().settings.sfxVolume * 0.85);
                store.recordRhythmPerformance(sum);
                world3d.syncFromState(store.getState());
                finishEl.hidden = false;
                finishEl.innerHTML = `
                  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
                    <div>
                      <strong>🎉 Standing Ovation! Rank: ${escapeHtml(sum.rank)}</strong><br/>
                      <span style="font-size:12.5px">Score: ${sum.score} · Accuracy: ${sum.accuracy}% · Max Combo: ${sum.maxCombo} (Perfect ${sum.counts.perfect} / Good ${sum.counts.good} / Miss ${sum.counts.miss})</span>
                    </div>
                    <div style="display:flex;gap:8px">
                      <button type="button" class="nom-btn secondary" id="rh-retry-btn">Encore / Retry</button>
                      ${
                        !sum.practice
                          ? `<button type="button" class="nom-btn" id="rh-finale-btn">Return to Courtyard Finale (Ch 10) →</button>`
                          : ''
                      }
                    </div>
                  </div>
                `;
                finishEl.querySelector('#rh-retry-btn')?.addEventListener('click', launchSong);
                finishEl.querySelector('#rh-finale-btn')?.addEventListener('click', () => {
                  closeModal();
                  triggerReturnToLivingWorld();
                });
              }
            },
          });

          rhythmSession.start();

          const drawFrame = () => {
            if (!rhythmSession || activeModal !== 'rhythm') return;
            const snap = rhythmSession.update();
            scoreEl.innerHTML = `Score: <strong>${snap.score}</strong> · Combo: <strong>${snap.combo}x</strong> · Accuracy: <strong>${snap.accuracy}%</strong> · Time: ${snap.songTime.toFixed(1)}s / ${snap.durationSec}s`;

            // Translucent stage highway so Grand Opera stage performers shine behind!
            c.clearRect(0, 0, 680, 196);
            c.fillStyle = 'rgba(13, 11, 33, 0.56)';
            c.fillRect(0, 0, 680, 196);
            const hitY = 164;
            const lookAhead = 2.2;

            for (let l = 0; l < 4; l++) {
              const lx = 85 + l * 155;
              c.strokeStyle = 'rgba(255,255,255,0.16)';
              c.lineWidth = 2;
              c.beginPath();
              c.moveTo(lx, 0);
              c.lineTo(lx, 196);
              c.stroke();

              c.strokeStyle = RHYTHM_CHARTS.lanes[l].color;
              c.lineWidth = 3;
              c.beginPath();
              c.arc(lx, hitY, 17, 0, Math.PI * 2);
              c.stroke();
            }

            // Golden Hit Line
            c.strokeStyle = 'rgba(250, 204, 21, 0.65)';
            c.beginPath();
            c.moveTo(20, hitY);
            c.lineTo(660, hitY);
            c.stroke();

            // Glowing Hit Bursts
            for (let i = hitBursts.length - 1; i >= 0; i--) {
              const b = hitBursts[i];
              b.age += 0.06;
              if (b.age >= 1) {
                hitBursts.splice(i, 1);
                continue;
              }
              const lx = 85 + b.lane * 155;
              c.save();
              c.globalAlpha = 1 - b.age;
              c.strokeStyle = b.color;
              c.lineWidth = 3.5;
              c.beginPath();
              c.arc(lx, hitY, 18 + b.age * 26, 0, Math.PI * 2);
              c.stroke();
              c.restore();
            }

            for (const note of snap.notes) {
              if (note.judged) continue;
              const dtNote = note.time - snap.songTime;
              if (dtNote < -0.25 || dtNote > lookAhead) continue;
              const y = hitY - (dtNote / lookAhead) * (hitY - 20);
              const lx = 85 + note.lane * 155;
              c.fillStyle = RHYTHM_CHARTS.lanes[note.lane].color;
              c.beginPath();
              c.arc(lx, y, 14, 0, Math.PI * 2);
              c.fill();
              c.fillStyle = '#fff';
              c.beginPath();
              c.arc(lx, y, 4.5, 0, Math.PI * 2);
              c.fill();
            }

            if (snap.status !== 'finished') {
              rhythmRaf = requestAnimationFrame(drawFrame);
            }
          };
          rhythmRaf = requestAnimationFrame(drawFrame);
        };

        modalBackdropEl.querySelector('#rh-start')?.addEventListener('click', launchSong);
        modalBackdropEl.querySelector('#rh-pause')?.addEventListener('click', e => {
          if (!rhythmSession) return;
          const snap = rhythmSession.getSnapshot();
          if (snap.status === 'playing') {
            rhythmSession.pause();
            (e.target as HTMLElement).textContent = 'Resume';
          } else if (snap.status === 'paused') {
            rhythmSession.resume();
            (e.target as HTMLElement).textContent = 'Pause';
          }
        });
        modalBackdropEl.querySelectorAll('[data-rh-lane]').forEach(btn => {
          btn.addEventListener('pointerdown', e => {
            e.preventDefault();
            const lane = Number((btn as HTMLElement).dataset.rhLane);
            if (!rhythmSession) launchSong();
            rhythmSession?.hitLane(lane);
          });
        });

        wireCloseModalButtons();
      };
      renderRhythmSetupOrStage();
      return;
    }

    // 7. Academic Mini-Labs (ELA, Biology/Chemistry, French/German)
    else if (activeModal.startsWith('academic:')) {
      const sub = activeModal.split(':')[1];
      if (sub === 'ela') {
        const ela = ACADEMIC_LAB_DATA.ela;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(ela.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🖋️ ${escapeHtml(ela.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p style="margin-top:0;font-size:13.5px">${escapeHtml(ela.intro)}</p>
            <div style="display:grid;gap:10px">
              ${ela.slots
                .map(
                  slot => `
                <div class="nom-card">
                  <strong>${escapeHtml(slot.technique)}</strong>
                  <div style="font-size:11.5px;color:#94a3b8;margin-bottom:6px">${escapeHtml(slot.why)}</div>
                  <select class="nom-studio-select" data-ela-slot="${slot.id}" style="width:100%">
                    ${slot.choices.map(c => `<option value="${c.id}">${escapeHtml(c.text)}</option>`).join('')}
                  </select>
                </div>`
                )
                .join('')}
            </div>
            <div id="ela-feedback" style="font-size:12.5px;color:#fde68a;margin-top:10px"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
              <button type="button" class="nom-btn" id="ela-publish">Publish Town Festival Invitation</button>
            </div>
          </div>
        `;
        modalBackdropEl.querySelector('#ela-publish')?.addEventListener('click', () => {
          let allCorrect = true;
          for (const slot of ela.slots) {
            const sel = (modalBackdropEl.querySelector(`[data-ela-slot="${slot.id}"]`) as HTMLSelectElement).value;
            const chosen = slot.choices.find(c => c.id === sel);
            if (!chosen?.correct) {
              allCorrect = false;
              (modalBackdropEl.querySelector('#ela-feedback') as HTMLElement).textContent =
                `${slot.technique}: ${chosen?.feedback}`;
              break;
            }
          }
          if (allCorrect) {
            store.mutate(s => {
              s.academicCompleted.ela = true;
            });
            synth.playGuitarPluck(587.33, state.settings.sfxVolume * 0.8, 0.5);
            closeModal();
            showToast('ELA Persuasive Invitation Published! Mateo hung it beside the Plaza bulletin.');
          }
        });
      } else if (sub === 'science') {
        const sci = ACADEMIC_LAB_DATA.science;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(sci.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🦴 ${escapeHtml(sci.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <p style="margin-top:0;font-size:13px">${escapeHtml(sci.skeletonSummary)}</p>
            <div class="nom-grid-2" style="margin-bottom:12px">
              ${sci.regions
                .map(
                  r => `
                <div class="nom-card">
                  <strong style="color:#fde047">${escapeHtml(r.name)}</strong>
                  <p style="font-size:12px;margin:4px 0"><strong>Anatomy:</strong> ${escapeHtml(r.bones)}</p>
                  <p style="font-size:12px;margin:4px 0"><strong>Joints:</strong> ${escapeHtml(r.joint)}</p>
                  <p style="font-size:12px;margin:4px 0;color:#cbd5e1">${escapeHtml(r.role)}</p>
                </div>`
                )
                .join('')}
            </div>
            <div class="nom-grid-2" style="margin-bottom:12px">
              ${sci.chemistryCards
                .map(
                  c => `
                <div class="nom-card">
                  <strong style="color:#2dd4bf">${escapeHtml(c.title)}</strong>
                  <div style="font-size:12px;color:#fcd34d;margin:3px 0"><code>${escapeHtml(c.formula)}</code></div>
                  <p style="font-size:11.5px;margin:0;color:#e2e8f0">${escapeHtml(c.detail)}</p>
                </div>`
                )
                .join('')}
            </div>
            <div class="nom-card">
              <strong>Quick Lab Check:</strong> ${escapeHtml(sci.quizQuestion.prompt)}
              <div style="display:grid;gap:6px;margin-top:8px">
                ${sci.quizQuestion.options
                  .map(
                    opt =>
                      `<button type="button" class="nom-btn secondary" data-sci-opt="${opt.id}" style="text-align:left">${escapeHtml(opt.label)}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;
        modalBackdropEl.querySelectorAll('[data-sci-opt]').forEach(btn => {
          btn.addEventListener('click', () => {
            const oid = (btn as HTMLElement).dataset.sciOpt;
            const picked = sci.quizQuestion.options.find(o => o.id === oid);
            if (picked?.correct) {
              store.mutate(s => {
                s.academicCompleted.science = true;
              });
              synth.playGuitarPluck(659.25, state.settings.sfxVolume * 0.8, 0.5);
              closeModal();
              showToast('Biology & Chemistry Exhibit Completed with Dr. Luna!');
            } else {
              showToast('Think composite materials: mineral crystals + flexible collagen protein fibers!');
            }
          });
        });
      } else {
        const lang = ACADEMIC_LAB_DATA.languages;
        modalBackdropEl.innerHTML = `
          <div class="nom-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(lang.title)}">
            <div class="nom-modal-head">
              <h2 class="nom-modal-title">🌍 ${escapeHtml(lang.title)}</h2>
              <button type="button" class="nom-chip-btn" data-close-modal>Close</button>
            </div>
            <div class="nom-card" style="margin-bottom:10px">
              <strong style="color:#38bdf8">${escapeHtml(lang.french.heading)}</strong>
              ${lang.french.lines
                .map(
                  l => `
                <p style="font-size:12.5px;margin:6px 0">
                  <strong>${escapeHtml(l.speaker)}:</strong> ${escapeHtml(l.fr)}<br/>
                  <span style="color:#94a3b8;font-size:11.5px"><em>EN:</em> ${escapeHtml(l.en)}</span>
                </p>`
                )
                .join('')}
            </div>
            <div class="nom-card" style="margin-bottom:10px">
              <strong style="color:#fbbf24">${escapeHtml(lang.german.heading)}</strong>
              ${lang.german.lines
                .map(
                  l => `
                <p style="font-size:12.5px;margin:6px 0">
                  <strong>${escapeHtml(l.speaker)}:</strong> ${escapeHtml(l.de)}<br/>
                  <span style="color:#94a3b8;font-size:11.5px"><em>EN:</em> ${escapeHtml(l.en)}</span>
                </p>`
                )
                .join('')}
            </div>
            <div class="nom-card">
              <strong>Register Check:</strong> ${escapeHtml(lang.checkQuestion.prompt)}
              <div style="display:grid;gap:6px;margin-top:8px">
                ${lang.checkQuestion.options
                  .map(
                    opt =>
                      `<button type="button" class="nom-btn secondary" data-lang-opt="${opt.id}" style="text-align:left">${escapeHtml(opt.label)}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;
        modalBackdropEl.querySelectorAll('[data-lang-opt]').forEach(btn => {
          btn.addEventListener('click', () => {
            const oid = (btn as HTMLElement).dataset.langOpt;
            const picked = lang.checkQuestion.options.find(o => o.id === oid);
            if (picked?.correct) {
              store.mutate(s => {
                s.academicCompleted.languages = true;
              });
              synth.playGuitarPluck(587.33, state.settings.sfxVolume * 0.8, 0.5);
              closeModal();
              showToast('French & German Cultural Exchange Completed!');
            } else {
              showToast('Choose the courteous "vous" register!');
            }
          });
        });
      }
    }

    // 8. Quest Journal ([J])
    else if (activeModal === 'journal') {
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Quest Journal">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">📖 Quest Journal · Night of Memories</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
          </div>
          <div style="display:grid;gap:9px">
            ${ADVENTURE_QUESTS.map(q => {
              const done = state.completedQuests.includes(q.id);
              const active = state.activeQuestId === q.id;
              return `
                <div class="nom-card ${done ? 'done' : ''}" style="${active ? 'border-color:#fbbf24' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <strong>${escapeHtml(q.title)} <span style="font-size:11px;color:#94a3b8">(${escapeHtml(q.type.toUpperCase())})</span></strong>
                    <div>
                      ${
                        done
                          ? '<span style="color:#4ade80;font-size:12px;font-weight:700">Completed ✓</span>'
                          : `<button type="button" class="nom-chip-btn" data-track-quest="${q.id}">${active ? 'Tracking ★' : 'Track'}</button>`
                      }
                    </div>
                  </div>
                  <p style="font-size:12.5px;color:#cbd5e1;margin:5px 0 0">${escapeHtml(q.summary)}</p>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
      modalBackdropEl.querySelectorAll('[data-track-quest]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qid = (btn as HTMLElement).dataset.trackQuest!;
          store.mutate(s => {
            if (!s.acceptedQuests.includes(qid)) s.acceptedQuests.push(qid);
            s.activeQuestId = qid;
          });
          renderActiveModal();
          renderHudAndTutorial();
        });
      });
    }

    // 9. Non-Discardable Inventory & Collectibles ([I])
    else if (activeModal === 'inventory') {
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Satchel & Collectibles">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">🎒 Satchel &amp; Keepsakes (${state.inventory.length} Items)</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
          </div>
          <p style="margin-top:0;font-size:12.5px;color:#cbd5e1">Quest and family memorial offerings are protected so progression can never be lost.</p>
          <div class="nom-grid-2">
            ${state.inventory
              .map(
                (item: any) => `
              <div class="nom-card">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>${escapeHtml(item.icon || '🏵️')} ${escapeHtml(item.name)}</strong>
                  <span style="font-size:10.5px;color:#fcd34d">${escapeHtml(item.category)}</span>
                </div>
                <p style="font-size:12px;color:#cbd5e1;margin:6px 0 0">${escapeHtml(item.description)}</p>
              </div>`
              )
              .join('')}
          </div>
        </div>
      `;
    }

    // 10. Interactive World Map, Fast Travel & Chapter Selector ([M])
    else if (activeModal === 'map') {
      const pose = world3d.getPlayerPose();
      const fastLandmarks: { label: string; world: 'living' | 'afterlife'; pos: [number, number, number]; yaw: number }[] = [
        { label: '📜 00:22 Mokhles & Poster Arch', world: 'living', pos: [1.35, 0.0, -11.05], yaw: -0.65 },
        { label: '🏠 01:23 Maya & Courtyard Ofrenda', world: 'living', pos: [-10.6, 0.0, -28.0], yaw: 0.75 },
        { label: '🔬 02:19 Omar’s Science Station', world: 'living', pos: [37.6, 0.0, -40.8], yaw: -0.45 },
        { label: '🏎️ 03:04 Hazem’s Car Bridge Math', world: 'living', pos: [54.2, 0.0, -6.9], yaw: 0.15 },
        { label: '🇫🇷 04:34 Sara’s French Pavilion', world: 'living', pos: [-19.6, 0.0, -29.0], yaw: 0.45 },
        { label: '🌌 Malek’s Sky Portal Threshold', world: 'living', pos: [58.0, 0.0, -10.2], yaw: -0.65 },
        { label: '🏮 Main Plaza (Mateo)', world: 'living', pos: [0.5, 0.0, -36.2], yaw: -0.18 },
        { label: '🌼 Rosa’s Flower Shop', world: 'living', pos: [-24.5, 0.0, -27.5], yaw: 1.57 },
        { label: '🍞 Diego’s Panadería', world: 'living', pos: [25.2, 0.0, -21.4], yaw: -1.57 },
        { label: '✂️ Sofia’s Papel Workshop', world: 'living', pos: [49.5, 0.0, -44.2], yaw: -1.57 },
        { label: '🌉 Arrival Terrace (Camila)', world: 'afterlife', pos: [58.0, 82.0, -101.2], yaw: 0 },
        { label: '🏺 Panadería Spirit Shrine', world: 'afterlife', pos: [92.5, 82.055, -115.6], yaw: -1.57 },
        { label: '🎨 Galería de Alebrijes', world: 'afterlife', pos: [92.5, 82.055, -143.2], yaw: -1.57 },
        { label: '🎸 Café del Reencuentro', world: 'afterlife', pos: [79.5, 82.055, -151.0], yaw: 0 },
        { label: '🌟 El Mirador Overlook', world: 'afterlife', pos: [41.5, 82.055, -98.8], yaw: 1.57 },
        { label: '🎶 Grand Opera Concert Stage', world: 'afterlife', pos: [58.0, 82.81, -192.0], yaw: 0 },
      ];
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Festival Map & Chapter Replay">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">🗺️ Town &amp; City of Memories Map · Film Continuity &amp; Fast Travel</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
          </div>
          <p style="margin-top:0;font-size:12.5px;color:#cbd5e1">
            Protagonist: <strong>${escapeHtml(PROTAGONIST_PROFILE.fullName)}</strong> ·
            Realm: <strong>${pose.world === 'afterlife' ? 'City of Memories (Afterlife)' : 'Living World Town'}</strong> ·
            Coords: <code>(${pose.position[0].toFixed(1)}, ${pose.position[2].toFixed(1)})</code>
          </p>
          <h3 style="font-size:13.5px;color:#2dd4bf;margin:8px 0 6px">🧭 1-Click Film Station &amp; Landmark Fast Travel</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
            ${fastLandmarks
              .map(
                (lm, idx) =>
                  `<button type="button" class="nom-chip-btn" data-fast-lm="${idx}">${escapeHtml(lm.label)}</button>`
              )
              .join('')}
          </div>
          <h3 style="font-size:13.5px;color:#38bdf8;margin:8px 0 6px">🎬 4:49 Film-to-Game Continuity Sequence (${FILM_GAME_CONTINUITY_SCENES.length} Scenes)</h3>
          <div class="nom-grid-2" style="margin-bottom:12px;max-height:175px;overflow:auto">
            ${FILM_GAME_CONTINUITY_SCENES.map(
              sc => `
              <div class="nom-card" style="padding:8px 10px">
                <div style="display:flex;justify-content:space-between;font-size:11px;color:#fcd34d">
                  <strong>⏱ ${escapeHtml(sc.timestamp)}</strong>
                  <span>${escapeHtml(sc.host)}</span>
                </div>
                <div style="font-size:12px;font-weight:700;color:#f8fafc;margin-top:2px">${escapeHtml(sc.title)}</div>
                <div style="font-size:11px;color:#cbd5e1;margin-top:2px">${escapeHtml(sc.gameplay)}</div>
              </div>`
            ).join('')}
          </div>
          <h3 style="font-size:13.5px;color:#fde047;margin:8px 0 6px">📖 10 Story Chapters (Direct Access &amp; Replay)</h3>
          <div class="nom-grid-2">
            ${ADVENTURE_CHAPTERS.map(
              ch => `
              <div class="nom-card ${state.chapter === ch.id ? 'done' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>Ch ${ch.number} · ${escapeHtml(ch.title)}</strong>
                  <button type="button" class="nom-chip-btn" data-jump-chapter="${ch.id}">Jump</button>
                </div>
                <div style="font-size:11.5px;color:#cbd5e1;margin-top:4px">${escapeHtml(ch.subtitle)}</div>
              </div>`
            ).join('')}
          </div>
        </div>
      `;
      modalBackdropEl.querySelectorAll('[data-fast-lm]').forEach(btn => {
        btn.addEventListener('click', () => {
          const lm = fastLandmarks[Number((btn as HTMLElement).dataset.fastLm)];
          if (!lm) return;
          store.mutate(s => {
            s.currentWorld = lm.world;
            if (lm.world === 'afterlife') s.flags.crossedBridge = true;
            s.checkpoint = { world: lm.world, position: [...lm.pos], yaw: lm.yaw };
          });
          world3d.teleportPlayer(lm.world, lm.pos, lm.yaw);
          world3d.syncFromState(store.getState());
          closeModal();
          showToast(`Fast-traveled to ${lm.label}`);
        });
      });
      modalBackdropEl.querySelectorAll('[data-jump-chapter]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = (btn as HTMLElement).dataset.jumpChapter!;
          const target = store.jumpToChapter(cid);
          if (target) {
            world3d.teleportPlayer(target.world as any, target.spawn as any, target.yaw);
            world3d.syncFromState(store.getState());
            closeModal();
            showToast(`Jumped to Chapter ${target.number}: ${target.title}`);
          }
        });
      });
    }

    // 11. Pause, Settings, Save & Unstuck Menu ([Esc])
    else if (activeModal === 'pause') {
      const s = state.settings;
      const warn = store.getStorageWarning();
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Adventure Menu & Settings">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">⚙️ Night of Memories · Pause &amp; Settings</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Resume [Esc]</button>
          </div>
          ${warn ? `<div class="nom-dlg-note" style="border-color:#f97316">${escapeHtml(warn)}</div>` : ''}
          <div class="nom-grid-2">
            <div class="nom-card" style="display:grid;gap:8px;font-size:12.5px">
              <strong>Graphics, Camera &amp; Accessibility</strong>
              <label>Graphics Preset:
                <select id="st-gfx" class="nom-studio-select">
                  ${['auto', 'low', 'medium', 'high', 'cinematic']
                    .map(g => `<option value="${g}" ${s.graphicsPreset === g ? 'selected' : ''}>${g.toUpperCase()}</option>`)
                    .join('')}
                </select>
              </label>
              <label>Camera View:
                <select id="st-view" class="nom-studio-select">
                  <option value="third" ${s.thirdPerson ? 'selected' : ''}>Third-Person Avatar</option>
                  <option value="first" ${!s.thirdPerson ? 'selected' : ''}>First-Person Close View</option>
                </select>
              </label>
              <label>Camera Sensitivity (${s.cameraSensitivity.toFixed(1)}):
                <input type="range" id="st-sens" min="0.4" max="2.0" step="0.1" value="${s.cameraSensitivity}">
              </label>
              <label><input type="checkbox" id="st-motion" ${s.reducedMotion ? 'checked' : ''}> Reduced Motion</label>
              <label><input type="checkbox" id="st-plat" ${s.platformAssist ? 'checked' : ''}> Steady Bridge Platform Assist</label>
              <label><input type="checkbox" id="st-rhythm" ${s.rhythmAssist ? 'checked' : ''}> Rhythm One-Button / Auto-Beat Assist</label>
              <label>On-Screen Touch Controls:
                <select id="st-touch" class="nom-studio-select">
                  <option value="auto" ${s.touchControls === 'auto' ? 'selected' : ''}>Auto (Touch Devices)</option>
                  <option value="on" ${s.touchControls === 'on' ? 'selected' : ''}>Always Show</option>
                  <option value="off" ${s.touchControls === 'off' ? 'selected' : ''}>Hide</option>
                </select>
              </label>
            </div>
            <div class="nom-card" style="display:grid;gap:8px;font-size:12.5px">
              <strong>Audio, Checkpoints &amp; Save Management</strong>
              <label>Music Volume (${Math.round(s.musicVolume * 100)}%):
                <input type="range" id="st-mus" min="0" max="1" step="0.05" value="${s.musicVolume}">
              </label>
              <label>Effects Volume (${Math.round(s.sfxVolume * 100)}%):
                <input type="range" id="st-sfx" min="0" max="1" step="0.05" value="${s.sfxVolume}">
              </label>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
                <button type="button" class="nom-btn secondary" id="st-save-now">💾 Save Checkpoint</button>
                <button type="button" class="nom-btn secondary" id="st-unstuck">🧭 Unstuck (Safe Respawn)</button>
                <button type="button" class="nom-btn secondary" id="st-finale-preview">🏆 Completion Summary</button>
              </div>
              <hr style="border-color:rgba(255,255,255,0.12);width:100%"/>
              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between">
                <button type="button" class="nom-btn danger" id="st-delete-save">Reset Saved Progress</button>
                <button type="button" class="nom-btn secondary" id="st-exit-website">Return to Website Modes</button>
              </div>
              <div id="st-delete-confirm" hidden style="margin-top:6px;padding:8px;background:rgba(220,38,38,0.2);border-radius:8px">
                <div style="margin-bottom:6px">Are you sure you want to erase your Night of Memories save?</div>
                <button type="button" class="nom-btn danger" id="st-delete-yes">Yes, Erase &amp; Restart</button>
              </div>
            </div>
          </div>
        </div>
      `;

      const syncSettings = () => {
        const gfx = (modalBackdropEl.querySelector('#st-gfx') as HTMLSelectElement).value;
        const third = (modalBackdropEl.querySelector('#st-view') as HTMLSelectElement).value === 'third';
        const sens = Number((modalBackdropEl.querySelector('#st-sens') as HTMLInputElement).value);
        const red = (modalBackdropEl.querySelector('#st-motion') as HTMLInputElement).checked;
        const plat = (modalBackdropEl.querySelector('#st-plat') as HTMLInputElement).checked;
        const rhy = (modalBackdropEl.querySelector('#st-rhythm') as HTMLInputElement).checked;
        const tch = (modalBackdropEl.querySelector('#st-touch') as HTMLSelectElement).value;
        const mus = Number((modalBackdropEl.querySelector('#st-mus') as HTMLInputElement).value);
        const sfx = Number((modalBackdropEl.querySelector('#st-sfx') as HTMLInputElement).value);

        store.mutate(st => {
          st.settings = {
            ...st.settings,
            graphicsPreset: gfx,
            thirdPerson: third,
            cameraSensitivity: sens,
            reducedMotion: red,
            platformAssist: plat,
            rhythmAssist: rhy,
            touchControls: tch,
            musicVolume: mus,
            sfxVolume: sfx,
          };
        });

        const mappedQuality = gfx === 'medium' ? 'balanced' : gfx === 'cinematic' ? 'high' : gfx;
        hooks.setGraphicsQuality(mappedQuality);
        hooks.setMotionEnabled(!red);
        world3d.syncFromState(store.getState());
      };

      modalBackdropEl.querySelectorAll('select, input').forEach(el => el.addEventListener('change', syncSettings));
      modalBackdropEl.querySelector('#st-save-now')?.addEventListener('click', () => {
        const pose = world3d.getPlayerPose();
        store.mutate(st => {
          st.checkpoint = pose;
        });
        showToast('Checkpoint Saved!');
      });
      modalBackdropEl.querySelector('#st-unstuck')?.addEventListener('click', () => {
        const ch = ADVENTURE_CHAPTERS.find(c => c.id === state.chapter) ?? ADVENTURE_CHAPTERS[0];
        world3d.teleportPlayer(ch.world as any, ch.spawn as any, ch.yaw);
        closeModal();
        showToast(`Respawned safely at ${ch.title} checkpoint.`);
      });
      modalBackdropEl.querySelector('#st-finale-preview')?.addEventListener('click', () => openModal('finale'));
      modalBackdropEl.querySelector('#st-delete-save')?.addEventListener('click', () => {
        (modalBackdropEl.querySelector('#st-delete-confirm') as HTMLElement).hidden = false;
      });
      modalBackdropEl.querySelector('#st-delete-yes')?.addEventListener('click', () => {
        store.deleteSave({ confirmed: true });
        const fresh = store.getState();
        world3d.teleportPlayer('living', fresh.checkpoint.position as any, fresh.checkpoint.yaw);
        world3d.syncFromState(fresh);
        closeModal();
        showToast('Adventure progress reset to Chapter 1.');
      });
      modalBackdropEl.querySelector('#st-exit-website')?.addEventListener('click', () => {
        exitToWebsite();
      });
    }

    // 12. Chapter 10 Completion Summary Screen
    else if (activeModal === 'finale') {
      const sum = store.getCompletionSummary();
      modalBackdropEl.innerHTML = `
        <div class="nom-modal" role="dialog" aria-modal="true" aria-label="Night of Memories Completion Summary">
          <div class="nom-modal-head">
            <h2 class="nom-modal-title">🌼 ${escapeHtml(ADVENTURE_TITLE)} · Finale</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Continue Exploring</button>
          </div>
          <div class="nom-card done" style="text-align:center;padding:18px;margin-bottom:14px">
            <p style="font-size:20px;font-weight:800;color:#fef08a;margin:0 0 6px">“${escapeHtml(ADVENTURE_CLOSING_MESSAGE)}”</p>
            <p style="font-size:13px;color:#e2e8f0;margin:0">${escapeHtml(CULTURAL_NOTE)}</p>
          </div>
          <div class="nom-grid-2" style="margin-bottom:14px">
            <div class="nom-card">
              <strong>Journey Statistics</strong>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6">
                <li>Playtime: <strong>${formatDuration(sum.playtimeSec)}</strong></li>
                <li>Festival Readiness: <strong>${sum.festivalReadiness}%</strong></li>
                <li>Ofrenda Offerings Placed: <strong>${sum.ofrendaPlaced}/6</strong></li>
                <li>Forgotten Memories Restored: <strong>${sum.memoriesRestored}/4</strong></li>
                <li>Quests Completed: <strong>${sum.completedQuestsCount}/${sum.totalQuestsCount}</strong></li>
              </ul>
            </div>
            <div class="nom-card">
              <strong>Music, Academics &amp; Discoveries</strong>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.6">
                <li>Rhythm Best Score: <strong>${sum.rhythmStats.bestScore}</strong> (${escapeHtml(sum.rhythmStats.bestRank)})</li>
                <li>Rhythm Best Accuracy: <strong>${sum.rhythmStats.bestAccuracy}%</strong> · Max Combo: <strong>${sum.rhythmStats.maxCombo}x</strong></li>
                <li>Academic Subjects Mastered: <strong>${sum.academicCompletedCount}/${sum.academicTotal}</strong></li>
                <li>Cultural Collectibles: <strong>${sum.collectiblesCount}/${sum.collectiblesTotal}</strong></li>
                <li>Achievements Earned: <strong>${sum.achievements.length}</strong></li>
              </ul>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
            <button type="button" class="nom-btn secondary" id="fin-replay-chapters">Replay Any Chapter (1–10)</button>
            <div style="display:flex;gap:8px">
              <button type="button" class="nom-btn" data-close-modal>Continue Exploring Both Worlds</button>
              <button type="button" class="nom-btn secondary" id="fin-exit">Return to Website</button>
            </div>
          </div>
        </div>
      `;
      modalBackdropEl.querySelector('#fin-replay-chapters')?.addEventListener('click', () => openModal('map'));
      modalBackdropEl.querySelector('#fin-exit')?.addEventListener('click', exitToWebsite);
    }

    wireCloseModalButtons();
  }

  function wireCloseModalButtons() {
    modalBackdropEl.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', closeModal);
    });
  }

  // ---- Mode F: Cinematic Recording Studio Bar + Real Video & Game Audio Capture -----------
  function resolveStudioMimeType(pref: 'auto' | 'mp4' | 'webm', hasAudio: boolean): string | undefined {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
    const mp4AvcCandidates = hasAudio
      ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4;codecs=avc1,mp4a.40.2']
      : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1'];
    const webmCandidates = hasAudio
      ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']
      : ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'];
    const list =
      pref === 'mp4'
        ? [...mp4AvcCandidates, 'video/mp4', ...webmCandidates]
        : [...webmCandidates, ...mp4AvcCandidates];
    return list.find(t => MediaRecorder.isTypeSupported(t));
  }

  function startStudioAVRecording(nameBase: string) {
    if (typeof MediaRecorder === 'undefined') {
      showToast('Recording is unavailable in this browser. Use your device screen recorder.');
      return null;
    }
    let captureError = false;
    const surface = createRecordingCanvas(hooks.canvas, {
      onError: () => {
        captureError = true;
        if (recorder?.state === 'recording') recorder.stop();
      },
    });
    const captureCanvas = surface.canvas;
    // Ensure procedural festival score is warm if Studio Score is enabled so audio track carries live game music!
    if (studioAmbientAudio) {
      synth.setAmbientScore(true, Math.max(0.45, store.getState().settings.musicVolume));
    }
    let videoStream: MediaStream;
    try {
      videoStream = captureCanvas.captureStream(30);
      if (!videoStream.getVideoTracks().length) throw new Error('No video track available.');
    } catch (error) {
      surface.dispose();
      throw error;
    }
    const rawAudioStream = synth.getAudioStream();
    const clonedAudioTracks = (rawAudioStream?.getAudioTracks?.() ?? []).map((t: MediaStreamTrack) =>
      typeof t.clone === 'function' ? t.clone() : t
    );
    const hasAudio = clonedAudioTracks.length > 0;
    const combinedTracks = [...videoStream.getVideoTracks(), ...clonedAudioTracks];
    const combinedStream = new MediaStream(combinedTracks);
    const mime = resolveStudioMimeType(studioFormatPref, hasAudio);

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(combinedStream, {
        ...(mime ? { mimeType: mime } : {}),
        videoBitsPerSecond: 8_000_000,
        ...(hasAudio ? { audioBitsPerSecond: 160_000 } : {}),
      });
    } catch {
      try {
        recorder = new MediaRecorder(combinedStream, mime ? { mimeType: mime } : undefined);
      } catch (err) {
        surface.dispose();
        combinedTracks.forEach(t => t.stop());
        throw err;
      }
    }

    const chunks: BlobPart[] = [];
    const startedAt = performance.now();
    let failed = false, hiddenStopped = false;
    const stopWhenHidden = () => {
      if (document.hidden && recorder.state === 'recording') {
        hiddenStopped = true;
        recorder.stop();
      }
    };
    document.addEventListener('visibilitychange', stopWhenHidden);
    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      failed = true;
    };
    recorder.onstop = () => {
      const actualType = recorder.mimeType || mime || 'video/webm';
      const ext = actualType.includes('mp4') ? '.mp4' : '.webm';
      const capturedFrames = surface.frames;
      const elapsed = (performance.now() - startedAt) / 1000;
      let saved = !failed && !captureError && capturedFrames > 0 && chunks.length > 0;
      const slowCapture = elapsed >= 3 && capturedFrames / elapsed < 5;
      try {
        if (saved) {
          const blob = new Blob(chunks, { type: actualType });
          const fileName = `${nameBase}${ext}`;
          (globalThis as any).__nomLastStudioRecording = {
            blob,
            fileName,
            mimeType: actualType,
            hasAudioTrack: hasAudio,
            size: blob.size,
            timestamp: Date.now(),
          };
          saveRecording(blob, fileName);
        }
      } catch {
        saved = false;
      } finally {
        document.removeEventListener('visibilitychange', stopWhenHidden);
        surface.dispose();
        if (recordingSurface === surface) recordingSurface = null;
        combinedTracks.forEach(t => t.stop());
        studioRecording = null;
        if (mode === 'adventure') {
          synth.setAmbientScore(false);
        }
        showToast(saved
          ? `Downloaded ${ext.toUpperCase()}${hasAudio ? ' with an audio track' : ' (video only)'}. ${hiddenStopped ? 'Recording stopped when the tab was hidden. ' : ''}${slowCapture ? 'Low frame rate: lower quality and review the clip.' : 'Review the clip before sharing.'}`
          : 'Recording failed or contained no video frames. Keep this tab visible and try your device screen recorder.');
        renderStudioBar();
        renderHudAndTutorial();
      }
    };
    try {
      recorder.start(250);
    } catch (error) {
      document.removeEventListener('visibilitychange', stopWhenHidden);
      surface.dispose();
      combinedTracks.forEach(t => t.stop());
      throw error;
    }
    recordingSurface = surface;
    surface.startHeartbeat();
    return {
      stop() {
        if (recorder.state !== 'inactive') recorder.stop();
      },
      get active() {
        return recorder.state !== 'inactive';
      },
      get mimeType() {
        return recorder.mimeType || mime || 'video/webm';
      },
      get hasAudio() {
        return hasAudio;
      },
    };
  }

  let avStarting = false;
  async function toggleAVRecording(contextTag?: string) {
    if (avStarting) return;
    if (studioRecording) {
      if (studioRecording.active) studioRecording.stop();
      return; // Wait for the previous recorder's asynchronous stop/cleanup.
    }
    if (mode === 'inactive') return;
    const startingMode = mode;
    avStarting = true;
    try {
      await (synth as any).resumeContext?.();
      if (mode !== startingMode || document.hidden) {
        if (document.hidden && mode === startingMode) showToast('Keep this tab visible while recording.');
        return;
      }
      if (studioAmbientAudio) {
        synth.setAmbientScore(true, Math.max(0.45, store.getState().settings.musicVolume));
      }
      const tag =
        contextTag ||
        (mode === 'adventure'
          ? `gameplay-${store.getState().chapter}`
          : studioDeck === 'world'
            ? 'world-tour'
            : selectedStudioShotId || 'custom');
      studioRecording = startStudioAVRecording(`night-of-memories-${tag}-${Date.now()}`);
      if (studioRecording) {
        showToast(
          `Recording ${studioRecording.mimeType.includes('mp4') ? 'MP4' : 'WebM'} ${
            studioRecording.hasAudio ? 'with game audio' : '(video only: game audio unavailable)'
          }. Keep this tab visible; press [F8] to save.`
        );
        renderStudioBar();
        renderHudAndTutorial();
      }
    } catch {
      studioRecording = null;
      showToast('This browser could not start MediaRecorder. Use your device screen recorder instead.');
    } finally {
      avStarting = false;
    }
  }

  function stopNudge() {
    if (nudgeFrame) {
      cancelAnimationFrame(nudgeFrame);
      nudgeFrame = 0;
    }
  }

  function stopGuidedSequence(statusMsg?: string) {
    guidedSeqToken++;
    if (guidedSeqTimer) {
      clearTimeout(guidedSeqTimer);
      guidedSeqTimer = null;
    }
    if (guidedSeqRunning) {
      guidedSeqRunning = false;
      hooks.worldDirector?.pauseTour();
    }
    if (statusMsg) {
      guidedStatusText = statusMsg;
    }
  }

  async function runGuidedWorldSequence() {
    if (!hooks.worldDirector) return;
    stopGuidedSequence();
    hooks.worldDirector.dismiss();
    const token = ++guidedSeqToken;
    guidedSeqRunning = true;
    const steps: { title: string; holdMs: number; go: () => Promise<unknown> }[] = [
      { title: 'Town Threshold', holdMs: 4500, go: () => hooks.worldDirector!.visitStop('threshold', false) },
      { title: 'Street of Candles', holdMs: 5500, go: () => hooks.worldDirector!.visitStop('street', true) },
      { title: 'Family Home Ofrenda', holdMs: 6500, go: () => hooks.worldDirector!.visitStop('home', true) },
      { title: 'Plaza & Math Bridge', holdMs: 6000, go: () => hooks.worldDirector!.visitStop('plaza', true) },
      { title: 'Memorial Garden & Portal', holdMs: 6000, go: () => hooks.worldDirector!.visitStop('garden', true) },
      { title: 'Arrival Terrace · World of the Dead', holdMs: 7000, go: () => hooks.worldDirector!.visitAfterlife('terrace') },
      { title: 'Gran Teatro de los Recuerdos', holdMs: 7000, go: () => hooks.worldDirector!.visitAfterlife('concert') },
    ];
    renderStudioBar();
    for (let i = 0; i < steps.length; i++) {
      if (token !== guidedSeqToken || mode !== 'studio' || studioDeck !== 'world') return;
      const step = steps[i];
      guidedStatusText = `Guided Shot ${i + 1}/${steps.length} · ${step.title}`;
      renderStudioBar();
      await step.go();
      if (token !== guidedSeqToken || mode !== 'studio' || studioDeck !== 'world') return;
      await new Promise<void>(resolve => {
        guidedSeqTimer = setTimeout(() => {
          guidedSeqTimer = null;
          resolve();
        }, step.holdMs);
      });
    }
    if (token === guidedSeqToken) {
      guidedSeqRunning = false;
      guidedStatusText = 'Guided 7-shot sequence complete — ready for next take.';
      renderStudioBar();
    }
  }

  function applyStudioDeck(deck: 'shots' | 'world', playDefaultShot = false) {
    stopNudge();
    stopGuidedSequence();
    studioDeck = deck;
    hooks.worldDirector?.onModeVisibilityChange?.(mode === 'studio', deck);
    if (deck === 'shots') {
      hooks.worldDirector?.dismiss();
      world3d.setVisible(true);
      world3d.syncFromState(store.getState());
      world3d.setStudioMode(true);
      hooks.setCustomCameraDriver(frameDriver);
      if (playDefaultShot) {
        world3d.playPresetShot(selectedStudioShotId, world3d.studioState.speed);
      }
    } else {
      hooks.setCustomCameraDriver(null);
      world3d.setStudioMode(false);
      world3d.setVisible(false);
      studioDemoHudEl.hidden = true;
    }
    renderStudioBar();
  }

  function updateStudioDemoOverlay(elapsed: number) {
    const prog = world3d.getCutsceneProgress();
    const activeShot = prog ? (CINEMATIC_SHOTS.find(s => s.id === prog.id) as any) : null;
    if (mode !== 'studio' || studioDeck !== 'shots' || !studioDemoOverlay || cleanHud || !activeShot?.overlayDemo) {
      studioDemoHudEl.hidden = true;
      return;
    }
    studioDemoHudEl.hidden = false;
    if (activeShot.overlayDemo === 'brochure') {
      const eras = ['Pre-Hispanic & Colonial Synthesis', '1848 Cross-Border Family Ties', '1972 Self Help Graphics & SF', '2008 UNESCO Heritage Inscription'];
      const era = eras[Math.min(eras.length - 1, Math.floor(prog!.progress * eras.length))];
      studioDemoHudEl.innerHTML = `
        <div style="font-size:11px;color:#fcd34d;font-weight:700;text-transform:uppercase">00:32–00:55 · Mokhles’s Tri-Fold Brochure &amp; Timeline</div>
        <div style="font-size:14.5px;font-weight:800;color:#fffbeb;margin:4px 0">${escapeHtml(era)}</div>
        <div style="font-size:12px;color:#cbd5e1">Deliverable: <code>brochure.pdf</code> · Two-sided 6-panel cultural guide</div>
      `;
    } else if (activeShot.overlayDemo === 'science') {
      studioDemoHudEl.innerHTML = `
        <div style="font-size:11px;color:#7dd3fc;font-weight:700;text-transform:uppercase">02:19 · Omar’s Biology &amp; Chemistry Exhibit</div>
        <div style="font-size:14.5px;font-weight:800;color:#fffbeb;margin:4px 0">Ca₁₀(PO₄)₆(OH)₂ · 206 Adult Bones · 3 Synovial Joint Types</div>
        <div style="font-size:12px;color:#cbd5e1">Deliverable: <code>science-poster.pdf</code> · Hinge, Ball-and-Socket &amp; Pivot</div>
      `;
    } else if (activeShot.overlayDemo === 'car-math' || activeShot.overlayDemo === 'math') {
      const xNow = prog!.progress * 24;
      const segIdx = Math.min(5, Math.floor(xNow / 4));
      const fnNow = routeFunctions[segIdx];
      const yNow = measureBridge(xNow).height;
      studioDemoHudEl.innerHTML = `
        <div style="font-size:11px;color:#fcd34d;font-weight:700;text-transform:uppercase">03:04–03:59 · Hazem’s Six-Function Bridge Car Course</div>
        <div style="font-size:15px;font-weight:800;color:#fffbeb;margin:4px 0;font-family:monospace">${escapeHtml(fnNow.equation)} <span style="color:#38bdf8;font-size:12px">(${escapeHtml(fnNow.domain)})</span></div>
        <div style="font-size:12px;color:#cbd5e1">Piece ${fnNow.id} of 6 (${escapeHtml(fnNow.kind)}) · Car at <code>(${xNow.toFixed(1)}, ${yNow.toFixed(2)})</code> ${xNow >= 22 ? '✅ PORTAL UNLOCKED' : ''}</div>
      `;
    } else if (activeShot.overlayDemo === 'rhythm') {
      const combo = Math.min(48, 12 + Math.floor(prog!.progress * 36));
      const score = 14200 + combo * 350;
      const pulse = Math.sin(elapsed * 8) > 0 ? 'PERFECT! ✨' : 'BRAVO! 🎶';
      studioDemoHudEl.innerHTML = `
        <div style="font-size:11px;color:#fcd34d;font-weight:700;text-transform:uppercase">Teatro de los Recuerdos · Live Stage</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin:4px 0">
          <strong style="font-size:16px;color:#fef08a">${pulse}</strong>
          <span style="font-size:13px;color:#2dd4bf;font-weight:800">${combo}x COMBO</span>
        </div>
        <div style="font-size:12px;color:#e2e8f0">Score: <strong>${score.toLocaleString()}</strong> · Accuracy: <strong>99.2%</strong></div>
      `;
    }
  }

  function updateAspectGuide() {
    const show169Letterbox = mode === 'studio' && aspectGuide === '16:9';
    document.body.classList.toggle('video-guides', show169Letterbox);
    if (aspectGuide !== '9:16' || mode === 'inactive') {
      aspectGuideEl.hidden = true;
      return;
    }
    aspectGuideEl.hidden = false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let w = vw * 0.9;
    let h = vh * 0.84;
    if (w / h > 9 / 16) w = h * (9 / 16);
    else h = w * (16 / 9);
    aspectGuideEl.innerHTML = `<div class="nom-aspect-box" style="width:${Math.round(w)}px;height:${Math.round(h)}px"></div>`;
  }

  function renderStudioBar() {
    if (mode !== 'studio') {
      studioBarEl.hidden = true;
      studioDemoHudEl.hidden = true;
      return;
    }
    studioBarEl.hidden = false;
    const st = world3d.studioState;
    const curShot = (CINEMATIC_SHOTS.find(s => s.id === selectedStudioShotId) ?? CINEMATIC_SHOTS[0]) as any;
    const isPaused = world3d.isCutscenePaused();
    const isPlaying = world3d.isCutscenePlaying();
    const volPct = Math.round((hooks.worldDirector?.getMasterVolume() ?? store.getState().settings.musicVolume ?? 0.8) * 100);

    const deckBodyHtml =
      studioDeck === 'shots'
        ? `
      <div class="nom-studio-row">
        <label style="font-size:12px">Shot (01–12):
          <select id="stu-shot" class="nom-studio-select">
            ${CINEMATIC_SHOTS.map(
              s =>
                `<option value="${s.id}" ${s.id === selectedStudioShotId ? 'selected' : ''}>${escapeHtml(s.code)} · ${escapeHtml(s.title)} (${s.duration}s)</option>`
            ).join('')}
          </select>
        </label>
        <button type="button" class="nom-chip-btn" id="stu-play-shot">▶ Play</button>
        <button type="button" class="nom-chip-btn" id="stu-pause-shot">${isPlaying && isPaused ? '▶ Resume' : 'II Pause'}</button>
        <button type="button" class="nom-chip-btn" id="stu-replay-shot">↺ Replay</button>
        <label style="font-size:12px">Location:
          <select id="stu-loc" class="nom-studio-select">
            <option value="">— Free Camera —</option>
            ${CINEMATIC_LOCATIONS.map(l => `<option value="${l.id}">${escapeHtml(l.name)}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="nom-chip-btn" id="stu-demo-ui">${studioDemoOverlay ? '✦ UI Demo: ON' : '○ Clean Plate'}</button>
        <span style="font-size:11px;color:#fde68a">${escapeHtml(curShot?.note ?? '')}</span>
      </div>
      <div class="nom-studio-row" style="font-size:11.5px">
        <label>Orbit: <input type="range" id="stu-orbit" min="-3.14" max="3.14" step="0.05" value="${st.orbitYaw}"></label>
        <label>Dolly: <input type="range" id="stu-dolly" min="-12" max="8" step="0.25" value="${st.dolly}"></label>
        <label>Pan Y: <input type="range" id="stu-pany" min="-4" max="6" step="0.2" value="${st.panY}"></label>
        <label id="stu-fov-lbl">FOV (${st.fov}°): <input type="range" id="stu-fov" min="32" max="76" step="1" value="${st.fov}"></label>
        <label id="stu-speed-lbl">Speed (${st.speed.toFixed(2)}x): <input type="range" id="stu-speed" min="0.25" max="2.0" step="0.25" value="${st.speed}"></label>
        <button type="button" class="nom-chip-btn" id="stu-freeze">${st.freezeWorld ? '▶ Unfreeze Crowd' : 'II Freeze Crowd'}</button>
      </div>`
        : `
      <div class="nom-studio-row">
        <button type="button" class="nom-btn" id="stu-guided-seq">${guidedSeqRunning ? '■ Stop 7-Shot Sequence' : '▶ Guided 7-Shot Sequence'}</button>
        <button type="button" class="nom-chip-btn" data-wd-act="crossing">↻ Replay Crossing</button>
        <button type="button" class="nom-chip-btn" data-wd-act="skip-crossing">» Skip</button>
        <button type="button" class="nom-chip-btn" data-wd-act="escort">✦ Lantern Walk</button>
        <button type="button" class="nom-chip-btn" data-wd-act="flight">✦ Sky Flight</button>
        <button type="button" class="nom-chip-btn" data-wd-act="concert-living">♪ Plaza Concert</button>
        <button type="button" class="nom-chip-btn" data-wd-act="concert-dead">♪ Opera Stage</button>
        <span id="stu-guided-status" style="font-size:11.5px;color:#fde68a">${escapeHtml(guidedStatusText)}</span>
      </div>
      <div class="nom-studio-row" style="font-size:11.5px;justify-content:space-between">
        <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
          <button type="button" class="nom-chip-btn" data-wd-stop="threshold">Threshold</button>
          <button type="button" class="nom-chip-btn" data-wd-stop="street">Street</button>
          <button type="button" class="nom-chip-btn" data-wd-stop="home">Home Ofrenda</button>
          <button type="button" class="nom-chip-btn" data-wd-act="math">6-Function Bridge</button>
          <button type="button" class="nom-chip-btn" data-wd-stop="garden">Portal</button>
          <button type="button" class="nom-chip-btn" data-wd-night="memorial-market">Market</button>
          <button type="button" class="nom-chip-btn" data-wd-night="cathedral">Cathedral</button>
          <button type="button" class="nom-chip-btn" data-wd-night="tomb">Mausoleum</button>
          <button type="button" class="nom-chip-btn" data-wd-night="offerings">Offerings</button>
          <button type="button" class="nom-chip-btn" data-wd-dead="terrace">Afterlife</button>
          <button type="button" class="nom-chip-btn" data-wd-dead="spirit-street">Spirit Street</button>
        </div>
        <div class="nom-nudge-group" aria-label="Smooth camera nudge">
          <span style="color:#94a3b8;margin-right:2px">Move:</span>
          <button type="button" class="nom-chip-btn" data-nudge="-1,0,0" aria-label="Move camera left">Left</button>
          <button type="button" class="nom-chip-btn" data-nudge="0,1,0" aria-label="Move camera forward">Fwd</button>
          <button type="button" class="nom-chip-btn" data-nudge="0,-1,0" aria-label="Move camera backward">Back</button>
          <button type="button" class="nom-chip-btn" data-nudge="1,0,0" aria-label="Move camera right">Right</button>
          <button type="button" class="nom-chip-btn" data-nudge="0,0,1" aria-label="Raise camera">Up</button>
          <button type="button" class="nom-chip-btn" data-nudge="0,0,-1" aria-label="Lower camera">Down</button>
        </div>
      </div>`;

    const shotNum = Math.max(1, CINEMATIC_SHOTS.findIndex(s => s.id === selectedStudioShotId) + 1);
    const scriptCue = filmingScriptShots[shotNum - 1] ?? filmingScriptShots[0];
    const base = (import.meta as any).env?.BASE_URL || '/';
    const capcutGuideHtml = `
      <details class="nom-capcut-guide">
        <summary>🎬 CapCut Shot &amp; 7-Speaker Production Guide · Active: <strong>${escapeHtml(curShot?.code ?? 'Shot 01')} (${escapeHtml(scriptCue?.window ?? '0:00–0:20')} · ${escapeHtml(scriptCue?.speaker ?? '')})</strong></summary>
        <div class="nom-capcut-body">
          <div class="nom-capcut-active">
            <div><strong>Studio Capture:</strong> ${escapeHtml(curShot?.code ?? '')} · ${escapeHtml(curShot?.title ?? '')} — <em>${escapeHtml(scriptCue?.studioCapture ?? '')}</em></div>
            <div style="color:#fde68a;margin-top:2px"><strong>Live-Action Match (${escapeHtml(scriptCue?.speaker ?? '')}):</strong> ${escapeHtml(scriptCue?.liveAction ?? '')}</div>
            <div style="color:#94a3b8;margin-top:2px"><strong>3-Step Export:</strong> 1) Choose Frame (16:9 / 9:16) &amp; Shot → 2) Click <strong>● Record Video + Audio</strong> (or press <strong>[F8]</strong>) → 3) Drop saved <code>.webm</code>/<code>.mp4</code> straight into CapCut alongside your phone clips!</div>
          </div>
          <div class="nom-capcut-slots">
            ${promoVideoSlots
              .map(
                (sl: any) =>
                  `<button type="button" class="nom-capcut-slot" data-jump-preset="${escapeHtml(sl.studioPreset)}" title="${escapeHtml(sl.topic)}"><strong>0${escapeHtml(String(sl.slot))} ${escapeHtml(sl.speaker)}</strong> (${escapeHtml(sl.window)}) · <code>${escapeHtml(sl.studioPreset)}</code></button>`
              )
              .join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
            <a class="nom-chip-btn" href="${base}documents.html#group-pack" target="_blank" rel="noopener" style="text-decoration:none">📋 Full 7-Speaker Recording Pack ↗</a>
            <a class="nom-chip-btn" href="${base}project/group-recording-pack.pdf" target="_blank" rel="noopener" style="text-decoration:none">📄 group-recording-pack.pdf ↗</a>
            <a class="nom-chip-btn" href="${base}project/video-script.pdf" target="_blank" rel="noopener" style="text-decoration:none">🎬 video-script.pdf ↗</a>
          </div>
        </div>
      </details>
    `;

    studioBarEl.innerHTML = `
      <div class="nom-studio-row" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <strong style="color:#38bdf8;font-size:13px">✦ Cinematic &amp; Video Studio</strong>
          <div class="nom-deck-tabs" role="tablist" aria-label="Studio camera deck">
            <button type="button" role="tab" aria-selected="${studioDeck === 'shots'}" class="nom-deck-tab ${studioDeck === 'shots' ? 'active' : ''}" data-stu-deck="shots">▸ Shots 01–12</button>
            <button type="button" role="tab" aria-selected="${studioDeck === 'world'}" class="nom-deck-tab ${studioDeck === 'world' ? 'active' : ''}" data-stu-deck="world">▸ Guided World &amp; Replays</button>
          </div>
          <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px">Frame:
            <select id="stu-aspect" class="nom-studio-select">
              <option value="16:9" ${aspectGuide === '16:9' ? 'selected' : ''}>16:9 Letterbox</option>
              <option value="9:16" ${aspectGuide === '9:16' ? 'selected' : ''}>9:16 Vertical</option>
              <option value="none" ${aspectGuide === 'none' ? 'selected' : ''}>Full Viewport</option>
            </select>
          </label>
          <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px">Codec:
            <select id="stu-format" class="nom-studio-select">
              <option value="auto" ${studioFormatPref === 'auto' ? 'selected' : ''}>Auto (WebM / MP4)</option>
              <option value="mp4" ${studioFormatPref === 'mp4' ? 'selected' : ''}>MP4 (H.264)</option>
              <option value="webm" ${studioFormatPref === 'webm' ? 'selected' : ''}>WebM (Opus)</option>
            </select>
          </label>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" class="nom-chip-btn" id="stu-audio-toggle">${studioAmbientAudio ? '♪ Score' : '× Mute'}</button>
          <input type="range" id="stu-vol" min="0" max="100" step="5" value="${volPct}" aria-label="Studio volume" style="width:64px">
          <button type="button" class="nom-chip-btn" id="stu-fullscreen" aria-label="Toggle fullscreen">Full</button>
          <button type="button" class="nom-chip-btn" id="stu-toggle-hud">[V/H] ${cleanHud ? 'Show' : 'Clean'}</button>
          <button type="button" class="nom-btn ${studioRecording ? 'danger' : ''}" id="stu-rec">
            ${studioRecording ? `■ Stop & Save (${studioRecording.mimeType.includes('mp4') ? 'MP4' : 'WebM'})` : '● Record Video + Audio'}
          </button>
          <button type="button" class="nom-chip-btn" id="stu-back-adv">Play Adventure</button>
          <button type="button" class="nom-chip-btn" id="stu-exit">Exit</button>
        </div>
      </div>
      ${deckBodyHtml}
      ${capcutGuideHtml}
    `;

    studioBarEl.querySelectorAll<HTMLButtonElement>('[data-jump-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.jumpPreset;
        if (preset) {
          selectedStudioShotId = preset;
          if (studioDeck !== 'shots') applyStudioDeck('shots', false);
          world3d.playPresetShot(preset, world3d.studioState.speed);
          renderStudioBar();
        }
      });
    });

    studioBarEl.querySelectorAll<HTMLButtonElement>('[data-stu-deck]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextDeck = btn.dataset.stuDeck as 'shots' | 'world';
        if (nextDeck && nextDeck !== studioDeck) {
          applyStudioDeck(nextDeck, nextDeck === 'shots');
        }
      });
    });

    studioBarEl.querySelector('#stu-audio-toggle')?.addEventListener('click', () => {
      studioAmbientAudio = !studioAmbientAudio;
      const v = Math.max(0.45, store.getState().settings.musicVolume);
      synth.setAmbientScore(studioAmbientAudio, v);
      if (hooks.worldDirector && hooks.worldDirector.isSiteSoundOn() !== studioAmbientAudio) {
        hooks.worldDirector.toggleSiteSound();
      }
      renderStudioBar();
    });
    studioBarEl.querySelector('#stu-vol')?.addEventListener('input', e => {
      const v = Number((e.target as HTMLInputElement).value) / 100;
      store.mutate(s => {
        s.settings.musicVolume = v;
      }, { autosave: false });
      hooks.worldDirector?.setMasterVolume(v);
      if (studioAmbientAudio) synth.setAmbientScore(true, Math.max(0.05, v));
    });
    studioBarEl.querySelector('#stu-fullscreen')?.addEventListener('click', () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.().catch(() => showToast('Fullscreen is not available in this browser.'));
    });
    studioBarEl.querySelector('#stu-demo-ui')?.addEventListener('click', () => {
      studioDemoOverlay = !studioDemoOverlay;
      renderStudioBar();
    });
    studioBarEl.querySelector('#stu-toggle-hud')?.addEventListener('click', () => {
      cleanHud = !cleanHud;
      root.classList.toggle('nom-clean-hud', cleanHud);
      renderStudioBar();
    });
    studioBarEl.querySelector('#stu-freeze')?.addEventListener('click', () => {
      st.freezeWorld = !st.freezeWorld;
      renderStudioBar();
    });
    studioBarEl.querySelector('#stu-rec')?.addEventListener('click', () => {
      toggleAVRecording();
    });
    studioBarEl.querySelector('#stu-aspect')?.addEventListener('change', e => {
      aspectGuide = (e.target as HTMLSelectElement).value as any;
      updateAspectGuide();
    });
    studioBarEl.querySelector('#stu-format')?.addEventListener('change', e => {
      studioFormatPref = (e.target as HTMLSelectElement).value as any;
    });
    studioBarEl.querySelector('#stu-back-adv')?.addEventListener('click', () => enterAdventureMode({ resume: true }));
    studioBarEl.querySelector('#stu-exit')?.addEventListener('click', exitToWebsite);

    if (studioDeck === 'shots') {
      studioBarEl.querySelector('#stu-loc')?.addEventListener('change', e => {
        const val = (e.target as HTMLSelectElement).value;
        if (val) world3d.jumpStudioLocation(val);
      });
      const runSelectedShot = () => {
        const sid = (studioBarEl.querySelector('#stu-shot') as HTMLSelectElement).value;
        if (!sid) return;
        selectedStudioShotId = sid;
        world3d.playPresetShot(sid, st.speed, () => {
          if (mode === 'studio') renderStudioBar();
        });
        renderStudioBar();
      };
      studioBarEl.querySelector('#stu-shot')?.addEventListener('change', runSelectedShot);
      studioBarEl.querySelector('#stu-play-shot')?.addEventListener('click', runSelectedShot);
      studioBarEl.querySelector('#stu-pause-shot')?.addEventListener('click', () => {
        if (world3d.isCutscenePlaying()) {
          world3d.setCutscenePaused();
          renderStudioBar();
        }
      });
      studioBarEl.querySelector('#stu-replay-shot')?.addEventListener('click', () => {
        world3d.playPresetShot(selectedStudioShotId, st.speed, () => {
          if (mode === 'studio') renderStudioBar();
        });
        renderStudioBar();
      });
      studioBarEl.querySelector('#stu-orbit')?.addEventListener('input', e => {
        st.orbitYaw = Number((e.target as HTMLInputElement).value);
      });
      studioBarEl.querySelector('#stu-dolly')?.addEventListener('input', e => {
        st.dolly = Number((e.target as HTMLInputElement).value);
      });
      studioBarEl.querySelector('#stu-pany')?.addEventListener('input', e => {
        st.panY = Number((e.target as HTMLInputElement).value);
      });
      studioBarEl.querySelector('#stu-fov')?.addEventListener('input', e => {
        st.fov = Number((e.target as HTMLInputElement).value);
      });
      studioBarEl.querySelector('#stu-speed')?.addEventListener('input', e => {
        world3d.setCutsceneSpeed(Number((e.target as HTMLInputElement).value));
      });
    } else {
      studioBarEl.querySelector('#stu-guided-seq')?.addEventListener('click', () => {
        if (guidedSeqRunning) {
          stopGuidedSequence('Guided sequence paused.');
          renderStudioBar();
        } else {
          void runGuidedWorldSequence();
        }
      });
      studioBarEl.querySelectorAll<HTMLButtonElement>('[data-wd-stop]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.wdStop!;
          stopGuidedSequence(`Living World · ${btn.textContent}`);
          hooks.worldDirector?.dismiss();
          void hooks.worldDirector?.visitStop(id, true);
          renderStudioBar();
        });
      });
      studioBarEl.querySelectorAll<HTMLButtonElement>('[data-wd-dead]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.wdDead!;
          stopGuidedSequence(`World of the Dead · ${btn.textContent}`);
          hooks.worldDirector?.dismiss();
          void hooks.worldDirector?.visitAfterlife(id);
          renderStudioBar();
        });
      });
      studioBarEl.querySelectorAll<HTMLButtonElement>('[data-wd-night]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.wdNight!;
          stopGuidedSequence(`Night Interior · ${btn.textContent}`);
          hooks.worldDirector?.dismiss();
          void hooks.worldDirector?.visitNightPlace(id);
          renderStudioBar();
        });
      });
      studioBarEl.querySelectorAll<HTMLButtonElement>('[data-wd-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.wdAct!;
          stopGuidedSequence(`Set-piece · ${btn.textContent}`);
          if (act === 'crossing') hooks.worldDirector?.replayCrossing();
          else if (act === 'skip-crossing') hooks.worldDirector?.skipCrossing();
          else if (act === 'escort') hooks.worldDirector?.escortReplay();
          else if (act === 'flight') hooks.worldDirector?.skyFlight();
          else if (act === 'math') hooks.worldDirector?.openMathCourse();
          else if (act === 'concert-living') hooks.worldDirector?.concert('living');
          else if (act === 'concert-dead') hooks.worldDirector?.concert('dead');
          renderStudioBar();
        });
      });
      studioBarEl.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach(btn => {
        const [rx, fy, uz] = (btn.dataset.nudge || '0,0,0').split(',').map(Number);
        const startHold = (ev: PointerEvent) => {
          ev.preventDefault();
          stopNudge();
          stopGuidedSequence('Manual camera framing');
          let last = performance.now();
          const step = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
            last = now;
            hooks.worldDirector?.nudgeCamera(rx * 5.2 * dt, fy * 5.2 * dt, uz * 3.2 * dt);
            nudgeFrame = requestAnimationFrame(step);
          };
          hooks.worldDirector?.nudgeCamera(rx * 0.14, fy * 0.14, uz * 0.1);
          nudgeFrame = requestAnimationFrame(step);
        };
        btn.addEventListener('pointerdown', startHold);
        btn.addEventListener('pointerup', stopNudge);
        btn.addEventListener('pointercancel', stopNudge);
        btn.addEventListener('pointerleave', stopNudge);
      });
    }
  }

  // ---- Per-Frame Camera & Gameplay Driver -------------------------------------------------
  function frameDriver(dt: number, elapsed: number, camera: any) {
    if (mode === 'inactive') return false;

    if (mode === 'adventure' && !activeModal && !activeDialogue) {
      store.getState().playtimeSec += dt;
      autosaveTimer += dt;
      if (autosaveTimer >= 15) {
        autosaveTimer = 0;
        const pose = world3d.getPlayerPose();
        store.mutate(s => {
          s.checkpoint = pose;
        });
      }
      compassHudTimer += dt;
      if (compassHudTimer >= 0.35) {
        compassHudTimer = 0;
        const wfEl = hudEl.querySelector('#nom-wayfinder-readout') as HTMLElement | null;
        const target = world3d.getObjectiveTarget();
        if (wfEl && target) {
          const pose = world3d.getPlayerPose().position;
          const dist = Math.round(Math.hypot(target.pos[0] - pose[0], target.pos[2] - pose[2]));
          wfEl.textContent = dist <= 3 ? `✦ Arrived: ${target.label}` : `▸ ${dist}m → ${target.label} (follow golden petals)`;
        }
      }
    }

    world3d.updateCameraDriver(dt, elapsed, camera, {
      onPortalReached: () => {
        if (!world3d.isCutscenePlaying()) triggerSkyBridgeCrossing();
      },
      onFallRespawn: () => {
        showToast('Marigold breeze lifted you gently back to your Bridge Checkpoint!');
      },
    });

    const playingCutscene = world3d.isCutscenePlaying();
    root.classList.toggle('nom-cutscene-active', playingCutscene && mode === 'adventure');
    updateStudioDemoOverlay(elapsed);

    // Cutscene bar visibility (Adventure mode only; Studio has its own transport bar)
    if (playingCutscene && mode === 'adventure') {
      cutsceneBarEl.hidden = false;
      cutsceneBarEl.innerHTML = `
        <span>✦ Cinematic Sequence Playing</span>
        <button type="button" class="nom-chip-btn" id="nom-skip-cutscene">Skip [Space / E]</button>
      `;
      cutsceneBarEl.querySelector('#nom-skip-cutscene')?.addEventListener('click', () => world3d.skipCutscene(), {
        once: true,
      });
      promptEl.hidden = true;
    } else {
      cutsceneBarEl.hidden = true;
      if (mode === 'adventure' && !activeDialogue && !activeModal && !playingCutscene) {
        nearestTarget = world3d.findNearestTarget();
        if (nearestTarget) {
          promptEl.hidden = false;
          promptEl.innerHTML = `<span class="nom-key-badge">E</span> ${escapeHtml(nearestTarget.label)}`;
        } else {
          promptEl.hidden = true;
        }
      } else {
        promptEl.hidden = true;
      }
    }

    return true;
  }

  // ---- Global Keyboard Listener (Scoped strictly to active Mode C / Mode F) ----------------
  const onKeyDown = (e: KeyboardEvent) => {
    if (mode === 'inactive') return;
    const tag = (document.activeElement as HTMLElement | null)?.tagName ?? '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      if (e.key === 'Escape') closeModal();
      return;
    }

    // Rhythm Stage active keyboard lanes!
    if (activeModal === 'rhythm' && rhythmSession) {
      const laneHit = RHYTHM_CHARTS.lanes.find(l => l.key === e.code || l.altKey === e.code);
      if (laneHit) {
        e.preventDefault();
        rhythmSession.hitLane(laneHit.index);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        rhythmSession.hitLane(-1); // One-button accessibility hit!
        return;
      }
    }

    if ((e.code === 'KeyH' || (mode === 'studio' && e.code === 'KeyV')) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      cleanHud = !cleanHud;
      root.classList.toggle('nom-clean-hud', cleanHud);
      if (mode === 'studio') renderStudioBar();
      return;
    }

    if (e.code === 'F8' && !e.repeat) {
      e.preventDefault();
      toggleAVRecording(mode === 'adventure' ? 'gameplay' : undefined);
      return;
    }

    if (e.code === 'Escape') {
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (activeModal) closeModal();
      else if (activeDialogue) closeDialogue();
      else if (mode === 'studio') {
        if (guidedSeqRunning) {
          stopGuidedSequence('Guided sequence stopped.');
          renderStudioBar();
        } else if (studioDeck === 'world' && hooks.worldDirector?.dismiss()) {
          guidedStatusText = 'Returned to Studio framing.';
          renderStudioBar();
        } else if (cleanHud) {
          cleanHud = false;
          root.classList.remove('nom-clean-hud');
          renderStudioBar();
        } else {
          exitToWebsite();
        }
      } else openModal('pause');
      return;
    }

    if (mode === 'studio') {
      if (e.code === 'F9' && !e.repeat) {
        e.preventDefault();
        enterAdventureMode({ resume: true });
      } else if (studioDeck === 'shots' && e.code === 'Space' && world3d.isCutscenePlaying()) {
        e.preventDefault();
        world3d.setCutscenePaused();
        renderStudioBar();
      } else if (studioDeck === 'shots' && e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        world3d.replayLastShot();
        renderStudioBar();
      }
      return;
    }

    if (e.code === 'KeyJ') {
      e.preventDefault();
      activeModal === 'journal' ? closeModal() : openModal('journal');
      return;
    }
    if (e.code === 'KeyI') {
      e.preventDefault();
      activeModal === 'inventory' ? closeModal() : openModal('inventory');
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      activeModal === 'map' ? closeModal() : openModal('map');
      return;
    }
    if (e.code === 'F9') {
      e.preventDefault();
      enterStudioMode();
      return;
    }
    if (e.code === 'KeyE') {
      e.preventDefault();
      triggerPrimaryInteract();
      return;
    }
    if (e.code === 'Space' && (activeDialogue || world3d.isCutscenePlaying())) {
      e.preventDefault();
      triggerPrimaryInteract();
      return;
    }

    if (!activeDialogue && !activeModal) {
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code.startsWith('Arrow') ||
        e.code === 'Space'
      ) {
        e.preventDefault();
        markTutorial('moved');
      }
      world3d.setKey(e.code, true);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (mode === 'inactive') return;
    world3d.setKey(e.code, false);
  };

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('resize', updateAspectGuide);
  window.addEventListener('blur', stopNudge);

  // ---- Mode Entry & Exit API --------------------------------------------------------------
  function enterAdventureMode(options: { resume?: boolean; chapterId?: string } = {}) {
    stopNudge();
    stopGuidedSequence();
    hooks.worldDirector?.dismiss();
    if (!studioRecording?.active) {
      synth.setAmbientScore(false);
    }
    const loadRes = store.load();
    if (loadRes.warning) showToast(loadRes.warning);

    if (options.chapterId) {
      store.jumpToChapter(options.chapterId);
    } else if (!options.resume && !loadRes.loaded) {
      // Fresh Chapter 1 opening reveal!
      store.jumpToChapter('ch1');
    }

    const st = store.getState();
    mode = 'adventure';
    document.body.classList.remove('video-mode', 'video-guides');
    hooks.worldDirector?.onModeVisibilityChange?.(false, studioDeck);
    aspectGuide = 'none';
    updateAspectGuide();
    root.hidden = false;
    studioBarEl.hidden = true;
    studioDemoHudEl.hidden = true;
    world3d.setStudioMode(false);
    world3d.setVisible(true);
    world3d.syncFromState(st);
    world3d.teleportPlayer(st.checkpoint.world as any, st.checkpoint.position as any, st.checkpoint.yaw);

    if (!detachPointer) {
      detachPointer = world3d.attachPointerListeners(hooks.canvas, () => markTutorial('looked'));
    }

    hooks.setCustomCameraDriver(frameDriver);
    renderHudAndTutorial();
    updateTouchLayerVisibility();

    // Play brief skippable Chapter 1 opening street reveal on brand-new start
    if (st.chapter === 'ch1' && !st.flags.readInvitation && !options.resume) {
      world3d.playCutscene({
        id: 'ch1_welcome_glide',
        world: 'living',
        elapsed: 0,
        duration: 4.0,
        speed: 1.0,
        fromPos: [-1.8, 3.6, -1.2],
        toPos: [-0.6, 2.0, -3.5],
        fromLook: [0.4, 1.9, -18.0],
        toLook: [0.4, 1.5, -11.0],
        fov: 56,
      });
    }
  }

  function enterStudioMode(initialShotId?: string, initialDeck?: 'shots' | 'world') {
    stopNudge();
    stopGuidedSequence();
    store.load();
    const st = store.getState();
    mode = 'studio';
    document.body.classList.add('video-mode');
    if (aspectGuide === 'none') aspectGuide = '16:9';
    root.hidden = false;
    root.classList.remove('nom-cutscene-active');
    closeDialogue();
    closeModal();
    hudEl.hidden = true;
    tutorialEl.hidden = true;
    promptEl.hidden = true;
    touchLayerEl.hidden = true;

    if (studioAmbientAudio) {
      synth.setAmbientScore(true, Math.max(0.45, st.settings.musicVolume));
    }
    if (!detachPointer) {
      detachPointer = world3d.attachPointerListeners(hooks.canvas);
    }

    selectedStudioShotId = initialShotId || CINEMATIC_SHOTS[0].id;
    const targetDeck: 'shots' | 'world' = initialDeck ?? (initialShotId ? 'shots' : studioDeck);
    applyStudioDeck(targetDeck, targetDeck === 'shots');
    updateAspectGuide();
  }

  function exitToWebsite() {
    stopNudge();
    stopGuidedSequence();
    if (studioRecording?.active) {
      studioRecording.stop();
    }
    synth.setAmbientScore(false);
    if (mode === 'adventure') {
      const pose = world3d.getPlayerPose();
      store.mutate(s => {
        s.checkpoint = pose;
      });
    }
    stopRhythmLoop();
    closeDialogue();
    closeModal();
    mode = 'inactive';
    document.body.classList.remove('video-mode', 'video-guides');
    hooks.worldDirector?.onModeVisibilityChange?.(false, studioDeck);
    root.hidden = true;
    root.classList.remove('nom-cutscene-active');
    studioBarEl.hidden = true;
    studioDemoHudEl.hidden = true;
    aspectGuideEl.hidden = true;
    world3d.setVisible(false);
    detachPointer?.();
    detachPointer = null;
    hooks.setCustomCameraDriver(null);
    hooks.onExitAdventure();
  }

  return {
    get isActive() {
      return mode !== 'inactive';
    },
    get mode() {
      return mode;
    },
    get studioDeck() {
      return studioDeck;
    },
    get isRecording() {
      return !!studioRecording?.active;
    },
    store,
    world3d,
    enterAdventureMode,
    enterStudioMode,
    toggleAVRecording,
    // Called synchronously after the host renders, before WebGL discards its buffer.
    captureRenderedFrame() {
      recordingSurface?.captureFrame();
    },
    exitToWebsite,
    dispose() {
      exitToWebsite();
      synth.dispose();
      bus.clear();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('resize', updateAspectGuide);
      window.removeEventListener('blur', stopNudge);
      root.remove();
    },
  };
}
