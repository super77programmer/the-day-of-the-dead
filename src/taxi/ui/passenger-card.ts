/**
 * The passenger card.
 *
 * When somebody gets in, the card shows who they are, where they are going, the fare that
 * was quoted, and one arithmetic question about that fare. The question is real arithmetic on
 * the real quoted price - change from a note, a number of ten-peso coins, a ten percent tip,
 * or two fares on one trip - so the answer can be checked by one subtraction or one division
 * and the working can be shown when the first attempt is wrong.
 *
 * The portrait is drawn here, in code, from four small original motifs. No photograph, no
 * downloaded artwork and no real person's likeness is used.
 */

import { clearChildren, makeElement, setAttribute, setClass, setText } from './dom';
import { buildMathPrompt, checkAnswer } from './state';
import type { TaxiPassenger, TaxiPrompt } from './state';

export interface PassengerCardOptions {
  /** Document used to build the card. */
  doc: Document;
  /** Move the keyboard into the answer box when a new passenger gets in. */
  autofocus?: boolean;
  /** Called with the result of every check. */
  onAnswer?: (result: {
    correct: boolean;
    value: number | null;
    prompt: TaxiPrompt;
    passenger: TaxiPassenger;
  }) => void;
}

export interface PassengerCardHandle {
  element: HTMLElement;
  /** Show a passenger, or clear the card with null. */
  update(passenger: TaxiPassenger | null): void;
  /** The question currently on the card. */
  readonly prompt: TaxiPrompt | null;
  /** The passenger currently on the card. */
  readonly passenger: TaxiPassenger | null;
  dispose(): void;
}

let portraitSerial = 0;

/**
 * Draw one of four original motifs as inline SVG.
 *
 * The hue comes from the passenger so two cards on screen never look identical, and the
 * shapes are simple enough to stay crisp at 64 pixels.
 */
function portraitSvg(motif: TaxiPassenger['motif'], hue: number): string {
  const h = ((Math.round(hue) % 360) + 360) % 360;
  const accent = `hsl(${h} 74% 62%)`;
  const deep = `hsl(${h} 58% 38%)`;
  const pale = `hsl(${h} 82% 78%)`;
  const id = `tx-portrait-${(portraitSerial += 1)}`;
  const head = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><radialGradient id="${id}" cx="50%" cy="38%" r="62%"><stop offset="0" stop-color="${pale}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs><circle cx="32" cy="32" r="31" fill="#1b1425"/><circle cx="32" cy="32" r="31" fill="none" stroke="${accent}" stroke-opacity=".55" stroke-width="1.5"/>`;
  const tail = '</svg>';
  switch (motif) {
    case 'basket':
      return `${head}<path d="M16 30h32l-4 20H20z" fill="${deep}"/><path d="M18 30h28v-4H18z" fill="${accent}"/><path d="M22 26c0-7 20-7 20 0" fill="none" stroke="${accent}" stroke-width="2.4"/><circle cx="26" cy="27" r="3.4" fill="${pale}"/><circle cx="33" cy="26" r="3" fill="${accent}"/><circle cx="39" cy="27" r="3.4" fill="${pale}"/>${tail}`;
    case 'umbrella':
      return `${head}<g fill="${accent}">${Array.from({ length: 12 }, (_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x = 32 + Math.sin(angle) * 17;
        const y = 32 - Math.cos(angle) * 17;
        return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.6" ry="8" transform="rotate(${(i * 30).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }).join('')}</g><circle cx="32" cy="32" r="7" fill="url(#${id})"/>${tail}`;
    case 'letters':
      return `${head}<rect x="13" y="21" width="38" height="24" rx="3" fill="${deep}"/><path d="M13 23l19 15 19-15" fill="none" stroke="${accent}" stroke-width="2.4"/><circle cx="32" cy="40" r="4.6" fill="${accent}"/><path d="M32 15c-4 0-7 2.6-7 5.6 0 2.4 2 4 4 5.2V30h6v-4.2c2-1.2 4-2.8 4-5.2C39 17.6 36 15 32 15z" fill="${pale}"/>${tail}`;
    case 'lantern':
    default:
      return `${head}<path d="M32 5c1.4 0 2.5 1.1 2.5 2.5V11h-5V7.5C29.5 6.1 30.6 5 32 5z" fill="${deep}"/><path d="M18 13h28l-2.5 6h-23z" fill="${accent}"/><path d="M22 19h20c1.8 6 2.6 12 2.6 16.5S41.6 48 32 48s-12.6-7-12.6-12.5S20.2 25 22 19z" fill="url(#${id})"/><path d="M25 22c-.9 5.5-1.3 11-1.3 14.5M32 20.5V47M39 22c.9 5.5 1.3 11 1.3 14.5" fill="none" stroke="${deep}" stroke-opacity=".55" stroke-width="1.4"/><ellipse cx="32" cy="33" rx="4.6" ry="6" fill="${pale}" fill-opacity=".92"/>${tail}`;
  }
}

export function createPassengerCard(options: PassengerCardOptions): PassengerCardHandle {
  const { doc } = options;

  const element = makeElement(doc, 'article', 'tx-panel tx-card');
  element.setAttribute('aria-label', 'Passenger card');
  element.hidden = true;

  const portrait = makeElement(doc, 'div', 'tx-card-portrait');
  portrait.setAttribute('aria-hidden', 'true');

  const main = makeElement(doc, 'div', 'tx-card-main');

  const head = makeElement(doc, 'header', 'tx-card-head');
  const name = makeElement(doc, 'h2', 'tx-card-name');
  const destination = makeElement(doc, 'p', 'tx-card-dest');
  const note = makeElement(doc, 'p', 'tx-card-note');
  head.append(name, destination, note);

  const form = makeElement<HTMLFormElement>(doc, 'form', 'tx-prompt');
  form.noValidate = true;
  const question = makeElement(doc, 'p', 'tx-prompt-question');
  question.id = 'tx-prompt-question';

  const row = makeElement(doc, 'div', 'tx-prompt-row');
  const label = makeElement<HTMLLabelElement>(doc, 'label', 'tx-sr-only', 'Your answer');
  label.htmlFor = 'tx-prompt-answer';
  const input = makeElement<HTMLInputElement>(doc, 'input', 'tx-prompt-input');
  input.id = 'tx-prompt-answer';
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.spellcheck = false;
  const inputUnit = makeElement(doc, 'span', 'tx-prompt-unit', 'MXN');
  const check = makeElement<HTMLButtonElement>(doc, 'button', 'tx-btn tx-prompt-check', 'Check');
  check.type = 'submit';
  row.append(label, input, inputUnit, check);

  const feedback = makeElement(doc, 'p', 'tx-prompt-feedback');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  form.append(question, row, feedback);
  main.append(head, form);
  element.append(portrait, main);

  let passenger: TaxiPassenger | null = null;
  let prompt: TaxiPrompt | null = null;

  const onSubmit = (event: Event) => {
    event.preventDefault();
    if (!prompt || !passenger) return;
    const result = checkAnswer(prompt, input.value);
    if (result.correct) {
      setClass(element, 'is-correct', true);
      setText(feedback, `Correct — ${prompt.answer} ${prompt.unit === 'coins' ? 'coins' : 'pesos'}. ${prompt.worked}.`);
      setAttribute(feedback, 'data-state', 'correct');
      input.readOnly = true;
      setText(check, 'Checked');
      check.disabled = true;
    } else if (result.value === null) {
      setAttribute(feedback, 'data-state', 'empty');
      setText(feedback, 'Type a number of pesos first.');
    } else {
      setAttribute(feedback, 'data-state', 'wrong');
      setText(feedback, `Not yet. ${prompt.worked}.`);
    }
    options.onAnswer?.({ correct: result.correct, value: result.value, prompt, passenger });
  };

  form.addEventListener('submit', onSubmit);

  const handle: PassengerCardHandle = {
    element,
    update(next: TaxiPassenger | null) {
      const changed = next?.id !== passenger?.id;
      // The card is pushed a new state every frame while the taxi drives. Redrawing the
      // portrait and rebuilding the question on every one of those frames would be wasted
      // work, so the card only redraws when the passenger or the quoted fare really changed.
      const requoted = next?.estimate !== passenger?.estimate;
      passenger = next;
      if (!changed && !requoted) return;
      prompt = next ? buildMathPrompt(next) : null;
      if (!next || !prompt) {
        element.hidden = true;
        clearChildren(portrait);
        return;
      }
      element.hidden = false;
      portrait.innerHTML = portraitSvg(next.motif, next.hue);
      setText(name, next.name);
      setText(destination, `To ${next.destination}`);
      setText(note, next.note ?? `Quoted fare ${next.estimate} pesos`);
      setText(question, prompt.question);
      setText(inputUnit, prompt.unit === 'coins' ? 'coins' : 'pesos');
      setText(feedback, '');
      setAttribute(feedback, 'data-state', '');
      input.value = '';
      input.readOnly = false;
      setText(check, 'Check');
      check.disabled = false;
      setClass(element, 'is-correct', false);
      if (changed && options.autofocus !== false) {
        // One deliberate focus move when a new passenger is named.
        try {
          input.focus({ preventScroll: true });
        } catch {
          input.focus();
        }
      }
    },
    get prompt() {
      return prompt;
    },
    get passenger() {
      return passenger;
    },
    dispose() {
      form.removeEventListener('submit', onSubmit);
      element.remove();
    },
  };

  return handle;
}
