/**
 * tx3 lane · HUD / RADIO / AUDIO / MENUS — interface labels.
 *
 * The taxi game ships English labels with optional French and German sets
 * (French and German labels are allowed for this project; no Arabic is used
 * anywhere in the lane — a lane test asserts that). Passenger names, street
 * names and radio station names are proper nouns and stay in their own form.
 */

export type TaxiLanguage = 'en' | 'fr' | 'de';

export interface TaxiLabels {
  readonly languageName: string;
  // Start screen
  readonly title: string;
  readonly subtitle: string;
  readonly startShift: string;
  readonly controlsHeading: string;
  readonly controls: readonly { keys: string; what: string }[];
  readonly languageHeading: string;
  // HUD
  readonly money: string;
  readonly speed: string;
  readonly speedUnit: string;
  readonly fareTimer: string;
  readonly destination: string;
  readonly passenger: string;
  readonly pickup: string;
  readonly dropoff: string;
  readonly noFare: string;
  readonly tip: string;
  readonly fareReward: string;
  readonly distanceAway: string;
  // Radio
  readonly radio: string;
  readonly nowPlaying: string;
  readonly volume: string;
  readonly volumeUp: string;
  readonly volumeDown: string;
  readonly stationPrev: string;
  readonly stationNext: string;
  readonly radioOn: string;
  readonly radioOff: string;
  readonly chatterHost: string;
  readonly chatterNews: string;
  // Pause menu
  readonly pauseTitle: string;
  readonly resume: string;
  readonly restartShift: string;
  readonly quitToTitle: string;
  // Game over + summary
  readonly shiftComplete: string;
  readonly shiftFired: string;
  readonly shiftWrecked: string;
  readonly summaryTitle: string;
  readonly faresDelivered: string;
  readonly faresLost: string;
  readonly tipsEarned: string;
  readonly totalEarned: string;
  readonly bestTip: string;
  readonly distanceTravelled: string;
  readonly shiftTime: string;
  readonly playAgain: string;
  // Toasts
  readonly toastTip: string;
  readonly toastFare: string;
  readonly toastLate: string;
}

const EN: TaxiLabels = {
  languageName: 'English',
  title: 'Marigold Lanes · Night Shift',
  subtitle: 'The calle lanes glow after dark. Drive, collect the alebrije fares, and bring them home before the candles burn out.',
  startShift: 'Start shift',
  controlsHeading: 'At the wheel',
  controls: [
    { keys: 'W ↑ · S ↓', what: 'Accelerate and brake' },
    { keys: 'A D · ← →', what: 'Steer' },
    { keys: 'Space', what: 'Handbrake' },
    { keys: 'H', what: 'Horn' },
    { keys: 'R', what: 'Next radio station' },
    { keys: 'Esc', what: 'Pause' },
  ],
  languageHeading: 'Language',
  money: 'Money',
  speed: 'Speed',
  speedUnit: 'km/h',
  fareTimer: 'Fare timer',
  destination: 'Destination',
  passenger: 'Fare',
  pickup: 'Pick up',
  dropoff: 'Drop off',
  noFare: 'Cruising · waiting for a fare',
  tip: 'Tip',
  fareReward: 'Fare',
  distanceAway: 'away',
  radio: 'Radio',
  nowPlaying: 'Now playing',
  volume: 'Volume',
  volumeUp: 'Louder',
  volumeDown: 'Quieter',
  stationPrev: 'Previous station',
  stationNext: 'Next station',
  radioOn: 'Radio on',
  radioOff: 'Radio off',
  chatterHost: 'Host',
  chatterNews: 'News',
  pauseTitle: 'Paused',
  resume: 'Resume shift',
  restartShift: 'Restart shift',
  quitToTitle: 'Quit to title',
  shiftComplete: 'Shift complete',
  shiftFired: 'Shift over · fares left waiting',
  shiftWrecked: 'Shift over · taxi wrecked',
  summaryTitle: 'Night summary',
  faresDelivered: 'Fares delivered',
  faresLost: 'Fares lost',
  tipsEarned: 'Tips earned',
  totalEarned: 'Total earned',
  bestTip: 'Best tip',
  distanceTravelled: 'Distance driven',
  shiftTime: 'Shift time',
  playAgain: 'Drive again',
  toastTip: 'Tip',
  toastFare: 'Fare',
  toastLate: 'Too late',
};

const FR: TaxiLabels = {
  ...EN,
  languageName: 'Français',
  title: 'Allées des Soucis · Service de nuit',
  subtitle: 'Les ruelles aux soucis brillent après la tombée du jour. Conduisez, récupérez les passants alebrijes et ramenez-les chez eux avant que les bougies ne s’éteignent.',
  startShift: 'Commencer le service',
  controlsHeading: 'Au volant',
  controls: [
    { keys: 'W ↑ · S ↓', what: 'Accélérer et freiner' },
    { keys: 'A D · ← →', what: 'Diriger' },
    { keys: 'Espace', what: 'Frein à main' },
    { keys: 'H', what: 'Klaxon' },
    { keys: 'R', what: 'Station de radio suivante' },
    { keys: 'Échap', what: 'Pause' },
  ],
  languageHeading: 'Langue',
  money: 'Argent',
  speed: 'Vitesse',
  speedUnit: 'km/h',
  fareTimer: 'Minuteur de course',
  destination: 'Destination',
  passenger: 'Course',
  pickup: 'Prise en charge',
  dropoff: 'Dépose',
  noFare: 'En route · en attente d’une course',
  tip: 'Pourboire',
  fareReward: 'Course',
  distanceAway: 'de distance',
  radio: 'Radio',
  nowPlaying: 'À l’antenne',
  volume: 'Volume',
  volumeUp: 'Plus fort',
  volumeDown: 'Moins fort',
  stationPrev: 'Station précédente',
  stationNext: 'Station suivante',
  radioOn: 'Radio allumée',
  radioOff: 'Radio éteinte',
  chatterHost: 'Animateur',
  chatterNews: 'Infos',
  pauseTitle: 'En pause',
  resume: 'Reprendre le service',
  restartShift: 'Recommencer le service',
  quitToTitle: 'Quitter vers le titre',
  shiftComplete: 'Service terminé',
  shiftFired: 'Service terminé · des courses attendaient',
  shiftWrecked: 'Service terminé · taxi accidenté',
  summaryTitle: 'Bilan de la nuit',
  faresDelivered: 'Courses livrées',
  faresLost: 'Courses perdues',
  tipsEarned: 'Pourboires gagnés',
  totalEarned: 'Total gagné',
  bestTip: 'Meilleur pourboire',
  distanceTravelled: 'Distance parcourue',
  shiftTime: 'Durée du service',
  playAgain: 'Rouler encore',
  toastTip: 'Pourboire',
  toastFare: 'Course',
  toastLate: 'Trop tard',
};

const DE: TaxiLabels = {
  ...EN,
  languageName: 'Deutsch',
  title: 'Ringelblumen-Gassen · Nachtschicht',
  subtitle: 'Die Gassen voller Ringelblumen leuchten nach Einbruch der Dunkelheit. Fahre, hole die Alebrije-Fahrgäste ein und bringe sie nach Hause, bevor die Kerzen erlöschen.',
  startShift: 'Schicht starten',
  controlsHeading: 'Am Steuer',
  controls: [
    { keys: 'W ↑ · S ↓', what: 'Beschleunigen und bremsen' },
    { keys: 'A D · ← →', what: 'Lenken' },
    { keys: 'Leertaste', what: 'Handbremse' },
    { keys: 'H', what: 'Hupe' },
    { keys: 'R', what: 'Nächster Radiosender' },
    { keys: 'Esc', what: 'Pause' },
  ],
  languageHeading: 'Sprache',
  money: 'Geld',
  speed: 'Tempo',
  speedUnit: 'km/h',
  fareTimer: 'Fahrt-Timer',
  destination: 'Ziel',
  passenger: 'Fahrt',
  pickup: 'Abholung',
  dropoff: 'Zielort',
  noFare: 'Unterwegs · warte auf eine Fahrt',
  tip: 'Trinkgeld',
  fareReward: 'Fahrt',
  distanceAway: 'entfernt',
  radio: 'Radio',
  nowPlaying: 'Jetzt läuft',
  volume: 'Lautstärke',
  volumeUp: 'Lauter',
  volumeDown: 'Leiser',
  stationPrev: 'Vorheriger Sender',
  stationNext: 'Nächster Sender',
  radioOn: 'Radio an',
  radioOff: 'Radio aus',
  chatterHost: 'Moderation',
  chatterNews: 'Nachrichten',
  pauseTitle: 'Pausiert',
  resume: 'Schicht fortsetzen',
  restartShift: 'Schicht neu starten',
  quitToTitle: 'Zurück zum Titel',
  shiftComplete: 'Schicht beendet',
  shiftFired: 'Schicht beendet · Fahrgäste warteten vergeblich',
  shiftWrecked: 'Schicht beendet · Taxi zerstört',
  summaryTitle: 'Nachtbilanz',
  faresDelivered: 'Fahrten abgeschlossen',
  faresLost: 'Fahrten verpasst',
  tipsEarned: 'Trinkgeld verdient',
  totalEarned: 'Gesamt verdient',
  bestTip: 'Bestes Trinkgeld',
  distanceTravelled: 'Gefahrene Strecke',
  shiftTime: 'Schichtdauer',
  playAgain: 'Noch einmal fahren',
  toastTip: 'Trinkgeld',
  toastFare: 'Fahrt',
  toastLate: 'Zu spät',
};

const ALL: Record<TaxiLanguage, TaxiLabels> = { en: EN, fr: FR, de: DE };

export function getTaxiLabels(language: TaxiLanguage): TaxiLabels {
  return ALL[language] ?? EN;
}

/** Ordered list for the language segmented control. */
export const TAXI_LANGUAGES: readonly TaxiLanguage[] = ['en', 'fr', 'de'];

/**
 * Every label string, flattened — used by the lane tests to assert coverage
 * and to prove no Arabic script is present anywhere in the UI text.
 */
export function allTaxiLabelStrings(): string[] {
  const out: string[] = [];
  for (const language of TAXI_LANGUAGES) {
    const labels = getTaxiLabels(language);
    for (const [key, value] of Object.entries(labels)) {
      if (typeof value === 'string') out.push(value);
      else if (Array.isArray(value)) {
        for (const row of value as { keys: string; what: string }[]) out.push(row.keys, row.what);
      }
    }
  }
  return out;
}
