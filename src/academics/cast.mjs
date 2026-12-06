// One spelling per student. The three review names follow the owner’s filming brief.
export const CAST = Object.freeze({
  ahmad: 'Ahmad Ramy',
  karimHazem: 'Karim Hazem',
  karimMokhless: 'Karim Mokhless',
  malek: 'Malek Wassam',
  omar: 'Omar Hani',
  maya: 'Maya Tamer',
  sara: 'Sara Khadri',
});
const oldNames = {
  'ahmed ramy': 'ahmad', 'ahmad rami': 'ahmad',
  'kareem hazem': 'karimHazem',
  'kareem mokhless': 'karimMokhless', 'kareem mokhles': 'karimMokhless', 'karim mokhles': 'karimMokhless',
  'malek wessam': 'malek', 'malek wesam': 'malek', 'malek wissam': 'malek',
  'sara kadry': 'sara', 'sara qadri': 'sara',
  'omar hany': 'omar',
};
/** Migrate recognized project spellings without wiping custom names or guide progress. */
export function canonicalCastName(name) {
  const key = name.trim().toLowerCase();
  return Object.hasOwn(aliases, key) ? CAST[aliases[key]] : name;
}

const aliases = {
  ...oldNames,
  'karim mokhless': 'karimMokhless',
  'malek wassam': 'malek',
  'sara khadri': 'sara',
};
// Saved notes can contain a former default name inside otherwise custom text.
const aliasPattern = new RegExp('\\b(?:' + Object.keys(aliases).join('|') + ')\\b', 'gi');
export function refreshCastCopy(text) {
  return text.replace(aliasPattern, match => CAST[aliases[match.toLowerCase()]]);
}
