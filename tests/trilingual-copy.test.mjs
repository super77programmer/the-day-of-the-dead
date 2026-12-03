import test from 'node:test';
import assert from 'node:assert/strict';
import interviews from '../src/language-interviews.json' with {type:'json'};
import {ACADEMIC_LAB_DATA} from '../src/adventure/data.mjs';

/**
 * Trilingual copy contract (EN / FR / DE).
 *
 * The project's keyed multilingual copy lives in two places:
 *   1. `src/language-interviews.json` — French and German interview blocks whose
 *      every entry also carries its English translation.
 *   2. `ACADEMIC_LAB_DATA.languages` — the cultural-exchange dialogue cards whose
 *      lines pair the native language (French or German) with English.
 *
 * A key added to one language must exist in all three: the two native blocks stay
 * key-identical, and every slot keeps its English counterpart.
 */

const BLOCK_KEYS = ['language', 'locale', 'questions', 'reporter', 'title', 'tourist', 'turns', 'voices'];
const TURN_KEYS = ['role', 'text', 'translation'];
const QUESTION_KEYS = ['choices', 'correct', 'question'];

test('every interview copy key exists in French, German and English', () => {
  for (const lang of ['fr', 'de']) {
    const block = interviews[lang];
    assert.deepEqual(Object.keys(block).sort(), BLOCK_KEYS, `${lang} block exposes every key`);
    assert.ok(block.title.trim().length, `${lang} title`);
    assert.ok(block.reporter.trim().length, `${lang} reporter name`);
    assert.ok(block.tourist.trim().length, `${lang} tourist name`);
    assert.ok(block.language.trim().length, `${lang} language label`);
    assert.ok(block.locale.trim().length, `${lang} locale`);
    assert.deepEqual(Object.keys(block.voices).sort(), ['reporter', 'tourist'], `${lang} voices keyed by role`);

    assert.equal(block.turns.length, 8, `${lang} turn count`);
    for (const [i, turn] of block.turns.entries()) {
      assert.deepEqual(Object.keys(turn).sort(), TURN_KEYS, `${lang} turn ${i} has role/text/translation`);
      assert.ok(['reporter', 'tourist'].includes(turn.role), `${lang} turn ${i} role`);
      // Native language line (FR or DE).
      assert.ok(turn.text.trim().length > 25, `${lang} turn ${i} native text`);
      // English counterpart — the third language of the set.
      assert.ok(turn.translation.trim().length > 15, `${lang} turn ${i} English translation`);
    }

    assert.equal(block.questions.length, 3, `${lang} question count`);
    for (const [i, question] of block.questions.entries()) {
      assert.deepEqual(Object.keys(question).sort(), QUESTION_KEYS, `${lang} question ${i} has question/choices/correct`);
      assert.ok(question.question.trim().length, `${lang} question ${i} text`);
      assert.equal(question.choices.length, 3, `${lang} question ${i} choice count`);
      for (const [j, choice] of question.choices.entries()) {
        assert.ok(String(choice).trim().length, `${lang} question ${i} choice ${j}`);
      }
      assert.ok(Number.isInteger(question.correct) && question.correct >= 0 && question.correct < question.choices.length, `${lang} question ${i} correct index`);
    }
  }

  // Key parity between the French and German blocks: same roles in the same
  // order, same number of questions, same voice slots.
  assert.deepEqual(interviews.fr.turns.map((turn) => turn.role), interviews.de.turns.map((turn) => turn.role), 'turn roles match across languages');
  assert.equal(interviews.fr.questions.length, interviews.de.questions.length, 'question count matches across languages');
  assert.deepEqual(Object.keys(interviews.fr.voices).sort(), Object.keys(interviews.de.voices).sort(), 'voice keys match across languages');
});

test('every cultural-exchange line carries French or German plus English', () => {
  const languages = ACADEMIC_LAB_DATA.languages;
  assert.deepEqual(Object.keys(languages).sort(), ['checkQuestion', 'french', 'german', 'title'], 'all language keys exist');
  assert.ok(languages.title.trim().length, 'exchange title');

  for (const [lang, nativeKey] of [['french', 'fr'], ['german', 'de']]) {
    const card = languages[lang];
    assert.ok(card.heading.trim().length, `${lang} heading`);
    assert.ok(Array.isArray(card.lines) && card.lines.length > 0, `${lang} lines`);
    for (const [i, line] of card.lines.entries()) {
      assert.deepEqual(Object.keys(line).sort(), ['en', nativeKey, 'speaker'].sort(), `${lang} line ${i} has speaker, ${nativeKey} and en`);
      assert.ok(line.speaker.trim().length, `${lang} line ${i} speaker`);
      assert.ok(String(line[nativeKey]).trim().length, `${lang} line ${i} native text`);
      assert.ok(String(line.en).trim().length, `${lang} line ${i} English text`);
    }
  }

  const check = languages.checkQuestion;
  assert.ok(check.prompt.trim().length, 'check prompt');
  assert.ok(Array.isArray(check.options) && check.options.length >= 2, 'check options');
  for (const option of check.options) {
    assert.deepEqual(Object.keys(option).sort(), ['correct', 'id', 'label'], 'check option keys');
    assert.ok(option.label.trim().length, 'check option label');
  }
  assert.equal(check.options.filter((option) => option.correct === true).length, 1, 'exactly one correct option');
});
