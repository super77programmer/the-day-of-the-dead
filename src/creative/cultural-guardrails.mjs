/**
 * Cultural-accuracy and language guardrails for Path of Remembrance copy.
 *
 * Each rule is a small, explainable check. `error` means the copy states something
 * misleading or breaks a standing project rule; `warn` means a human should look
 * (tone, likely mistranslation, a fantasy element presented as fact).
 *
 * The rules describe the project's own editorial line (see
 * reports/creative-boy/STORY-BIBLE.md); they are not a substitute for a
 * community reviewer.
 */

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;
const FICTION_MARKERS = /\b(fantasy|fantastic|imagined|imaginary|fictional|fiction|story|our world|invented|imaginaire|fictif|fictive|erfunden|ausgedacht|fiktiv|fantastisch)\b/i;

export const GUARDRAILS = Object.freeze([
  {
    id: 'arabic-removed',
    severity: 'error',
    test: (text) => ARABIC_SCRIPT.test(text),
    message: 'Arabic script found; the project keeps Arabic removed (English, French and German stay).',
  },
  {
    id: 'not-halloween',
    severity: 'error',
    test: (text) => /mexican\s+halloween|halloween\s+mexicain|mexikanische[snm]?\s+halloween|(same as|version of|equivalent of)\s+halloween/i.test(text),
    message: 'Día de Muertos is not a Mexican Halloween; describe it on its own terms.',
  },
  {
    id: 'remembrance-not-worship',
    severity: 'error',
    test: (text) => /\bworship(?:s|ped|ping)?\s+(?:of\s+)?(?:the\s+)?(?:dead|death|skulls?|skeletons?)\b/i.test(text),
    message: 'Frame the practice as remembrance and welcome, not worship of death.',
  },
  {
    id: 'alebrije-age',
    severity: 'error',
    test: (text) => /(ancient|pre-?hispanic|aztec)\s+alebrijes?|alebrijes?\s+(?:are|is|were)\s+(?:an?\s+)?(ancient|pre-?hispanic|aztec)/i.test(text),
    message: 'Alebrijes are a twentieth-century Mexican folk art (Pedro Linares, 1930s), not an ancient tradition.',
  },
  {
    id: 'alebrije-spirit-guide-as-fact',
    severity: 'warn',
    test: (text) => /alebrijes?\b[^.]{0,60}\bspirit\s+guides?\b/i.test(text) && !FICTION_MARKERS.test(text),
    message: 'Alebrijes as spirit guides comes from fiction; mark it as imagined.',
  },
  {
    id: 'sky-lantern-not-traditional',
    severity: 'error',
    test: (text) => /traditional\s+sky\s+lanterns?|sky\s+lanterns?\s+(?:are|is)\s+(?:an?\s+)?(?:old\s+|ancient\s+)?tradition/i.test(text),
    message: 'Releasing sky lanterns is not a defining Día de Muertos custom; present the rising lanterns as the project’s artistic image.',
  },
  {
    id: 'catrina-is-not-frida',
    severity: 'warn',
    test: (text) => /catrina[^.]{0,50}\bfrida\b|\bfrida\b[^.]{0,50}catrina/i.test(text),
    message: 'La Catrina descends from José Guadalupe Posada’s calavera print and Diego Rivera’s mural; check that the copy does not present her as Frida Kahlo.',
  },
  {
    id: 'french-souci-is-calendula',
    severity: 'warn',
    test: (text) => /\bsoucis?\b/i.test(text) && /(cempas|ofrande|autel|morts)/i.test(text),
    message: 'French “souci” is Calendula. Use “cempasúchil” or “rose d’Inde / tagète” for Tagetes erecta.',
  },
  {
    id: 'german-ringelblume-is-calendula',
    severity: 'warn',
    test: (text) => /\bringelblumen?\b/i.test(text),
    message: 'German “Ringelblume” is Calendula. Use “Cempasúchil” or “Studentenblume (Tagetes)”.',
  },
  {
    id: 'horror-tone',
    severity: 'warn',
    test: (text) => /\b(spooky|creepy|scary|haunted|ghoulish|gruesome|terrifying)\b/i.test(text),
    message: 'Horror vocabulary clashes with a celebration of remembrance; prefer warm, respectful words.',
  },
  {
    id: 'spanish-known-typos',
    severity: 'warn',
    test: (text) => /\bsígelos\b|\bsigelos\b|\blos\s+calaveras\b|\bcempasuchil\b/i.test(text),
    message: 'Known Spanish slips: “síguelos”, “las calaveras” (feminine), “cempasúchil” (accent).',
  },
]);

/** Run every guardrail on one string (URLs are ignored). Returns [{id, severity, message}]. */
export function checkCopy(text) {
  const value = String(text ?? '').replace(/https?:\/\/\S+/g, ' ');
  return GUARDRAILS.filter((rule) => rule.test(value)).map(({id, severity, message}) => ({id, severity, message}));
}

/** Walk any nested object/array and lint every string leaf. Returns [{path, id, severity, message}]. */
export function checkTree(tree, path = '') {
  const findings = [];
  const visit = (value, at) => {
    if (typeof value === 'string') {
      for (const finding of checkCopy(value)) findings.push({path: at, ...finding});
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, `${at}[${i}]`));
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) visit(item, at ? `${at}.${key}` : key);
    }
  };
  visit(tree, path);
  return findings;
}

/**
 * Light language-purity heuristic: count common English function words in a
 * string that should be French or German. A translated line should have none
 * or almost none.
 */
const ENGLISH_FUNCTION_WORDS = /\b(the|and|with|of|you|your|this|that|is|are|here|where|from|into)\b/gi;
export function englishLeakage(text) {
  return (String(text ?? '').match(ENGLISH_FUNCTION_WORDS) ?? []).length;
}
