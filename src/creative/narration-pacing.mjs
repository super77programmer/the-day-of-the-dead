/**
 * Narration pacing for the Path of Remembrance.
 *
 * Two reading modes:
 *  - caption: on-screen text read silently while the guided tour holds at a stop.
 *    Measured in characters per second (subtitle practice for a school audience).
 *  - spoken: a presenter or voice-over reading the longer narration aloud.
 *    Measured in words per minute; German runs slower because of longer compounds.
 *
 * Pure functions, no DOM, so they are testable headless.
 */

export const CAPTION_CHARS_PER_SECOND = 15;
export const SPOKEN_WORDS_PER_MINUTE = Object.freeze({en: 150, fr: 150, de: 130});
export const LANGUAGES = Object.freeze(['en', 'fr', 'de']);

/** Story drawer hold used by tour-playback.mjs (`storyMs` default, 25 s). */
export const STORY_WINDOW_SECONDS = 25;
/** Breath added after a caption so it does not vanish mid-read. */
export const CAPTION_BREATH_SECONDS = 0.6;

export function wordCount(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function captionSeconds(text) {
  return [...String(text ?? '').trim()].length / CAPTION_CHARS_PER_SECOND + CAPTION_BREATH_SECONDS;
}

export function spokenSeconds(text, lang = 'en') {
  const wpm = SPOKEN_WORDS_PER_MINUTE[lang] ?? SPOKEN_WORDS_PER_MINUTE.en;
  return (wordCount(text) / wpm) * 60;
}

/** Longest caption reading time across all languages for one entry. */
export function captionSecondsAllLanguages(caption) {
  return Math.max(...LANGUAGES.map((lang) => captionSeconds(caption?.[lang])));
}

/** Longest spoken narration time across all languages for one entry. */
export function spokenSecondsAllLanguages(narration) {
  return Math.max(...LANGUAGES.map((lang) => spokenSeconds(narration?.[lang], lang)));
}

/**
 * Compare each script entry against the hold time the tour actually gives it.
 * `dwellMsById` maps stop id -> milliseconds (for example main.ts `stopDwellMs`).
 * Returns one row per entry with slack (positive = time to spare).
 */
export function pacingReport(entries, dwellMsById, fallbackMs = 4500) {
  return entries.map((entry) => {
    const dwellSeconds = (dwellMsById[entry.id] ?? fallbackMs) / 1000;
    const caption = captionSecondsAllLanguages(entry.caption);
    const spoken = spokenSecondsAllLanguages(entry.narration);
    return {
      id: entry.id,
      dwellSeconds,
      captionSeconds: Number(caption.toFixed(2)),
      captionSlack: Number((dwellSeconds - caption).toFixed(2)),
      spokenSeconds: Number(spoken.toFixed(2)),
      spokenSlack: Number((STORY_WINDOW_SECONDS - spoken).toFixed(2)),
    };
  });
}

/** Total spoken narration time for a full read-through in one language. */
export function totalSpokenSeconds(entries, lang = 'en') {
  return entries.reduce((sum, entry) => sum + spokenSeconds(entry.narration?.[lang], lang), 0);
}
