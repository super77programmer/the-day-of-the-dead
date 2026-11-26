import { ADVENTURE_CLOSING_MESSAGE, CULTURAL_NOTE } from './data.mjs';

/**
 * Context-aware dialogue resolver for all 13 named characters in
 * "Día de los Muertos: The Night of Memories".
 *
 * Returns concise conversational nodes, optional player response choices,
 * optional side-effects (`action`), and optional academic mini-lab triggers.
 */
export function resolveNpcDialogue(npcId, state) {
  const readiness = state.festivalReadiness ?? 0;
  const placedCount = state.placedOfrendaItems?.length ?? 0;
  const collectedOfrendaCount = state.collectedOfrendaItems?.length ?? 0;
  const restoredMemories = state.restoredMemories?.length ?? 0;

  switch (npcId) {
    case 'abuela-elena': {
      if (state.chapter === 'ch10' || (state.rhythmCompleted && state.currentWorld === 'living')) {
        return {
          npcId,
          speaker: 'Abuela Elena',
          role: 'Family Elder & Keeper of the Ofrenda',
          pages: [
            'Mija, look at the courtyard! Every candle is warm, the marigolds shine like morning sun, and the whole street is singing together.',
            'Our grandparents never asked for grand monuments — only that we bake the bread, tell the bicycle stories, and play the old cedar guitar.',
            `"${ADVENTURE_CLOSING_MESSAGE}" Come — let us celebrate what we have built tonight.`,
          ],
          choices: [
            { label: 'Complete the Night of Memories & View Summary', action: 'trigger_finale_summary' },
            { label: 'Stay in the courtyard a little longer', action: 'advance_finale_step' },
          ],
          academicNote: CULTURAL_NOTE,
        };
      }
      if (placedCount >= 6) {
        return {
          npcId,
          speaker: 'Abuela Elena',
          role: 'Family Elder & Keeper of the Ofrenda',
          pages: [
            'All six offerings rest on our family ofrenda! See how the portrait, the pan de muerto, the sugar calaverita, and Abuelo’s guitar pick make one whole story?',
            'Follow the candlelit cemetery walk east to the Memorial Garden. Professor Javier and Guardian Esteban say the Marigold Bridge is awakening!',
          ],
          choices: [
            { label: 'Head to the Bridge of Destiny', action: 'focus_quest:q5_bridge' },
          ],
          academicNote: CULTURAL_NOTE,
        };
      }
      if (!state.flags?.metElena) {
        return {
          npcId,
          speaker: 'Abuela Elena',
          role: 'Family Elder & Keeper of the Ofrenda',
          pages: [
            '¡Bienvenida, mija! You found my embossed invitation on Calle de las Flores. Look at our courtyard altar — the afternoon wind scattered our preparations!',
            'Midnight comes quickly. Six cherished family keepsakes are missing from the ofrenda, and our neighbors need an extra pair of hands across the plaza.',
            'Speak with Festival Organizer Mateo in the main Plaza first, and whenever you find one of our six family offerings, bring it right back to this altar.',
          ],
          choices: [
            { label: 'I’ll help the neighbors and restore our ofrenda!', action: 'meet_elena' },
            { label: 'Where might the six keepsakes be?', action: 'meet_elena_with_clues' },
          ],
          academicNote: CULTURAL_NOTE,
        };
      }
      return {
        npcId,
        speaker: 'Abuela Elena',
        role: 'Family Elder & Keeper of the Ofrenda',
        pages: [
          `You have recovered ${collectedOfrendaCount} of 6 family keepsakes and placed ${placedCount} on the courtyard altar. Town readiness is at ${readiness}%.`,
          'Remember: check the Villa Music Salon, West Hearth Parlor, Rosa’s flowers, Diego’s kitchen, Sofia’s artisan bench, and the Guitarist’s Tomb along the cemetery path.',
        ],
        choices: [
          ...(collectedOfrendaCount > placedCount
            ? [{ label: 'Place my recovered offerings on the altar now', action: 'place_available_ofrenda' }]
            : []),
          { label: 'Show me clues in my Quest Journal', action: 'open_journal' },
        ],
        academicNote: CULTURAL_NOTE,
      };
    }

    case 'mateo': {
      const lanternsDone = (state.litLanternSwitches?.length ?? 0) >= 3;
      return {
        npcId,
        speaker: 'Mateo',
        role: 'Festival Organizer & Persuasive Writer',
        pages: [
          !state.flags?.metMateo
            ? 'Welcome to the Main Plaza! Tonight four community efforts bring our town to 100% Festival Readiness: Rosa’s marigolds, Diego’s bakery, Sofia’s papel picado banners, and the three decorative courtyard lamp switches.'
            : `Look around the plaza — our Festival Readiness is now ${readiness}%! ${lanternsDone ? 'All three courtyard lamp circuits are glowing warmly!' : `We still have ${3 - (state.litLanternSwitches?.length ?? 0)} decorative courtyard lamp switch(es) to flip.`}`,
          'I am also finishing our town’s persuasive Midnight Vigil Poster so newcomers understand why this night is joyful rather than frightening.',
        ],
        choices: [
          { label: 'Got it — I’ll help get the town to 100%!', action: 'meet_mateo' },
          {
            label: state.academicCompleted?.ela
              ? 'Review Persuasive Invitation Poster (ELA ✓)'
              : 'Help write the Persuasive Invitation Poster (ELA)',
            action: 'open_academic:ela',
          },
        ],
        academicNote:
          'ELA Persuasion: Effective community invitations combine a reflective rhetorical question, warm emotional appeal (pathos), checkable UNESCO/historical facts (logos), and rhythmic repetition while addressing misconceptions.',
      };
    }

    case 'rosa': {
      const count = state.collectedFlowerBundles?.length ?? 0;
      const done = state.completedQuests?.includes('q3_flowers');
      if (done) {
        return {
          npcId,
          speaker: 'Rosa',
          role: 'Cempasúchil Flower Seller',
          pages: [
            'Smell that warm citrus-gold breeze! Our Plazuela garlands are laid, and I braided a fresh Cempasúchil Garland for Abuela Elena’s ofrenda.',
            'Did you know the bright orange lutein pigments and natural aromatic terpenes in Tagetes erecta are why families have treasured these blooms for centuries?',
          ],
          choices: [{ label: 'Thank you, Rosa!', action: 'noop' }],
          academicNote:
            'Botanical Chemistry: Mexican marigolds (Tagetes erecta) derive golden color from conjugated carotenoid pigments (lutein esters) and distinct scent from volatile terpenes and α-terthienyl.',
        };
      }
      if (count >= 3) {
        return {
          npcId,
          speaker: 'Rosa',
          role: 'Cempasúchil Flower Seller',
          pages: [
            'All three fresh cempasúchil bundles — and still glistening with evening dew! Let me braid your family’s altar garland right away.',
            'Here is the Braided Cempasúchil Garland for Abuela Elena’s ofrenda, and look — fresh marigold petals now brighten the plaza!',
          ],
          choices: [{ label: 'Receive the Braided Cempasúchil Garland (+25% Readiness)', action: 'complete_q3_flowers' }],
        };
      }
      return {
        npcId,
        speaker: 'Rosa',
        role: 'Cempasúchil Flower Seller',
        pages: [
          `Buenas noches! I need three fresh cempasúchil bundles from around Plazuela de las Flores (${count}/3 collected) so every family altar has bright petals before midnight.`,
          'Look near the west fountain, the garden trellis, and the southern archway — they glow like little suns!',
        ],
        choices: [{ label: 'I’ll gather the three marigold bundles!', action: 'accept_q3_flowers' }],
      };
    }

    case 'diego': {
      const count = state.collectedBakeryItems?.length ?? 0;
      const done = state.completedQuests?.includes('q3_bakery');
      if (done) {
        return {
          npcId,
          speaker: 'Diego',
          role: 'Master Panadero (Baker)',
          pages: [
            'Fresh from the brick oven! Your Artisan Pan de Muerto is tucked safely in your satchel for Abuela Elena’s altar, and warm loaves are out on the plaza tables.',
          ],
          choices: [{ label: 'Smells wonderful, Diego!', action: 'noop' }],
        };
      }
      if (count >= 3) {
        return {
          npcId,
          speaker: 'Diego',
          role: 'Master Panadero (Baker)',
          pages: [
            'Orange blossom essence, warm anise dough, and spiced crystal sugar — perfection! Watch how we lay the crossed dough strips over the crown to honor the circle of life.',
            'Take this warm Artisan Pan de Muerto to Abuela Elena’s ofrenda!',
          ],
          choices: [{ label: 'Receive Warm Pan de Muerto (+25% Readiness)', action: 'complete_q3_bakery' }],
        };
      }
      return {
        npcId,
        speaker: 'Diego',
        role: 'Master Panadero (Baker)',
        pages: [
          `Welcome to the kitchen! My ovens are hot, rapid yeast fermentation is releasing CO₂ bubbles, and I just need three ingredients (${count}/3 collected):`,
          'Two baskets are waiting at the Lantern Market stalls (Orange Blossom Essence and Anise Dough), and the Spiced Crystal Sugar jar sits right on my kitchen counter!',
        ],
        choices: [{ label: 'On my way to gather the ingredients!', action: 'accept_q3_bakery' }],
      };
    }

    case 'sofia': {
      const done = state.completedQuests?.includes('q3_workshop');
      return {
        npcId,
        speaker: 'Sofia',
        role: 'Papel Picado & Print Artisan',
        pages: [
          done
            ? 'Have you seen the Main Plaza? Your custom papel picado banners are fluttering right above the procession!'
            : 'Welcome to Barrio de los Artesanos! Step up to my studio bench to choose a festive color palette, chisel a cutout motif, and verify our 300 PPI / 24-bit RGB & CMYK print specs.',
          'Also check the side workbench nearby — I finished piping a joyful miniature Sugar Calaverita for your family’s ofrenda!',
        ],
        choices: [
          {
            label: done ? 'Redesign Plaza Papel Picado Banners' : 'Open Papel Picado & ICT Print Studio (+25% Readiness)',
            action: 'open_workshop',
          },
        ],
        academicNote:
          'ICT Digital Imaging: A 120×120 mm front print at 300 PPI requires 1417×1417 px. Screens emit additive 24-bit RGB light (8 bits/channel), while paper printing uses subtractive CMYK ink.',
      };
    }

    case 'dr-luna': {
      return {
        npcId,
        speaker: 'Dr. Luna',
        role: 'Anatomy & Festival Chemistry Educator',
        pages: [
          'Look at how folk artists paint smiling calaveras! Instead of fear, they celebrate the living 206-bone skeleton that lets us dance, play guitar, and carry offerings.',
          'Would you like to inspect our interactive Skeletal Anatomy & Festival Chemistry exhibit? We explore hinge, pivot, and ball-and-socket joints, Ca₁₀(PO₄)₆(OH)₂ + collagen bone strength, marigold carotenoids, and copal resin combustion.',
        ],
        choices: [
          {
            label: state.academicCompleted?.science
              ? 'Open Anatomy & Chemistry Exhibit (Completed ✓)'
              : 'Inspect Skeletal Anatomy & Chemistry Exhibit',
            action: 'open_academic:science',
          },
          { label: 'Keep exploring the market', action: 'noop' },
        ],
      };
    }

    case 'luc-journalist': {
      return {
        npcId,
        speaker: 'Luc & Clara',
        role: 'International Cultural Correspondents (FR / DE)',
        pages: [
          'Bonsoir · Guten Abend! We are recording short community stories in polite French ("vous") and German ("Eine Zitrone für Oma") about how families honor loved ones.',
          'Would you share a few words for our international student cultural broadcast?',
        ],
        choices: [
          {
            label: state.academicCompleted?.languages
              ? 'Review French & German Cultural Exchange (✓)'
              : 'Join French & German Cultural Interview',
            action: 'open_academic:languages',
          },
          { label: 'Maybe in a moment', action: 'noop' },
        ],
      };
    }

    case 'prof-javier': {
      const m = state.bridgeMath ?? {};
      const solvedCount = [m.trajectory, m.arch, m.linear].filter(Boolean).length;
      return {
        npcId,
        speaker: 'Professor Javier',
        role: 'Mathematics Mentor',
        pages: [
          placedCount < 6
            ? `Look how the Memorial Garden shimmers! While Abuela Elena’s ofrenda still awaits ${6 - placedCount} offering(s), you can already test our 3D parabolic and linear bridge equations anytime.`
            : `Abuela Elena’s completed ofrenda has awakened the Bridge Threshold! ${solvedCount}/3 mathematical mechanisms are aligned.`,
          'Our Marigold Span follows exact piecewise curves: Quadratic Trajectory y = -0.5(x - 6)² + 4, Central Arch y = -0.5(x - 14)² + 3, and Linear Ascent Ramp y = 0.25x - 3.',
        ],
        choices: [
          { label: 'Open 3D Bridge of Destiny Math Console', action: 'open_math_bridge' },
          ...(m.trajectory && m.arch && m.linear
            ? [{ label: 'Cross the Sky-Bridge to the City of Memories!', action: 'start_bridge_crossing' }]
            : []),
        ],
        academicNote:
          'Piecewise Continuity: Joining y = 0.5x to y = -0.5(x - 6)² + 4 at (4, 2) and y = -0.5(x - 14)² + 3 to y = 0.25x - 3 at (16, 1) ensures smooth, gap-free engineering.',
      };
    }

    case 'esteban': {
      const m = state.bridgeMath ?? {};
      const readyToCross = m.trajectory && m.arch && m.linear;
      return {
        npcId,
        speaker: 'Esteban',
        role: 'Bridge Guardian',
        pages: [
          readyToCross
            ? 'Every arch and linear ramp rings in golden harmony! Leap across the seven glowing marigold platforms to the Destiny Gate — or step straight onto the ceremonial crossing whenever you are ready.'
            : 'Greetings, traveler! Once Professor Javier’s three mathematical bridge mechanisms are aligned, the seven marigold platforms above us lock into place.',
          'Remember: if you ever slip from a platform, my marigold wind lifts you gently right back to your last checkpoint — and Steady Bridge Assist is always available!',
        ],
        choices: [
          ...(readyToCross
            ? [{ label: 'Begin Ceremonial Sky-Bridge Crossing (Chapter 6)', action: 'start_bridge_crossing' }]
            : [{ label: 'Tune the Bridge Equations Now', action: 'open_math_bridge' }]),
          {
            label: state.settings?.platformAssist ? 'Platform Assist is ON' : 'Enable Steady Bridge Assist',
            action: 'toggle_platform_assist',
          },
        ],
      };
    }

    case 'camila': {
      return {
        npcId,
        speaker: 'Camila',
        role: 'City of Memories Guide',
        pages: [
          'Welcome across the Marigold Span to the City of Memories — an artistic celebration of all the songs, recipes, and laughter that families keep alive!',
          'Down Spirit Street you will find the Panadería and Florería on the west, Curator Inés’s Memorial Gallery and Café del Reencuentro on the east, El Mirador overlooking the valley, and Emiliano’s band inside Teatro de los Recuerdos.',
        ],
        choices: [
          { label: 'Explore Spirit Street & Restore the 4 Memories', action: 'meet_camila' },
          { label: 'Return to the Living World Courtyard', action: 'return_to_living_world' },
        ],
        academicNote: CULTURAL_NOTE,
      };
    }

    case 'ines': {
      return {
        npcId,
        speaker: 'Inés',
        role: 'Memorial Gallery Curator',
        pages: [
          `Welcome to the Memorial Gallery! Four precious memories from your family’s story shimmer across our city (${restoredMemories}/4 restored):`,
          '1) Childhood Portrait right here in the Gallery, 2) Heirloom Talavera Bowl in the Panadería across Spirit Street, 3) Acoustic Guitar Echo with Emiliano in the Opera Foyer, and 4) Family Keepsake Letter out on El Mirador overlook!',
        ],
        choices: [
          {
            label: state.restoredMemories?.includes('mem_childhood')
              ? 'Replay Memory I · Childhood Portrait (✓)'
              : 'Inspect Memory I · Childhood Bicycle Portrait',
            action: 'open_memory:mem_childhood',
          },
          { label: 'Thank you, Inés!', action: 'noop' },
        ],
      };
    }

    case 'emiliano': {
      const musicMemoryDone = state.restoredMemories?.includes('mem_music');
      return {
        npcId,
        speaker: 'Emiliano',
        role: 'Skeleton Bandleader & Guitarist',
        pages: [
          restoredMemories < 4
            ? `¡Hola, compadre! Hear how the Teatro de los Recuerdos resonates? You have awakened ${restoredMemories}/4 family memories — and whenever you are ready, step up to the stage for Rhythm of the Dead!`
            : 'All four family memories are shining! My guitars, marimba, and cajón are tuned to 120 BPM — step onto the stage and choose Acoustic Guitar or Festival Percussion!',
          !musicMemoryDone
            ? 'First, listen closely to my four-note courtyard arpeggio (D4 – F#4 – A4 – D5) if you want to unlock your family’s Musical Memory!'
            : 'Your family’s D-major courtyard serenade is ringing through the whole hall!',
        ],
        choices: [
          ...(!musicMemoryDone
            ? [{ label: 'Awaken Memory III · Courtyard Guitar Echo', action: 'open_memory:mem_music' }]
            : []),
          {
            label: state.rhythmCompleted ? 'Encore! Play Rhythm of the Dead Again' : 'Take the Stage: Rhythm of the Dead!',
            action: 'open_rhythm_stage',
          },
        ],
      };
    }

    case 'valentina': {
      return {
        npcId,
        speaker: 'Valentina',
        role: 'Festival Choreographer & Dancer',
        pages: [
          'Every time you hit a beat on stage, our dancers spin wider and the stage spotlights bloom in gold and magenta!',
          'Choose Relaxed, Standard, or Virtuoso difficulty — or turn on One-Button Rhythm Assist so everyone in class can join the finale!',
        ],
        choices: [
          { label: 'Start Rhythm of the Dead Performance!', action: 'open_rhythm_stage' },
          ...(state.rhythmCompleted
            ? [{ label: 'Cross back to Abuela Elena for the Finale (Ch 10)', action: 'start_finale_return' }]
            : []),
        ],
      };
    }

    default:
      return {
        npcId,
        speaker: 'Festival Neighbor',
        role: 'Community Member',
        pages: ['¡Feliz Día de los Muertos! May warm music and bright marigolds guide your evening.'],
        choices: [{ label: 'Thank you!', action: 'noop' }],
      };
  }
}
