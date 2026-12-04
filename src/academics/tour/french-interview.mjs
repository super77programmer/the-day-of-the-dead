/**
 * French reporter interview for the tour stop "Plazuela de las Flores" (#11).
 *
 * B1.1 exchange: 10 lines (5 questions + 5 answers). The visitor chooses one of
 * three replies at every answer, so the interview is playable rather than fixed.
 * French is the spoken/subtitle language; `en` is the English subtitle.
 * Register: polite `vous`. Speakers are the section 5b cast (Sara, Ahmad) and no Arabic.
 *
 * Data only: nothing imports this yet.
 */

export const frenchReporterInterview = Object.freeze({
  id: 'french-reporter-interview',
  stop: 'plazuela',
  stopNumber: 11,
  title: {fr: 'Reportage à la Plazuela de las Flores', en: 'Report from Plazuela de las Flores'},
  level: 'B1.1',
  register: 'vous',
  roles: {reporter: 'Sara', tourist: 'Ahmad'},
  cast: {reporter: 'Sara', tourist: 'Ahmad'},
  castNote: 'Sara is the reporter and Ahmad is the tourist, per TOUR_BRIEF section 5b. No likeness or surname.',
  turns: [
    {
      id: 1,
      role: 'reporter',
      speaker: 'Sara',
      fr: 'Bonjour et bienvenue à la Plazuela de las Flores ! Je suis journaliste pour le journal du quartier, et vous, d’où venez-vous ?',
      en: 'Hello and welcome to Plazuela de las Flores! I am a reporter for the neighbourhood newspaper, and where do you come from?',
    },
    {
      id: 2,
      role: 'tourist',
      speaker: 'Ahmad',
      fr: 'Bonjour ! Je viens d’Égypte, et c’est la première fois que je visite le Mexique.',
      en: 'Hello! I come from Egypt, and this is the first time I have visited Mexico.',
      defaultReply: 0,
      choices: [
        {
          fr: 'Bonjour ! Je viens d’Égypte, et c’est la première fois que je visite le Mexique.',
          en: 'Hello! I come from Egypt, and this is the first time I have visited Mexico.',
        },
        {
          fr: 'Bonjour ! Je viens du Canada, et je suis très content d’être ici pour la fête.',
          en: 'Hello! I come from Canada, and I am very happy to be here for the festival.',
        },
        {
          fr: 'Bonjour ! Je viens d’Espagne, et j’apprends l’espagnol pendant ce voyage.',
          en: 'Hello! I come from Spain, and I am learning Spanish during this trip.',
        },
      ],
    },
    {
      id: 3,
      role: 'reporter',
      speaker: 'Sara',
      fr: 'Pourquoi avez-vous fait ce long voyage pour le Jour des morts ?',
      en: 'Why did you make this long trip for the Day of the Dead?',
    },
    {
      id: 4,
      role: 'tourist',
      speaker: 'Ahmad',
      fr: 'Je voudrais comprendre comment les familles honorent leurs proches, parce que cette tradition me touche beaucoup.',
      en: 'I would like to understand how families honour their loved ones, because this tradition moves me deeply.',
      defaultReply: 0,
      choices: [
        {
          fr: 'Je voudrais comprendre comment les familles honorent leurs proches, parce que cette tradition me touche beaucoup.',
          en: 'I would like to understand how families honour their loved ones, because this tradition moves me deeply.',
        },
        {
          fr: 'Je suis venu pour découvrir les offrandes, les fleurs et la musique, et pour mieux connaître la culture mexicaine.',
          en: 'I came to discover the offerings, the flowers and the music, and to learn more about Mexican culture.',
        },
        {
          fr: 'J’avais envie de voir les autels de près et de parler avec les habitants du quartier.',
          en: 'I wanted to see the altars up close and to talk with the people of the neighbourhood.',
        },
      ],
    },
    {
      id: 5,
      role: 'reporter',
      speaker: 'Sara',
      fr: 'Quelles sont vos premières impressions depuis votre arrivée ?',
      en: 'What are your first impressions since you arrived?',
    },
    {
      id: 6,
      role: 'tourist',
      speaker: 'Ahmad',
      fr: 'Je trouve l’ambiance joyeuse et respectueuse, surtout le soir, quand les familles allument les bougies.',
      en: 'I find the atmosphere joyful and respectful, especially in the evening, when families light the candles.',
      defaultReply: 0,
      choices: [
        {
          fr: 'Je trouve l’ambiance joyeuse et respectueuse, surtout le soir, quand les familles allument les bougies.',
          en: 'I find the atmosphere joyful and respectful, especially in the evening, when families light the candles.',
        },
        {
          fr: 'Les couleurs des fleurs et la lumière des bougies sont magnifiques, et la musique donne envie de danser.',
          en: 'The colours of the flowers and the candlelight are magnificent, and the music makes you want to dance.',
        },
        {
          fr: 'Je suis surpris par la gentillesse des familles, qui expliquent leurs coutumes avec beaucoup de patience.',
          en: 'I am surprised by the kindness of the families, who explain their customs very patiently.',
        },
      ],
    },
    {
      id: 7,
      role: 'reporter',
      speaker: 'Sara',
      fr: 'Avez-vous appris quelque chose d’important pendant cette visite ?',
      en: 'Have you learned something important during this visit?',
    },
    {
      id: 8,
      role: 'tourist',
      speaker: 'Ahmad',
      fr: 'Oui, j’ai compris que cette fête n’est pas Halloween : c’est un moment de mémoire et de partage.',
      en: 'Yes, I understood that this celebration is not Halloween: it is a time of memory and sharing.',
      defaultReply: 0,
      choices: [
        {
          fr: 'Oui, j’ai compris que cette fête n’est pas Halloween : c’est un moment de mémoire et de partage.',
          en: 'Yes, I understood that this celebration is not Halloween: it is a time of memory and sharing.',
        },
        {
          fr: 'Oui, j’ai appris qu’il faut demander la permission avant de photographier les gens et les tombes.',
          en: 'Yes, I learned that you must ask permission before photographing people and graves.',
        },
        {
          fr: 'Oui, chaque famille célèbre à sa manière, donc il faut écouter avant de juger.',
          en: 'Yes, every family celebrates in its own way, so you must listen before judging.',
        },
      ],
    },
    {
      id: 9,
      role: 'reporter',
      speaker: 'Sara',
      fr: 'Merci beaucoup pour votre témoignage, et bon séjour au Mexique !',
      en: 'Thank you very much for your interview, and enjoy your stay in Mexico!',
    },
    {
      id: 10,
      role: 'tourist',
      speaker: 'Ahmad',
      fr: 'Merci à vous pour cet accueil chaleureux, au revoir et bonne continuation !',
      en: 'Thank you for this warm welcome, goodbye and all the best!',
      defaultReply: 0,
      choices: [
        {
          fr: 'Merci à vous pour cet accueil chaleureux, au revoir et bonne continuation !',
          en: 'Thank you for this warm welcome, goodbye and all the best!',
        },
        {
          fr: 'Merci pour l’entretien, au revoir et à bientôt !',
          en: 'Thank you for the interview, goodbye and see you soon!',
        },
        {
          fr: 'C’était un plaisir de parler avec vous, au revoir !',
          en: 'It was a pleasure to talk with you, goodbye!',
        },
      ],
    },
  ],
});
