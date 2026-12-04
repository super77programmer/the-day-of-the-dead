/**
 * The bilingual lettering copy, in one place.
 *
 * The spatial signs in the town and the tour layer that talks about them
 * used to carry the same sentences in two files, and nothing stopped them
 * from drifting apart. This module is the copy: the world renders it, and the
 * tour reads the same lines for the place it is at, so what the visitor
 * reads on the sign and what the tour says can never disagree.
 *
 * No Three.js and no DOM: the copy is plain data.
 */

/** The English and Spanish line for each sign, keyed by the sign's id. */
export const LETTERING_COPY = {
  'street': { english: 'Welcome to the\nDay of the Dead.', spanish: 'Bienvenidos al\nDía de Muertos.' },
  'home': { english: 'A place at the table.', spanish: 'Un lugar en la mesa.' },
  'family': { english: 'There is room for everyone.', spanish: 'Aquí cabemos todos.' },
  'playroom': { english: 'Small joys, shared.', spanish: 'Pequeñas alegrías.' },
  'celebration': { english: 'Share the evening.', spanish: 'Compartamos la noche.' },
  'plazuela': { english: 'The life of the square.', spanish: 'La vida de la plazuela.' },
  'everyday-street': { english: 'A place called home.', spanish: 'Un lugar llamado hogar.' },
  'plaza': { english: 'Life, remembered.', spanish: 'Que siga la vida.' },
  'garden': { english: 'One last light.', spanish: 'Una última luz.' },
  'crossing': { english: 'Follow the flowers.', spanish: 'Sigue las flores.' },
  'market': { english: 'An evening of color.', spanish: 'Una noche de color.' },
  'avenue': { english: 'A neighborhood, alive.', spanish: 'Un barrio lleno de vida.' },
  'cemetery': { english: 'Light among the flowers.', spanish: 'Luz entre las flores.' },
  'graves': { english: 'Love stays with us.', spanish: 'El amor permanece.' },
  'workshop': { english: 'Made with care.', spanish: 'Hecho con cariño.' },
  'kitchen': { english: 'A taste of home.', spanish: 'El sabor de casa.' },
  'preparation': { english: 'Room for memories.', spanish: 'Un lugar para recordar.' },
  'farewell': { english: 'Thank you for\nsharing this journey.', spanish: 'Gracias por\nacompañarnos.' },
  'underworld': { english: 'Welcome home.\nAlways remembered.', spanish: 'Bienvenido a casa.\nSiempre en la memoria.' },
  'welcome-home': { english: 'Make yourself at home.', spanish: 'Mi casa es tu casa.' },
  'family-door': { english: 'With family.', spanish: 'En familia.' },
  'party-door': { english: 'Celebration courtyard.', spanish: 'Patio de la fiesta.' },
  'parade-way': { english: 'To the parade.', spanish: 'Al desfile.' },
  'market-way': { english: 'To the market.', spanish: 'Al mercado.' },
  'gatherings': { english: 'Gatherings.', spanish: 'Encuentros.' },
};

/**
 * The copy for a sign, or empty lines when the place has no sign.
 *
 * A tour stops at places that have no lettering of their own (the music
 * salon is reached through the street), and an empty line is the honest
 * answer for them: nothing is invented, and nothing is missing.
 */
export function letteringCopy(id) {
  return LETTERING_COPY[id] ?? { english: '', spanish: '' };
}
