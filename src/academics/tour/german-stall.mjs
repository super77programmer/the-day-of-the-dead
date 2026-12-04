/**
 * German lantern-stall dialogue for tour stop #14 "The lantern market".
 *
 * A2/B1, simple present tense, short sentences, polite `du`. Speakers are the
 * section 5b cast: Sara (reporter running the stall) and Ahmad (tourist).
 * German is the spoken/subtitle language; `en` is the English subtitle.
 * Data only: nothing imports this yet.
 */

export const germanStallDialogue = Object.freeze({
  id: 'german-lantern-stall',
  stop: 'market',
  stopNumber: 14,
  title: {de: 'Am Lampionstand', en: 'At the lantern stall'},
  level: 'A2/B1',
  register: 'du',
  cast: {stallkeeper: 'Sara', tourist: 'Ahmad'},
  castNote: 'Sara is the reporter/stall keeper and Ahmad is the tourist, per TOUR_BRIEF section 5b. No likeness or surname.',
  turns: [
    {
      id: 1,
      role: 'stallkeeper',
      speaker: 'Sara',
      de: 'Guten Abend! Möchtest du eine Laterne kaufen?',
      en: 'Good evening! Would you like to buy a lantern?',
    },
    {
      id: 2,
      role: 'tourist',
      speaker: 'Ahmad',
      de: 'Guten Abend! Ja, bitte. Wie viel kostet diese orange Laterne?',
      en: 'Good evening! Yes, please. How much does this orange lantern cost?',
    },
    {
      id: 3,
      role: 'stallkeeper',
      speaker: 'Sara',
      de: 'Sie kostet fünfzig Pesos. Sie ist aus Papier und hat eine kleine Kerze.',
      en: 'It costs fifty pesos. It is made of paper and has a small candle.',
    },
    {
      id: 4,
      role: 'tourist',
      speaker: 'Ahmad',
      de: 'Das ist günstig. Warum verkaufst du heute so viele Laternen?',
      en: 'That is cheap. Why are you selling so many lanterns today?',
    },
    {
      id: 5,
      role: 'stallkeeper',
      speaker: 'Sara',
      de: 'Heute ist der Tag der Toten. Die Menschen stellen die Laternen an die Gräber und an die Altäre.',
      en: 'Today is the Day of the Dead. People put the lanterns at the graves and on the altars.',
    },
    {
      id: 6,
      role: 'tourist',
      speaker: 'Ahmad',
      de: 'Das ist schön. Ich nehme zwei Laternen, bitte. Eine für mich und eine für meine Familie.',
      en: 'That is lovely. I will take two lanterns, please. One for me and one for my family.',
    },
    {
      id: 7,
      role: 'stallkeeper',
      speaker: 'Sara',
      de: 'Gern. Möchtest du auch eine Kerze dazu?',
      en: 'Gladly. Would you also like a candle with them?',
    },
    {
      id: 8,
      role: 'tourist',
      speaker: 'Ahmad',
      de: 'Ja, gern. Vielen Dank und ein schönes Fest!',
      en: 'Yes, please. Thank you very much and a happy festival!',
    },
    {
      id: 9,
      role: 'stallkeeper',
      speaker: 'Sara',
      de: 'Danke, dir auch! Geh vorsichtig mit dem Feuer um.',
      en: 'Thank you, you too! Be careful with the fire.',
    },
  ],
});
