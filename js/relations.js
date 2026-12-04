// Fixed relationships between factions in the Witcher ruleset (Matthew, Dec 2026), from the lore:
// some never make peace, some never fight. Engine keys: marquise is Nilfgaard, eyrie Redania,
// alliance the Scoia'tael, vagabond the Witcher. The campaign's new factions (guilds, church,
// mahakam, skellige) are listed now so their rules follow when they join.
//   Sworn enemies: no truces, safe conduct or pacts between them, ever.
//   Sworn allies: they never attack each other (and never need a truce).
const pair = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const SWORN_ENEMIES = new Set([
  ['marquise', 'eyrie'], // Nilfgaard and Redania
  ['alliance', 'church'], // the Scoia'tael and the Church of the Eternal Fire
  ['skellige', 'marquise'], // Skellige and Nilfgaard
].map(([a, b]) => pair(a, b)));
export const SWORN_ALLIES = new Set([
  ['eyrie', 'church'], // Redania and the Church
  ['alliance', 'mahakam'], // the Scoia'tael and Mahakam
].map(([a, b]) => pair(a, b)));
const on = (s) => !!(s && s.opts && s.opts.ruleset === 'witcher' && s.opts.relations !== false);
export const swornEnemies = (s, a, b) => on(s) && SWORN_ENEMIES.has(pair(a, b));
export const swornAllies = (s, a, b) => on(s) && SWORN_ALLIES.has(pair(a, b));
