export const CITY_SIZE = Object.freeze({ width: 2800, height: 1800 });
export const STREET_CENTERS = Object.freeze({
  vertical: Object.freeze([360, 1050, 1740, 2430]),
  horizontal: Object.freeze([300, 900, 1500]),
  width: 210,
});

export const TAXI_STOPS = Object.freeze([
  Object.freeze({ id: 'plaza', name: 'Plaza del Naranjo', x: 470, y: 900, destination: Object.freeze({ name: 'Mercado de Flores', x: 1050, y: 300 }) }),
  Object.freeze({ id: 'mercado', name: 'Mercado de Flores', x: 1050, y: 1000, destination: Object.freeze({ name: 'Puente de Papel', x: 1740, y: 1500 }) }),
  Object.freeze({ id: 'puente', name: 'Puente de Papel', x: 1660, y: 1500, destination: Object.freeze({ name: 'Mirador del Altar', x: 2430, y: 300 }) }),
]);

export const TAXI_PALETTE = Object.freeze({
  night: '#17212a', asphalt: '#34383a', asphaltLight: '#45494a', lane: '#e6bd62',
  sidewalk: '#9c896f', plaster: ['#c96e4b', '#d49e5c', '#879b87', '#aa797b', '#d8c290'],
  marigold: '#f6a431', marigoldLight: '#ffd276', paper: ['#f2ad47', '#65b9a6', '#df6c56', '#e7d17c', '#a78bcc'],
  cab: '#efad2f', ink: '#1b2022', glass: '#29444a', ivory: '#ffecc0', jade: '#82c7a5',
});

export function isOnTaxiRoad(x, y, halfWidth = STREET_CENTERS.width / 2) {
  return STREET_CENTERS.horizontal.some((center) => Math.abs(y - center) <= halfWidth)
    || STREET_CENTERS.vertical.some((center) => Math.abs(x - center) <= halfWidth);
}

export function roadDistance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
