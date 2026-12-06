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
export const swornEnemies = (s, a, b) => on(s) && (SWORN_ENEMIES.has(pair(a, b)) || (a !== b && (a === 'wildhunt' || b === 'wildhunt'))); // nobody deals with the Wild Hunt
export const swornAllies = (s, a, b) => on(s) && SWORN_ALLIES.has(pair(a, b));

// Alliances (Matthew, Dec 2026; opts.alliances, new Witcher games): any two factions that aren't sworn
// enemies can sign one as a deal, each paying a card. Each faction holds at most one. Allies never
// attack each other, may march through each other's lands (an ally's rule counts as their own for
// moving), sail free with an allied Skellige and pay no Reprisal to allied Scoia'tael. It lasts until
// one side breaks it (a deal action, ALLY_BREAK VP). If one ally wins, the other shares the victory if
// within ALLY_SHARE VP of the winner. State: s.deals.alliances = [{ a, b, made }].
export const ALLY_BREAK = 3;
export const ALLY_SHARE = 10;
export const alliesOn = (s) => !!(s && s.opts && s.opts.alliances);
const list = (s) => (s && s.deals && s.deals.alliances) || [];
export const allied = (s, a, b) => alliesOn(s) && a !== b && list(s).some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
export const allyOf = (s, f) => { if (!alliesOn(s)) return null; const x = list(s).find((y) => y.a === f || y.b === f); return x ? (x.a === f ? x.b : x.a) : null; };
