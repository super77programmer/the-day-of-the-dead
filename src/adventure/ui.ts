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
  FORGOTTEN_MEMORIES,
  OFRENDA_ITEMS,
  OPTIONAL_COLLECTIBLES,
  PAPEL_PICADO_OPTIONS,
  RHYTHM_CHARTS,
} from './data.mjs';
import { resolveNpcDialogue } from './dialogues.mjs';
import { createAdventureStore, evaluateBridgeMechanism } from './state.mjs';
import { createFestivalStageSynth, createRhythmSession } from './rhythm-engine.mjs';
import { buildPapelPicadoTexture, createAdventureWorld3D, type AdventureWorldContext, type NearbyPromptTarget } from './world-3d';
import { saveRecording } from '../project-recording';

export interface NightOfMemoriesHostHooks {
  worldContext: AdventureWorldContext;
  canvas: HTMLCanvasElement;
  setCustomCameraDriver: (driver: ((dt: number, elapsed: number, camera: any) => boolean) | null) => void;
  setGraphicsQuality: (quality: string) => void;
  setMotionEnabled: (motion: boolean) => void;
  setAudioMuted?: (muted: boolean) => void;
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
  let cleanHud = false;
  let aspectGuide: 'none' | '16:9' | '9:16' = 'none';
  let studioDemoOverlay = true;
  let studioAmbientAudio = true;
  let studioFormatPref: 'auto' | 'mp4' | 'webm' = 'auto';
  let selectedStudioShotId = CINEMATIC_SHOTS[0]?.id ?? 'shot_01';
  let activeDialogue: { data: any; pageIndex: number } | null = null;
  let activeModal: string | null = null; // 'journal' | 'inventory' | 'map' | 'pause' | 'invitation' | 'ofrenda' | 'workshop' | 'math' | 'memory:<id>' | 'rhythm' | 'academic:<id>' | 'finale'
  let nearestTarget: NearbyPromptTarget | null = null;
  let autosaveTimer = 0;
  let compassHudTimer = 0;
  let rhythmSession: ReturnType<typeof createRhythmSession> | null = null;
  let rhythmRaf = 0;
  let studioRecording: { stop: () => void; readonly active: boolean; readonly mimeType: string; readonly hasAudio: boolean } | null = null;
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
  studioBarEl.setAttribute('aria-label', 'Cinematic Recording Studio');
  studioBarEl.hidden = true;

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
      joyZone.setPointerCapture(e.pointerId);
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
      lookZone.setPointerCapture(e.pointerId);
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
      <div class="nom-chapter-pill">Chapter ${ch.number}/10 · ${escapeHtml(ch.title)}</div>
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
        <button type="button" class="nom-chip-btn" data-hud-open="studio">[F9] Studio</button>
        <button type="button" class="nom-chip-btn" data-hud-open="pause">[Esc] Menu</button>
      </div>
    `;

    hudEl.querySelectorAll('[data-hud-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = (btn as HTMLElement).dataset.hudOpen!;
        if (target === 'studio') enterStudioMode();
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

    const target = nearestTarget ?? world3d.findNearestTarget();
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
      } else if (inter.type === 'ofrenda') {
        openModal('ofrenda');
      } else if (inter.type === 'workshop') {
        openModal('workshop');
      } else if (inter.type === 'math-bridge') {
        openModal('math');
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
  function stopRhythmLoop() {
    if (rhythmRaf) {
      cancelAnimationFrame(rhythmRaf);
      rhythmRaf = 0;
    }
    rhythmSession?.pause();
    rhythmSession = null;
    world3d.setRhythmStageEnergy(0);
  }

  function closeModal() {
    stopRhythmLoop();
    activeModal = null;
    modalBackdropEl.hidden = true;
    modalBackdropEl.classList.remove('nom-concert-stage-mode', 'nom-math-live-mode');
    modalBackdropEl.innerHTML = '';
    world3d.setForceCelebrate(false);
    renderHudAndTutorial();
    updateTouchLayerVisibility();
  }

  function openModal(id: string) {
    world3d.clearInput();
    closeDialogue();
    stopRhythmLoop();
    activeModal = id;
    modalBackdropEl.hidden = false;
    modalBackdropEl.classList.toggle('nom-concert-stage-mode', id === 'rhythm');
    modalBackdropEl.classList.toggle('nom-math-live-mode', id === 'math');
    if (id === 'journal') markTutorial('openedJournal');
    renderActiveModal();
    updateTouchLayerVisibility();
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
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
            <button type="button" class="nom-btn secondary" id="nom-inv-teleport">Guide Me to Abuela Elena’s Courtyard</button>
            <button type="button" class="nom-btn" data-close-modal>Walk There Along the Street</button>
          </div>
        </div>
      `;
      modalBackdropEl.querySelector('#nom-inv-teleport')?.addEventListener('click', () => {
        world3d.teleportPlayer('living', [-10.4, 0.0, -28.6], 0.75);
        closeModal();
      });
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
              <h2 class="nom-modal-title">🎶 Rhythm of the Dead · Teatro de los Recuerdos</h2>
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
        { label: '🏠 Courtyard Ofrenda', world: 'living', pos: [-10.4, 0.0, -28.6], yaw: 0.75 },
        { label: '🏮 Main Plaza (Mateo)', world: 'living', pos: [0.5, 0.0, -36.2], yaw: -0.18 },
        { label: '🌼 Rosa’s Flower Shop', world: 'living', pos: [-24.5, 0.0, -27.5], yaw: 1.57 },
        { label: '🍞 Diego’s Panadería', world: 'living', pos: [25.2, 0.0, -21.4], yaw: -1.57 },
        { label: '✂️ Sofia’s Papel Workshop', world: 'living', pos: [49.5, 0.0, -44.2], yaw: -1.57 },
        { label: '📐 Bridge of Destiny', world: 'living', pos: [55.2, 0.0, -9.2], yaw: 0.0 },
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
            <h2 class="nom-modal-title">🗺️ Town &amp; City of Memories Map · Fast Travel</h2>
            <button type="button" class="nom-chip-btn" data-close-modal>Close [Esc]</button>
          </div>
          <p style="margin-top:0;font-size:12.5px;color:#cbd5e1">
            Current Realm: <strong>${pose.world === 'afterlife' ? 'City of Memories (Afterlife)' : 'Living World Town'}</strong> ·
            Coordinates: <code>(${pose.position[0].toFixed(1)}, ${pose.position[2].toFixed(1)})</code> ·
            Instant Fast Travel eliminates any backtracking!
          </p>
          <h3 style="font-size:13.5px;color:#2dd4bf;margin:8px 0 6px">🧭 1-Click Landmark Fast Travel</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
            ${fastLandmarks
              .map(
                (lm, idx) =>
                  `<button type="button" class="nom-chip-btn" data-fast-lm="${idx}">${escapeHtml(lm.label)}</button>`
              )
              .join('')}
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
      ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const list =
      pref === 'mp4'
        ? [...mp4AvcCandidates, 'video/mp4', ...webmCandidates]
        : pref === 'webm'
          ? [...webmCandidates, ...mp4AvcCandidates]
          : [...mp4AvcCandidates, ...webmCandidates];
    return list.find(t => MediaRecorder.isTypeSupported(t));
  }

  function startStudioAVRecording(nameBase: string) {
    const captureCanvas = hooks.canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream };
    if (!captureCanvas.captureStream || typeof MediaRecorder === 'undefined') {
      showToast('MediaRecorder captureStream is unavailable in this browser.');
      return null;
    }
    // Ensure procedural festival score is warm if Studio Score is enabled so audio track carries live game music!
    if (studioAmbientAudio) {
      synth.setAmbientScore(true, Math.max(0.45, store.getState().settings.musicVolume));
    }
    const videoStream = captureCanvas.captureStream(30);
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
        combinedTracks.forEach(t => t.stop());
        throw err;
      }
    }

    const chunks: BlobPart[] = [];
    let failed = false;
    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      failed = true;
    };
    recorder.onstop = () => {
      const actualType = recorder.mimeType || mime || 'video/webm';
      const ext = actualType.includes('mp4') ? '.mp4' : '.webm';
      const saved = !failed && chunks.length > 0;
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
      } finally {
        combinedTracks.forEach(t => t.stop());
        studioRecording = null;
        showToast(
          saved
            ? `Saved ${ext.toUpperCase()} (${hasAudio ? 'Video + Game Audio' : 'Video'}) for CapCut!`
            : 'No usable video frames were captured.'
        );
        renderStudioBar();
      }
    };
    recorder.start(250);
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

  function updateStudioDemoOverlay(elapsed: number) {
    const prog = world3d.getCutsceneProgress();
    const activeShot = prog ? (CINEMATIC_SHOTS.find(s => s.id === prog.id) as any) : null;
    if (mode !== 'studio' || !studioDemoOverlay || cleanHud || !activeShot?.overlayDemo) {
      studioDemoHudEl.hidden = true;
      return;
    }
    studioDemoHudEl.hidden = false;
    if (activeShot.overlayDemo === 'math') {
      const kVal = (1.6 + prog!.progress * 2.4).toFixed(2);
      studioDemoHudEl.innerHTML = `
        <div style="font-size:11px;color:#fcd34d;font-weight:700;text-transform:uppercase">Bridge of Destiny · Live Equation Sync</div>
        <div style="font-size:15px;font-weight:800;color:#fffbeb;margin:4px 0">y = -0.5(x - 6)² + <span style="color:#38bdf8">${kVal}</span></div>
        <div style="font-size:12px;color:#cbd5e1">Vertex (6, ${kVal}) → Target Crown (6, 4.00) ${prog!.progress > 0.72 ? '✅ LOCKED' : '⏳ Aligning...'}</div>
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
    if (aspectGuide === 'none' || mode === 'inactive') {
      aspectGuideEl.hidden = true;
      return;
    }
    aspectGuideEl.hidden = false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let w = vw * 0.9;
    let h = vh * 0.84;
    if (aspectGuide === '16:9') {
      if (w / h > 16 / 9) w = h * (16 / 9);
      else h = w * (9 / 16);
    } else {
      if (w / h > 9 / 16) w = h * (9 / 16);
      else h = w * (16 / 9);
    }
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

    studioBarEl.innerHTML = `
      <div class="nom-studio-row" style="justify-content:space-between">
        <div>
          <strong style="color:#38bdf8;font-size:13px">🎬 Mode F · Cinematic Recording Studio (Mountain View / CapCut 16:9)</strong>
          <span style="font-size:11px;color:#fde68a;margin-left:8px">${escapeHtml(curShot?.note ?? '')}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="nom-chip-btn" id="stu-audio-toggle">${studioAmbientAudio ? '🔊 Score: ON' : '🔇 Score: OFF'}</button>
          <button type="button" class="nom-chip-btn" id="stu-demo-ui">${studioDemoOverlay ? '✨ UI Demo: ON' : '🖼️ Clean Plate'}</button>
          <button type="button" class="nom-chip-btn" id="stu-toggle-hud">[H] ${cleanHud ? 'Show Bar' : 'Hide HUD'}</button>
          <button type="button" class="nom-btn ${studioRecording ? 'danger' : ''}" id="stu-rec">
            ${studioRecording ? `⏹ Stop & Save (${studioRecording.mimeType.includes('mp4') ? 'MP4' : 'WebM+Audio'})` : '⏺ Record Video + Audio'}
          </button>
          <button type="button" class="nom-chip-btn" id="stu-back-adv">Play Adventure</button>
          <button type="button" class="nom-chip-btn" id="stu-exit">Exit</button>
        </div>
      </div>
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
        <button type="button" class="nom-chip-btn" id="stu-pause-shot">${isPlaying && isPaused ? '▶ Resume' : '⏸ Pause'}</button>
        <button type="button" class="nom-chip-btn" id="stu-replay-shot">↺ Replay</button>
        <label style="font-size:12px">Location:
          <select id="stu-loc" class="nom-studio-select">
            <option value="">— Free Camera —</option>
            ${CINEMATIC_LOCATIONS.map(l => `<option value="${l.id}">${escapeHtml(l.name)}</option>`).join('')}
          </select>
        </label>
        <label style="font-size:12px">Frame:
          <select id="stu-aspect" class="nom-studio-select">
            <option value="16:9" ${aspectGuide === '16:9' ? 'selected' : ''}>16:9 CapCut Safe</option>
            <option value="9:16" ${aspectGuide === '9:16' ? 'selected' : ''}>9:16 Vertical</option>
            <option value="none" ${aspectGuide === 'none' ? 'selected' : ''}>Full Viewport</option>
          </select>
        </label>
        <label style="font-size:12px">Codec:
          <select id="stu-format" class="nom-studio-select">
            <option value="auto" ${studioFormatPref === 'auto' ? 'selected' : ''}>Auto (MP4 / WebM+Opus)</option>
            <option value="mp4" ${studioFormatPref === 'mp4' ? 'selected' : ''}>Prefer MP4 (H.264/AAC)</option>
            <option value="webm" ${studioFormatPref === 'webm' ? 'selected' : ''}>WebM (VP9/VP8 + Opus)</option>
          </select>
        </label>
      </div>
      <div class="nom-studio-row" style="font-size:11.5px">
        <label>Orbit: <input type="range" id="stu-orbit" min="-3.14" max="3.14" step="0.05" value="${st.orbitYaw}"></label>
        <label>Dolly: <input type="range" id="stu-dolly" min="-12" max="8" step="0.25" value="${st.dolly}"></label>
        <label>Pan Y: <input type="range" id="stu-pany" min="-4" max="6" step="0.2" value="${st.panY}"></label>
        <label id="stu-fov-lbl">FOV (${st.fov}°): <input type="range" id="stu-fov" min="32" max="76" step="1" value="${st.fov}"></label>
        <label id="stu-speed-lbl">Speed (${st.speed.toFixed(2)}x): <input type="range" id="stu-speed" min="0.25" max="2.0" step="0.25" value="${st.speed}"></label>
        <button type="button" class="nom-chip-btn" id="stu-freeze">${st.freezeWorld ? '▶ Unfreeze Crowd' : '⏸ Freeze Crowd'}</button>
      </div>
    `;

    studioBarEl.querySelector('#stu-audio-toggle')?.addEventListener('click', () => {
      studioAmbientAudio = !studioAmbientAudio;
      synth.setAmbientScore(studioAmbientAudio, Math.max(0.45, store.getState().settings.musicVolume));
      renderStudioBar();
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
      if (studioRecording?.active) {
        studioRecording.stop();
        return;
      }
      try {
        const shotTag = selectedStudioShotId || 'custom';
        studioRecording = startStudioAVRecording(`night-of-memories-${shotTag}-${Date.now()}`);
        if (studioRecording) {
          showToast(
            `Recording 30 FPS ${studioRecording.mimeType.includes('mp4') ? 'MP4' : 'WebM'} ${
              studioRecording.hasAudio ? '+ Live Game Audio' : '(Video)'
            }...`
          );
          renderStudioBar();
        }
      } catch {
        studioRecording = null;
        showToast('This browser could not start MediaRecorder. Use your device screen recorder instead.');
      }
    });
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
    studioBarEl.querySelector('#stu-aspect')?.addEventListener('change', e => {
      aspectGuide = (e.target as HTMLSelectElement).value as any;
      updateAspectGuide();
    });
    studioBarEl.querySelector('#stu-format')?.addEventListener('change', e => {
      studioFormatPref = (e.target as HTMLSelectElement).value as any;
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
    studioBarEl.querySelector('#stu-back-adv')?.addEventListener('click', () => enterAdventureMode({ resume: true }));
    studioBarEl.querySelector('#stu-exit')?.addEventListener('click', exitToWebsite);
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
          wfEl.textContent = dist <= 3 ? `✨ Arrived: ${target.label}` : `🧭 ${dist}m → ${target.label} (follow golden petals)`;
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
        <span>✨ Cinematic Sequence Playing</span>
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

    if (e.code === 'KeyH') {
      cleanHud = !cleanHud;
      root.classList.toggle('nom-clean-hud', cleanHud);
      if (mode === 'studio') renderStudioBar();
      return;
    }

    if (e.code === 'Escape') {
      e.preventDefault();
      if (activeModal) closeModal();
      else if (activeDialogue) closeDialogue();
      else if (mode === 'studio') exitToWebsite();
      else openModal('pause');
      return;
    }

    if (mode === 'studio') {
      if (e.code === 'Space' && world3d.isCutscenePlaying()) {
        e.preventDefault();
        world3d.setCutscenePaused();
        renderStudioBar();
      } else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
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

  // ---- Mode Entry & Exit API --------------------------------------------------------------
  function enterAdventureMode(options: { resume?: boolean; chapterId?: string } = {}) {
    synth.setAmbientScore(false);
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

  function enterStudioMode(initialShotId?: string) {
    store.load();
    const st = store.getState();
    mode = 'studio';
    if (aspectGuide === 'none') aspectGuide = '16:9';
    root.hidden = false;
    root.classList.remove('nom-cutscene-active');
    closeDialogue();
    closeModal();
    hudEl.hidden = true;
    tutorialEl.hidden = true;
    promptEl.hidden = true;
    touchLayerEl.hidden = true;

    world3d.setVisible(true);
    world3d.syncFromState(st);
    world3d.setStudioMode(true);
    if (studioAmbientAudio) {
      synth.setAmbientScore(true, Math.max(0.45, st.settings.musicVolume));
    }
    if (!detachPointer) {
      detachPointer = world3d.attachPointerListeners(hooks.canvas);
    }
    hooks.setCustomCameraDriver(frameDriver);
    selectedStudioShotId = initialShotId || CINEMATIC_SHOTS[0].id;
    renderStudioBar();
    updateAspectGuide();
    world3d.playPresetShot(selectedStudioShotId, world3d.studioState.speed);
  }

  function exitToWebsite() {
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
    store,
    world3d,
    enterAdventureMode,
    enterStudioMode,
    exitToWebsite,
    dispose() {
      exitToWebsite();
      synth.dispose();
      bus.clear();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('resize', updateAspectGuide);
      root.remove();
    },
  };
}
