// Core rules engine shared by all factions.
import { proposed, fortAt } from './proposals.js';
import { swornAllies, allied, allyOf, ALLY_SHARE } from './relations.js';
import { fightMonster, spawnFromBattle } from './monsters.js';
import { huntStrength, huntHere, hitHunt, takeSlaves, takeCiri, slavesOf, riderSupply, eredinRemoved } from './wildhunt.js';
import {
  CLEARINGS, ADJ, FORESTS, SUITS, CARD_INFO, DECK_LIST, ITEM_SUPPLY, FACTIONS, EYRIE, RULES, MARQUISE, ALLIANCE, GUILDS, CHURCH, MAHAKAM, SKELLIGE, MINOR,
} from './data.js';
import { THEME } from './theme.js';
import { diploActions, applyDiplo, dipPick, noteGrief, prestigeActions, applyPrestige, prestigePick } from './diplomacy.js';
import { tretogorWalls } from './quests.js';
import { questsOn, qs, noteFell, noteMonsterSlain, noteContract, noteUnlock, noteCiriCaught, noteCiriFree, inFlight, kaerMorhen, doom, questsRoundStart } from './quests.js';
import { dealActions, applyDeal, dealPick, dealAnswer, oathCheck, claimBounty, pactBetween, claimCommission } from './deals.js';
import { cardValue, threatNear } from './aiutil.js';
import { treasuryActions, applyTreasury, treasuryPick, battleBonus, levyOf, hasUp } from './treasury.js';

export class GameOver extends Error { constructor(w) { super('game over'); this.winner = w; } }
export class Restart extends Error { constructor() { super('restart'); } }

// Controller: set by the host (browser UI or headless runner).
export const ctl = {
  askHuman: null, // async (s, f, prompt) => optionId
  ai: {}, // faction -> { pickAction(s, actions, ctx), answer(s, prompt) }
  onStep: null, // async (s) => void, called after visible steps
  onLog: null,
};

// ---------- RNG ----------
export function rand(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function rint(s, n) { return Math.floor(rand(s) * n); }
export function shuffle(s, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rint(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- Basics ----------
export const P = (s, f) => s.players.find((p) => p.f === f);
export const has = (s, f) => s.players.some((p) => p.f === f);
export const C = (s, id) => s.board[id];
export const suitOf = (id) => CLEARINGS[id].suit;
export const fname = (f) => FACTIONS[f].short;
// Clearings carry no numbers on the map, so they're named by suit and where they sit.
const WHERE = ['top-left', 'top-right', 'bottom-right', 'bottom-left', 'top', 'right', 'bottom', 'bottom', 'left', 'central', 'central', 'central'];
export const cname = (id) => (THEME.names ? THEME.names[id] : `${WHERE[id]} ${CLEARINGS[id].suit[0].toUpperCase()}${CLEARINGS[id].suit.slice(1)}`);
export const cardName = (c) => CARD_INFO[c.key].name;
export const cardLabel = (c) => `${cardName(c)} (${c.suit})`;
export const matches = (card, suit) => card.suit === 'bird' || card.suit === suit || suit === 'any';

export function log(s, msg) {
  s.log.push(msg);
  if (s.log.length > 400) s.log.splice(0, s.log.length - 400);
  if (ctl.onLog) ctl.onLog(msg);
  if (ctl.report) ctl.report(s, 'log', msg);
}

// The match report (main.js sets ctl.report): every log line, points won and lost, soldiers and pieces
// lost, and each bot decision with the scores it gave its best options. Bots call noteScore() as they
// weigh each action; chooseAction collects them while ctl.report is set (nothing is kept otherwise).
export const TRACE = { cur: null };
export function noteScore(a, v) { if (TRACE.cur && a && !a.end && Number.isFinite(v)) TRACE.cur.push([a, v]); }
export const actLabel = (a) => (a && a.path && a.path.length ? a.path.map((n) => n.label).join(' / ') : (a && a.type) || '?');
function report(s, k, d) { if (s.chron) chron(s, k, d); if (ctl.report) ctl.report(s, k, d); }

// ---------- The chronicle (campaign epilogue, js/epilogue.js) ----------
// A few running tallies Jaskier tells the ending from: deaths and razings per region, who killed whom,
// monsters slain, coups, alliances, and once a round who rules each region and who leads. Only kept
// when s.chron exists (new campaign games, opts.chronicle). It never affects the rules.
const inc = (o, k, n = 1) => { if (k !== null && k !== undefined) o[k] = (o[k] || 0) + n; };
export function newChronicle() { return { dead: {}, lost: {}, killed: {}, eaten: {}, razedAt: {}, razed: {}, razer: {}, slain: {}, kinds: {}, coups: 0, allies: [], broken: [], own: {}, hands: {}, held: {}, first: null, lead: [] }; }
export function chron(s, k, d) {
  const ch = s.chron; if (!ch) return;
  if (k === 'dead') { inc(ch.dead, d.cid, d.n); inc(ch.lost, d.f, d.n); if (d.by === 'monster' || d.by === 'hunt') inc(ch.eaten, d.f, d.n); else if (d.by && d.by !== d.f) inc(ch.killed, d.by, d.n); }
  else if (k === 'piece') { inc(ch.razedAt, d.cid); inc(ch.razed, d.f); if (d.by && d.by !== d.f) inc(ch.razer, d.by); }
  else if (k === 'slay') { inc(ch.slain, d.f, d.n); inc(ch.kinds, d.t, d.n); if (d.t === 'eredin') ch.eredin = d.f; }
  else if (k === 'coup') ch.coups++;
  else if (k === 'ally') ch.allies.push({ a: d.a, b: d.b, r: s.round });
  else if (k === 'break') ch.broken.push({ f: d.f, w: d.w, r: s.round });
}
/** Once a round: who rules each region (and how often it changed hands), and who leads on points. */
export function chronRound(s) {
  const ch = s.chron; if (!ch) return;
  const now = {};
  for (const c of s.board) {
    const r = ruler(s, c.id); now[c.id] = r;
    if (ch.own[c.id] !== undefined && ch.own[c.id] !== r && r) inc(ch.hands, c.id);
    if (r) { ch.held[c.id] ||= {}; inc(ch.held[c.id], r); }
  }
  ch.own = now; if (!ch.first) ch.first = { ...now };
  const top = s.players.slice().sort((a, b) => b.vp - a.vp);
  ch.lead.push(top[0].vp > (top[1] ? top[1].vp : -1) ? top[0].f : null);
}

// Card shows (draws and plays) are queued by the UI and played at the next pause.
export function note(s, e) { if (ctl.note) ctl.note(s, e); }
export const cardCopy = (c) => ({ id: c.id, key: c.key, suit: c.suit, cost: c.cost });
export async function fx(s, e) { if (ctl.fx) await ctl.fx(s, e); }
export async function step(s) { if (ctl.onStep) await ctl.onStep(s); }

// ---------- Fog of war (test mode, opts.fog) ----------
// What faction f can see: settlements where it has any piece (soldiers, buildings, tokens, or the
// Witcher's pawn) plus every settlement one path away. A Witcher in the wilds sees the forest's settlements.
export function visibleTo(s, f) {
  const vis = new Set();
  const p = P(s, f);
  // opts.fog 'tight': only the settlements you're in, not their neighbours.
  const near = !(s.opts && s.opts.fog === 'tight');
  const own = (c) => (c.w[f] || 0) > 0 || c.b.some((b) => b && b.f === f) || c.tok.some((t) => t.f === f);
  for (const c of s.board) if (own(c)) { vis.add(c.id); if (near) for (const n of ADJ[c.id]) vis.add(n); }
  if (f === 'vagabond') for (const w of pawns(s)) {
    if (w.loc.k === 'c') { vis.add(w.loc.id); if (near) for (const n of ADJ[w.loc.id]) vis.add(n); }
    else if (near) for (const n of FORESTS[w.loc.id].clearings) vis.add(n);
  }
  return vis;
}
/** The board as faction f believes it to be: other factions' pieces vanish where f can't see.
 *  Ruins and the Imperial Palace are landmarks, so everyone knows where they are. */
export function fogView(s, f) {
  const vis = visibleTo(s, f);
  const board = s.board.map((c) => {
    if (vis.has(c.id)) return c;
    const w = {}; if (c.w[f]) w[f] = c.w[f];
    return { ...c, w, b: c.b.map((b) => (b && (b.f === f || b.t === 'ruin') ? b : null)), tok: c.tok.filter((t) => t.f === f || t.t === 'keep' || t.t === 'hold') };
  });
  const monsters = s.monsters && Object.fromEntries(Object.entries(s.monsters).filter(([k]) => vis.has(+k)));
  return { ...s, board, monsters, fogOf: f };
}
const botView = (s, f) => (s.opts && s.opts.fog ? fogView(s, f) : s);

export async function ask(s, f, prompt) {
  if (!prompt.options || prompt.options.length === 0) return null;
  const p = P(s, f);
  if (p.human) {
    if (prompt.options.length === 1 && prompt.autoSingle) return prompt.options[0].id;
    return ctl.askHuman(s, f, prompt);
  }
  const ai = ctl.ai[f];
  let ans = dealAnswer(s, f, prompt, cardValue);
  if (ans === undefined) ans = ai && ai.answer ? ai.answer(botView(s, f), prompt) : undefined;
  if (ans === undefined || !prompt.options.some((o) => o.id === ans)) ans = prompt.options[0].id;
  if (ctl.report && prompt.options.length > 1) report(s, 'ans', { f, text: prompt.text || prompt.type, pick: (prompt.options.find((o) => o.id === ans) || {}).label || String(ans), n: prompt.options.length });
  return ans;
}

// Stepwise action picker. Each action: { path: [{v,label,clearing?,card?,forest?}], ... }
// The clearings an action involves: any clearing in its path, its `at` list, or its cid.
function touches(a) {
  const out = a.path.filter((n) => n.clearing !== undefined).map((n) => n.clearing);
  if (a.at) out.push(...a.at);
  if (a.cid !== undefined && a.cid !== null) out.push(a.cid);
  return [...new Set(out)];
}
export async function chooseAction(s, f, actions, title, ctx = {}) {
  if (!actions.length) return null;
  const p = P(s, f);
  if (!p.human) {
    const outer = TRACE.cur; TRACE.cur = ctl.report && !outer ? [] : null;
    let via = 'treasury'; let a = treasuryPick(s, f, actions, threatNear);
    if (!a) { via = 'diplomacy'; a = dipPick(s, f, actions); }
    if (!a) { via = 'prestige'; a = prestigePick(s, f, actions); }
    if (!a) { via = 'deal'; a = dealPick(s, f, actions, cardValue); }
    if (!a) { via = 'ai'; a = ctl.ai[f].pickAction(botView(s, f), actions, ctx); }
    const sc = TRACE.cur; TRACE.cur = outer;
    a = a || actions.find((x) => x.end) || actions[0];
    if (sc) {
      const best = new Map(); for (const [x, v] of sc) { const k = actLabel(x); if (!best.has(k) || best.get(k) < v) best.set(k, v); }
      const top = [...best].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v * 100) / 100]);
      report(s, 'bot', { f, title, n: actions.length, pick: a.end ? 'End / pass' : actLabel(a), via, top });
    }
    return a;
  }
  // Humans walk the action paths step by step. At the top level they can also tap a
  // clearing on the map to see only the actions that involve it.
  let pool = actions; let depth = 0; let focus = []; let picked = null;
  const reset = () => { pool = actions; depth = 0; focus = []; picked = null; };
  // A clearing tapped just before (for example to start a March) carries into the first move.
  if (ctx.preFrom !== undefined && ctx.preFrom !== null && actions.some((a) => a.type === 'move' && a.from === ctx.preFrom)) {
    picked = ctx.preFrom; focus = [picked]; pool = actions.filter((a) => a.type === 'move' && a.from === picked);
  }
  for (;;) {
    // Click to move: once you've tapped a clearing with your warriors and only moves are left,
    // it's where they move from, so the next tap is simply where they go.
    if (picked !== null && pool.length && pool.every((a) => a.type === 'move') && pool.some((a) => a.from === picked)) pool = pool.filter((a) => a.from === picked);
    const finished = pool.find((a) => a.path.length <= depth);
    if (finished) { ctl.lastTap = picked; return finished; }
    const vals = [];
    for (const a of pool) {
      const node = a.path[depth];
      let v = vals.find((x) => x.id === node.v);
      if (!v) { v = { id: node.v, label: node.label, clearing: node.clearing, card: node.card, forest: node.forest, tone: node.tone, bySuit: node.bySuit, onMap: true }; vals.push(v); }
      // Can every action under this choice be reached by tapping a clearing? Then the UI may leave it to the map.
      if (!a.path.some((n) => n.clearing !== undefined)) v.onMap = false;
      // Battles under this choice, for the UI's preview (only when the choice is about where or whom to fight).
      if (a.type === 'battle' && (node.clearing !== undefined || a.path.length === depth + 1)) (v.battle || (v.battle = [])).push({ att: f, def: a.def, cid: a.cid });
    }
    let pick;
    const finishes = pool.every((a) => a.path.length <= depth + 1);
    if (vals.length === 1 && depth > 0) pick = vals[0].id;
    else if (vals.length === 1 && picked !== null && depth === 0 && !finishes) pick = vals[0].id;
    else {
      const opts = vals.slice();
      if (depth === 0 && picked === null && !vals.some((v) => v.clearing !== undefined)) {
        const cs = new Set();
        for (const a of pool) for (const c of touches(a)) cs.add(c);
        for (const c of cs) opts.push({ id: `__c${c}`, label: cname(c), clearing: c, hidden: true });
      }
      if (depth > 0 || picked !== null) opts.push({ id: '__back', label: '← Back', tone: 'back' });
      const moving = pool.every((a) => a.type === 'move');
      const atTo = moving && pool[0].path[depth] && String(pool[0].path[depth].v).startsWith('t');
      const atN = moving && pool[0].path[depth] && String(pool[0].path[depth].v).startsWith('n');
      let text = depth === 0 ? (picked !== null ? `${cname(picked)}: what will you do here?` : title) : pool[0].path.slice(0, depth).map((n) => n.label).join(' › ');
      if (atTo) text = `Moving from ${cname(pool[0].from)}: tap where to go.`;
      if (atN) text = `${cname(pool[0].from)} to ${cname(pool[0].to)}: how many?`;
      if (atN) opts.forEach((o, i) => { if (i === 0) o.tone = 'primary'; });
      pick = await ctl.askHuman(s, f, { type: 'action', text, options: opts, focus, mapHint: depth === 0 && picked === null, top: depth === 0 && (picked === null || ctx.preFrom !== undefined), decree: ctx.decree });
      if (pick === '__back') { reset(); continue; }
      if (typeof pick === 'string' && pick.startsWith('__c')) {
        picked = +pick.slice(3);
        pool = pool.filter((a) => touches(a).includes(picked));
        focus = [picked];
        continue;
      }
    }
    const node = pool.find((a) => a.path[depth].v === pick).path[depth];
    if (node.clearing !== undefined && !focus.includes(node.clearing)) focus = [...focus, node.clearing];
    pool = pool.filter((a) => a.path[depth].v === pick);
    depth++;
  }
}

// ---------- Setup ----------
export function newState(opts) {
  const s = {
    rng: opts.seed | 0,
    seed: opts.seed | 0,
    players: [],
    board: CLEARINGS.map((c) => ({ id: c.id, w: {}, b: Array.from({ length: c.slots }, (_, i) => (i >= c.slots - c.ruins ? { t: 'ruin' } : null)), tok: [] })),
    deck: [], discard: [], domAvail: [], items: Object.fromEntries(Object.entries(ITEM_SUPPLY).map(([k, n]) => [k, n * (opts.itemK || 1)])),
    ruinItems: {}, turn: 0, round: 1, cur: 0, phase: 'setup', log: [], winner: null, ts: {},
    speed: opts.speed ?? 1,
  };
  let id = 0;
  // New games leave out the three Favor cards (opts.noFavors), and the campaign shuffles in more than
  // one copy of the deck (opts.deckCopies), as eight factions emptied a single deck by round 5.
  for (let k = 0; k < (opts.deckCopies || 1); k++) {
    for (const [suit, key, cost] of DECK_LIST) if (!(opts.noFavors && key.startsWith('favor_'))) s.deck.push({ id: id++, suit, key, cost });
  }
  shuffle(s, s.deck);
  return s;
}

// ---------- Cards ----------
export function draw(s, f, n = 1) {
  const p = P(s, f);
  const got = [];
  for (let i = 0; i < n; i++) {
    const c = drawTop(s);
    if (!c) break;
    p.hand.push(c); got.push(cardCopy(c));
  }
  if (got.length) note(s, { k: 'draw', f, cards: got });
  return got.length;
}
export function drawTop(s) {
  if (!s.deck.length) {
    if (!s.discard.length) return null;
    s.deck = shuffle(s, s.discard); s.discard = [];
    log(s, 'The discard pile is shuffled into a new deck.');
  }
  return s.deck.pop();
}
export function discard(s, card) {
  for (const h of HOOKS.discard) h(s, card); // the Church's ashes
  if (card.key === 'dominance') s.domAvail.push(card); else s.discard.push(card);
}
export function takeFromHand(s, f, cardId) {
  const p = P(s, f);
  const i = p.hand.findIndex((c) => c.id === cardId);
  if (i < 0) return null;
  return p.hand.splice(i, 1)[0];
}
export function spend(s, f, cardId) { const c = takeFromHand(s, f, cardId); if (c) discard(s, c); return c; }
export function crafted(s, f, key) { return P(s, f).crafted.includes(key); }

export async function discardDown(s, f, limit = 5) {
  const p = P(s, f);
  while (p.hand.length > limit) {
    const id = await ask(s, f, { type: 'discard', text: `Discard down to ${limit} cards (${p.hand.length - limit} more).`, options: p.hand.map((c) => ({ id: c.id, label: cardLabel(c), card: c.id })) });
    const c = spend(s, f, id);
    log(s, `${fname(f)} discards ${cardLabel(c)}.`);
  }
}

// ---------- Supply ----------
// Soldiers a faction can still place: its stock, less those on the map, less any it has paid to the
// Guilds that the Guilds still hold (payments return when the Guilds spend them), less officers and
// soldiers waiting in Mahakam's Deep Halls.
export const held = (s, f) => { const g = s.players.find((p) => p.f === 'guilds'); return (g && g.gu && g.gu.takings[f]) || 0; };
// The trimmed numbers for a smaller faction (data.js MINOR) in games with opts.minorTrim, else {}.
export const minor = (s, f) => (s && s.opts && s.opts.minorTrim && MINOR[f]) || {};
export function supplyOf(s, f) {
  if (f === 'wildhunt') return riderSupply(s);
  const max = (f === 'church' && s.opts && s.opts.churchSmall ? minor(s, f).small : undefined) ?? (s.opts && s.opts.minorArmy ? minor(s, f).army : undefined) ?? // churchSmall: 14 Faithful (Matthew, 8 Dec 2026)
    minor(s, f).warriors ?? { marquise: MARQUISE.warriors, eyrie: EYRIE.warriors, alliance: ALLIANCE.warriors, guilds: GUILDS.warriors, church: CHURCH.warriors, mahakam: MAHAKAM.warriors, skellige: SKELLIGE.warriors }[f];
  if (max === undefined) return 0;
  const p = P(s, f);
  const elves = f === 'alliance' && s.opts && s.opts.elfRise ? 8 : 0; // the campaign's rising: 7 elves set out at the start plus the first Commando (ELF_EXTRA in alliance.js)
  return max + elves + levyOf(s, f) - countOnMap(s, f, 'warrior') - held(s, f) - (f === 'alliance' ? p.al.officers : 0) - (f === 'mahakam' && p.ma ? p.ma.halls : 0) - slavesOf(s, f); // soldiers the Wild Hunt holds as slaves
}

// ---------- Board queries ----------
export function buildingsOf(s, cid, f) { return C(s, cid).b.filter((b) => b && b.f === f); }
export function openSlots(s, cid) { return C(s, cid).b.filter((b) => b === null).length; }
export function warriors(s, cid, f) { return C(s, cid).w[f] || 0; }
export function tokensOf(s, cid, f, t) { return C(s, cid).tok.filter((k) => k.f === f && (!t || k.t === t)); }
export function vbAt(s, cid) { return pawns(s).some((w) => w.loc && w.loc.k === 'c' && w.loc.id === cid); }
// Three witchers (campaign, opts.trio, docs/three-witchers.md): the Witcher faction has up to three pawns
// in p.team ({ char, items, loc, dead }). p.vb always holds the one acting (its char, items and loc) plus
// what the faction shares (reputation, quests); usePawn() swaps another in, writing the old one back.
// With one witcher, p.team is absent and pawns() is just p.vb.
export const trio = (s) => { const v = P(s, 'vagabond'); return !!(v && v.team); };
export function pawns(s) {
  const v = P(s, 'vagabond'); if (!v || !v.vb) return [];
  if (!v.team) return v.vb.loc ? [{ i: 0, char: v.vb.char, items: v.vb.items, loc: v.vb.loc }] : [];
  return v.team.map((t, i) => (i === v.vb.who ? { i, char: v.vb.char, items: v.vb.items, loc: v.vb.loc, dead: t.dead } : { i, ...t })).filter((t) => t.loc && !t.dead);
}
export function usePawn(s, i) {
  const v = P(s, 'vagabond'); if (!v || !v.team || i === v.vb.who || !v.team[i]) return;
  const old = v.team[v.vb.who]; old.char = v.vb.char; old.items = v.vb.items; old.loc = v.vb.loc;
  const t = v.team[i]; v.vb.char = t.char; v.vb.items = t.items; v.vb.loc = t.loc; v.vb.who = i;
}
/** Make the witcher standing in cid the acting one (for a battle or a monster's strike there). */
export function usePawnAt(s, cid) { const w = pawns(s).find((t) => t.loc.k === 'c' && t.loc.id === cid); if (w) usePawn(s, w.i); }
// Vizima's Imperial Palace (the Keep, Witcher games from Dec 2026: opts.palaceFixed) is part of the city:
// nothing can destroy it, so it can't take hits and doesn't by itself make Nilfgaard a target.
// Mahakam's Great Gate (the 'hold' token at the Mahakam Mountains, campaign games from Dec 2026:
// opts.mahakamHold) is the same: it marks their home and can never be destroyed.
export const palaceFixed = (s, t) => !!(t && ((t.t === 'keep' && s.opts && s.opts.palaceFixed) || t.t === 'hold'));
// Anything of f's here that a battle could hit.
export function attackable(s, cid, f) {
  if (f === 'vagabond') return vbAt(s, cid);
  if (f === 'wildhunt') return huntHere(s, cid);
  const c = C(s, cid);
  return (c.w[f] || 0) > 0 || c.b.some((b) => b && b.f === f) || c.tok.some((k) => k.f === f && !palaceFixed(s, k));
}
export function hasPieces(s, cid, f) {
  if (f === 'vagabond') return vbAt(s, cid);
  if (f === 'wildhunt') return huntHere(s, cid);
  const c = C(s, cid);
  return (c.w[f] || 0) > 0 || c.b.some((b) => b && b.f === f) || c.tok.some((k) => k.f === f);
}
export function ruler(s, cid) {
  const c = C(s, cid);
  // Holy ground: a temple rules its region, except against a sworn ally holding it in greater strength
  // (Redania keeps its own land; without this the Church took Redania's regions and Redania couldn't answer).
  if (c.b.some((b) => b && b.f === 'church' && b.t === 'temple') || c.tok.some((k) => k.f === 'church' && k.t === 'temple')) { // temples are tokens in new campaigns (opts.templeToken)
    const mine = (c.w.church || 0) + c.b.filter((b) => b && b.f === 'church').length + c.tok.filter((k) => k.f === 'church' && k.t === 'temple').length;
    const ally = s.players.find((p) => p.f !== 'church' && swornAllies(s, 'church', p.f) && (c.w[p.f] || 0) + c.b.filter((b) => b && b.f === p.f).length > mine);
    return ally ? ally.f : 'church';
  }
  let best = 0; let tied = [];
  for (const p of s.players) {
    if (p.f === 'vagabond' || p.f === 'wildhunt') continue; // the Wild Hunt never rules
    const n = (c.w[p.f] || 0) + c.b.filter((b) => b && b.f === p.f).length + (p.f === 'skellige' && c.tok.some((t) => t.t === 'jarl') ? 2 : 0); // the Jarl counts as two
    if (n > best) { best = n; tied = [p.f]; } else if (n === best && n > 0) tied.push(p.f);
  }
  if (best === 0) return null;
  if (tied.length === 1) return tied[0];
  if (tied.includes('eyrie')) return 'eyrie';
  return null;
}
export function keepBlocks(s, cid, f) { return f !== 'marquise' && C(s, cid).tok.some((t) => t.t === 'keep'); }
export function rules(s, cid, f) { return ruler(s, cid) === f; }
export function countOnMap(s, f, t) {
  let n = 0;
  for (const c of s.board) {
    if (t === 'warrior') n += c.w[f] || 0;
    else { n += c.b.filter((b) => b && b.f === f && b.t === t).length; n += c.tok.filter((k) => k.f === f && k.t === t).length; }
  }
  return n;
}
export function clearingsWith(s, pred) { return s.board.filter((c) => pred(c)).map((c) => c.id); }
export function enemiesIn(s, cid, f) { return s.players.map((p) => p.f).filter((g) => g !== f && attackable(s, cid, g) && !swornAllies(s, f, g) && !allied(s, f, g)); } // sworn allies and signed allies never fight

// ---------- Scoring ----------
// Where points came from, grouped for the end-of-game breakdown.
export function vpSource(why = '') {
  if (/^crafted|Royal Claim/.test(why)) return 'Crafting';
  if (/removed|infamy|Brutal/.test(why)) return 'Battle';
  if (/sympathy/.test(why)) return 'Sympathy';
  if (/roost/.test(why)) return 'Roosts';
  if (/sawmill|workshop|recruiter/.test(why)) return 'Buildings';
  if (/quest|exploring/.test(why)) return 'Quests and ruins';
  if (/relationship|aiding/.test(why)) return 'Aid';
  if (/Turmoil/.test(why)) return 'Turmoil';
  if (/^lost[ :]/.test(why)) return 'Losses';
  if (/Emperor's gold/.test(why)) return "Emperor's gold";
  if (/Francesca|deep veins/.test(why)) return 'Upgrades';
  if (/Wild Hunt|rift|Ciri|routed/.test(why)) return 'Wild Hunt';
  if (/^diplomacy/.test(why)) return 'Diplomacy';
  if (/seats of power/.test(why)) return 'Seats of power';
  if (/monster/.test(why)) return 'Monsters';
  if (/bounty/.test(why)) return 'Bounties';
  if (/oath|breaking an alliance/.test(why)) return 'Oathbreaking';
  if (/trading house|dividend/.test(why)) return 'Trade';
  if (/temple|ritual|pyre/.test(why)) return 'Faith';
  if (/forge|trading hall|crown|council|Banker|Elder|mines/.test(why)) return 'Council and halls';
  if (/tribute|plunder|saga|longhall/.test(why)) return 'Tribute and plunder';
  return 'Other';
}
export function addVP(s, f, n, why) {
  const p = P(s, f);
  if (n > 0 && (p.dominance || p.coalition)) return;
  const before = p.vp;
  p.vp = Math.max(0, p.vp + n);
  const d = p.vp - before;
  if (d) { const src = (s.vpSrc ||= {}); const k = vpSource(why); (src[f] ||= {})[k] = (src[f][k] || 0) + d; report(s, 'vp', { f, d, why: why || '', src: k, total: p.vp }); }
  if (why && n) log(s, `${fname(f)} ${n > 0 ? 'scores' : 'loses'} ${Math.abs(n)} VP (${why}).`);
  if (questsOn(s)) { noteUnlock(s, p); return; } // quests: VP is Prestige and never ends the game by itself (quests.js)
  const goal = (s.opts && s.opts.winVP) || RULES.winVP;
  if (p.vp >= goal && !s.winner) { setWinner(s, f, `${goal} victory points`); throw new GameOver(f); }
}
// A Vagabond in a coalition wins alongside his partner.
export function setWinner(s, f, reason) {
  s.winner = f; s.winReason = reason;
  const v = P(s, 'vagabond');
  const co = [];
  if (v && v.coalition === f) co.push('vagabond');
  // An ally within ALLY_SHARE VP of the winner shares the victory (relations.js).
  const al = allyOf(s, f); const pa = al && P(s, al); const pw = P(s, f);
  if (pa && !co.includes(al) && pw && pa.vp >= pw.vp - ALLY_SHARE) co.push(al);
  if (co.length) { s.coWinner = co[0]; s.coWinners = co; }
  if (al && !co.includes(al)) s.allyMissed = al; // allied, but too far behind to share it
}

// ---------- Movement ----------
export function canMoveWarriors(s, f, from, to) {
  if (warriors(s, from, f) <= 0) return false;
  if (rules(s, from, f) || rules(s, to, f)) return true;
  const al = allyOf(s, f); // an ally's lands are open to you
  return !!al && (rules(s, from, al) || rules(s, to, al));
}
// Where a faction's soldiers can go from a region: the roads and sea lanes, plus the rivers for the
// Guilds and anyone who bought Passage from them this turn; never into or out of a frozen region.
export const passageFor = (s, f) => f === 'guilds' || (s.passage && s.passage[f] === s.turn) || hasUp(s, f, 'river');
export function neighbours(s, f, cid) {
  if (s.frozen && s.frozen.includes(cid)) return [];
  let out = ADJ[cid];
  if (THEME.river && passageFor(s, f)) out = [...new Set([...out, ...CLEARINGS.filter((c) => c.id !== cid && riverPath(cid, c.id)).map((c) => c.id)])];
  return s.frozen ? out.filter((n) => !s.frozen.includes(n)) : out;
}
export function moveOptions(s, f, filterFrom) {
  const out = [];
  for (const c of s.board) {
    if (filterFrom && !filterFrom(c.id)) continue;
    const n = warriors(s, c.id, f);
    if (!n) continue;
    for (const to of neighbours(s, f, c.id)) if (canMoveWarriors(s, f, c.id, to)) out.push({ from: c.id, to, max: n });
  }
  return out;
}
export function moveActions(s, f, group = 'Move', extra = {}, filterFrom) {
  const acts = [];
  for (const m of moveOptions(s, f, filterFrom)) {
    for (let n = m.max; n >= 1; n--) {
      acts.push({ type: 'move', from: m.from, to: m.to, n, ...extra, path: [
        { v: group, label: group },
        { v: 'f' + m.from, label: `From ${cname(m.from)}`, clearing: m.from },
        { v: 't' + m.to, label: `To ${cname(m.to)}`, clearing: m.to },
        { v: 'n' + n, label: `${n} warrior${n > 1 ? 's' : ''}` },
      ] });
    }
  }
  return acts;
}
// ---------- The sea (campaign) ----------
// Sea lanes: Skellige (and anyone in a pact with Skellige) sail free. Anyone else pays a card of the
// port they leave from or land at, or forces the crossing: two dice, and the low die is how many are
// lost at sea. Setting sail from a Skellige Raider region, the card is Skellige's tax (it goes to
// their hand) and forcing the crossing means fighting the Raiders. Matthew's rules, Dec 2026.
export const seaPath = (a, b) => !!(THEME.sea && THEME.sea.has(Math.min(a, b) + ',' + Math.max(a, b)));
export const riverPath = (a, b) => !!(THEME.river && THEME.river.has(Math.min(a, b) + ',' + Math.max(a, b)));
export const sailsFree = (s, f) => f === 'skellige' || f === 'wildhunt' || hasUp(s, f, 'sail') || (has(s, 'skellige') && (pactBetween(s, f, 'skellige') || allied(s, f, 'skellige')));
export const raidersAt = (s, cid) => has(s, 'skellige') && C(s, cid).tok.some((t) => t.f === 'skellige' && t.t === 'raider');
export function seaCards(s, f, from, to) { return P(s, f).hand.filter((c) => matches(c, suitOf(from)) || matches(c, suitOf(to))); }
/** Returns how many of n come through the crossing (the Witcher's n is 1; he takes his losses on items). */
export async function seaCrossing(s, f, from, to, n) {
  if (!seaPath(from, to) || sailsFree(s, f)) return n;
  const tax = raidersAt(s, from) && f !== 'skellige';
  const cards = seaCards(s, f, from, to);
  const options = [...cards.map((c) => ({ id: 'k' + c.id, label: `${tax ? 'Pay the Raiders' : 'Pay for passage with'} ${cardLabel(c)}`, card: c.id })), { id: 'run', label: tax ? 'Fight the Raiders' : 'Force the crossing (dice)', tone: 'end' }];
  const pick = await ask(s, f, { type: 'seaCrossing', from, to, n, tax, text: `Crossing the sea from ${cname(from)} to ${cname(to)}: ${tax ? 'Skellige Raiders hold this port.' : 'pay for passage or force your way over.'}`, options, cid: from });
  if (pick !== 'run') {
    const c = takeFromHand(s, f, +String(pick).slice(1));
    if (tax) { P(s, 'skellige').hand.push(c); log(s, `${fname(f)} pay the Skellige tax with ${cardLabel(c)}.`); }
    else { discard(s, c); log(s, `${fname(f)} pay for passage with ${cardLabel(c)}.`); }
    return n;
  }
  const d1 = rint(s, 4); const d2 = rint(s, 4); const lost = Math.min(n, Math.min(d1, d2));
  log(s, `${fname(f)} ${tax ? 'fight the Raiders' : 'force the crossing'}: rolled ${d1} and ${d2}, ${lost} lost at sea.`);
  await fx(s, { k: 'battle', att: f, def: tax ? 'skellige' : null, cid: from, rolls: [Math.max(d1, d2), Math.min(d1, d2)], sea: true });
  if (f === 'vagabond') { if (lost) await damageItems(s, lost, from); return n; }
  if (lost) { C(s, from).w[f] -= lost; fell(s, from, f, lost, undefined, 'sea'); log(s, `${fname(f)} lose ${lost} at sea.`); }
  return n - lost;
}

export async function moveWarriors(s, f, from, to, n) {
  if (seaPath(from, to)) { n = await seaCrossing(s, f, from, to, n); if (n <= 0) return; }
  const c = C(s, from);
  c.w[f] -= n;
  C(s, to).w[f] = (C(s, to).w[f] || 0) + n;
  log(s, `${fname(f)} move ${n} from ${cname(from)} to ${cname(to)}.`);
  if (s.ts) (s.ts.moved ||= []).push(`${f}:${from}>${to}`); // bots don't walk the same soldiers straight back (aiutil scoreMove)
  await fx(s, { k: 'move', f, from, to, n });
  // The campaign: with seven other factions marching about, Reprisal comes only from removing insurgency
  // (marching into it fed the Scoia'tael half the deck: they won half the 8-faction bot games).
  if (f !== 'alliance' && !allied(s, f, 'alliance') && tokensOf(s, to, 'alliance', 'symp').length && !(s.opts && (s.opts.marchReprisal ?? s.opts.map !== 'continent') === false)) {
    // Witcher ruleset (test option reprisalOnce): each faction pays Outrage once per sympathetic clearing per turn, however often it moves in.
    if (s.opts && (s.opts.reprisalOnce ?? s.opts.ruleset === 'witcher')) {
      const k = `${s.turn}:${f}:${to}`; s.ts.outraged ||= [];
      if (s.ts.outraged.includes(k)) return;
      s.ts.outraged.push(k);
    }
    await outrage(s, f, to);
  }
}

// ---------- Alliance outrage ----------
export async function outrage(s, f, cid) {
  if (!has(s, 'alliance') || f === 'alliance') return;
  const p = P(s, f);
  const suit = suitOf(cid);
  const opts = p.hand.filter((c) => matches(c, suit));
  const al = P(s, 'alliance');
  if (opts.length) {
    const id = await ask(s, f, { type: 'outrage', bySuit: true, text: `Outrage: give the Alliance a ${suit} card.`, options: opts.map((c) => ({ id: c.id, label: cardLabel(c), card: c.id })) });
    const card = takeFromHand(s, f, id);
    addSupporter(s, card);
    log(s, `Outrage: ${fname(f)} gives a card to the Alliance supporters.`);
  } else {
    const card = drawTop(s);
    if (card) addSupporter(s, card);
    log(s, `Outrage: ${fname(f)} has no matching card; the Alliance draws a supporter.`);
  }
  void al;
}
// The Scoia'tael's Refugee limit: 5 with no camp; unlimited with one (Root), or in the campaign's
// rising (opts.elfRise) 5 plus 2 for each camp standing, so 13 at most.
export function refugeeCap(s) {
  const n = countOnMap(s, 'alliance', 'base');
  if (s.opts && s.opts.elfRise) return 5 + 2 * n;
  return n ? 99 : 5;
}
export function addSupporter(s, card) {
  const al = P(s, 'alliance');
  if (!al) { discard(s, card); return; }
  const limit = refugeeCap(s);
  if (al.al.supporters.length >= limit) { discard(s, card); return; }
  al.al.supporters.push(card);
}

// ---------- Removal ----------
// Returns list of removed building/token descriptors.
export async function removePieceAt(s, cid, kind, idx, by) {
  const c = C(s, cid);
  if (kind === 'b') {
    const b = c.b[idx];
    c.b[idx] = null;
    if (b.f) { report(s, 'piece', { f: b.f, t: b.t, cid, by: by || null }); noteGrief(s, b.f, by, 3); }
    log(s, `${fname(b.f)} ${b.t} in ${cname(cid)} is removed.`);
    if (b.f && by && by !== b.f && s.opts?.loseOnRemove) addVP(s, b.f, -s.opts.loseOnRemove, `lost a ${b.t}`);
    // Witcher ruleset (test option campLoss): losing a base costs the Alliance 1 VP, plus 1 for every sympathetic clearing of its suit.
    if (b.t === 'base' && b.f === 'alliance' && by && by !== 'alliance' && (s.opts?.campLoss ?? s.opts?.ruleset === 'witcher')) {
      const su = b.suit || suitOf(cid); const n = 1 + s.board.filter((x) => suitOf(x.id) === su && x.tok.some((k) => k.f === 'alliance' && k.t === 'symp')).length;
      addVP(s, 'alliance', -n, `lost a base and ${n - 1} sympathetic clearing${n === 2 ? '' : 's'} with it`);
    }
    // The Witcher: a destroyed building sometimes leaves a ruin, with something worth finding inside.
    const chance = s.opts?.ruinChance ?? (s.opts?.ruleset === 'witcher' ? 0.2 : 0);
    if (chance && b.t !== 'ruin' && s.players.some((p) => p.f === 'vagabond') && rand(s) < chance) {
      c.b[idx] = { t: 'ruin' };
      const pool = ['bag', 'boot', 'hammer', 'sword', 'tea', 'coin', 'crossbow'];
      (s.ruinItems[cid] ||= []).push(pool[Math.floor(rand(s) * pool.length)]);
      log(s, `The ${b.t} in ${cname(cid)} falls to ruin. Something may still lie in the rubble.`);
    }
    if (b.f === 'alliance' && b.t === 'base') await baseRemoved(s, b.suit);
    if (by === 'alliance' && b.f) claimCommission(s, b.f, cid);
    for (const h of HOOKS.removed) await h(s, cid, b, by);
    return b;
  }
  if (c.tok[idx] && c.tok[idx].t === 'eredin') { await eredinRemoved(s, cid, by); return null; } // Eredin never dies: he routes to Naglfar
  if (palaceFixed(s, c.tok[idx])) { log(s, `${c.tok[idx].t === 'hold' ? 'The Great Gate of Mahakam' : 'The Imperial Palace'} in ${cname(cid)} stands.`); return null; } // part of the city: it can't be destroyed
  const t = c.tok.splice(idx, 1)[0];
  if (t && t.f) { report(s, 'piece', { f: t.f, t: t.t, cid, by: by || null }); noteGrief(s, t.f, by, 2); }
  if (t.t === 'jarl') { // the Jarl can't be killed: he falls back to Kaer Trolde (or stays, if this is Kaer Trolde)
    const home = THEME.start && THEME.start.skelligeHome !== undefined ? THEME.start.skelligeHome : cid;
    C(s, home).tok.push(t); log(s, `The Jarl is driven out of ${cname(cid)} and falls back to ${cname(home)}.`); return t;
  }
  log(s, `${fname(t.f)} ${t.t === 'symp' ? 'sympathy' : t.t} in ${cname(cid)} is removed.`);
  if (t.f && by && by !== t.f && s.opts?.loseOnRemove && t.t !== 'wood') addVP(s, t.f, -s.opts.loseOnRemove, `lost ${t.t === 'symp' ? 'sympathy' : `a ${t.t}`}`);
  if (t.t === 'symp' && by && by !== 'alliance' && (s.opts?.sympLost ?? s.opts?.ruleset === 'witcher')) { const al = P(s, 'alliance').al; al.lost = (al.lost || 0) + 1; }
  if (t.t === 'symp' && by && by !== 'alliance' && !(s.opts && s.opts.noReprisalOnRemove)) await outrage(s, by, cid);
  if (t.t === 'symp' && by === 'church') addVP(s, 'church', 1, 'pyres'); // Pyres: the Church burns insurgents
  if (by === 'alliance' && t.f) claimCommission(s, t.f, cid);
  for (const h of HOOKS.removed) await h(s, cid, t, by);
  return t;
}
async function baseRemoved(s, suit) {
  const al = P(s, 'alliance');
  const keep = [];
  for (const c of al.al.supporters) { if (c.suit === suit || c.suit === 'bird') discard(s, c); else keep.push(c); }
  al.al.supporters = keep;
  const lose = Math.ceil(al.al.officers / 2);
  al.al.officers -= lose;
  log(s, `Alliance base lost: supporters of that suit discarded and ${lose} officer${lose === 1 ? '' : 's'} removed.`);
  { const cap = refugeeCap(s); while (al.al.supporters.length > cap) discard(s, al.al.supporters.pop()); }
}

// The fallen (Witcher ruleset, looks only): soldiers and monsters killed lie where they fell until
// the season changes (s.fallen, cleared in seasonRoundStart). r is the round they fell, for the
// colour they fade through on the map. Kept in the game state so saves, Undo and online all agree.
// Who is dealing the hits applyHits is handing out (for the report's losses).
const FELL_BY = { by: null };
export function fell(s, cid, f, n, t, by) {
  if (n > 0 && f !== 'monster') report(s, 'dead', { f, n, cid, by: by === undefined ? FELL_BY.by : by });
  if (n > 0 && f !== 'monster') { noteFell(s, f, n, by === undefined ? FELL_BY.by : by); noteGrief(s, f, by === undefined ? FELL_BY.by : by, n); }
  if (n <= 0 || !s.opts || s.opts.ruleset !== 'witcher') return;
  const L = (s.fallen ||= []);
  const same = L.find((x) => x.c === cid && x.f === f && x.r === s.round && x.t === t);
  if (same) same.n += n; else L.push({ c: cid, f, n, r: s.round, ...(t !== undefined ? { t } : {}) });
  if (L.length > 120) L.shift();
}

// Apply n hits to faction f in clearing cid, dealt by `by` (may be null).
export async function applyHits(s, f, cid, n, by, ctx = {}) {
  if (n <= 0) return { w: 0, other: 0 };
  if (f === 'wildhunt') return hitHunt(s, cid, n, by);
  if (f === 'vagabond' && by === 'wildhunt' && await takeCiri(s, cid)) return { w: 0, other: 0 }; // Eredin seizes Ciri
  if (f === 'vagabond') { await damageItems(s, n, cid, [by].filter(Boolean)); if (by === 'church' && n) addVP(s, 'church', Math.min(n, 2), 'pyres'); return { w: 0, other: 0 }; } // Pyres: the Church burns the Witcher's things
  const c = C(s, cid);
  const w = Math.min(n, c.w[f] || 0);
  c.w[f] = (c.w[f] || 0) - w;
  const taken = by === 'wildhunt' ? await takeSlaves(s, f, w) : 0; // the Hunt drags them away as slaves
  fell(s, cid, f, w - taken, undefined, by || ctx.cause || 'monster');
  if (f === 'church' && w && ctx.defending && P(s, 'church').ch) { P(s, 'church').ch.hunters += w; log(s, `${w} martyr${w > 1 ? 's' : ''} of the Fire: the Church gains witch hunters.`); } // Martyrs
  let left = n - w; let other = 0;
  if (w) log(s, `${fname(f)} lose ${w} warrior${w > 1 ? 's' : ''} in ${cname(cid)}.`);
  while (left > 0) {
    const opts = [];
    c.b.forEach((b, i) => { if (b && b.f === f) opts.push({ id: 'b' + i, label: b.t === 'base' ? `${b.suit} base` : b.t }); });
    c.tok.forEach((t, i) => { if (t.f === f && !palaceFixed(s, t)) opts.push({ id: 't' + i, label: t.t === 'symp' ? 'sympathy' : t.t }); });
    if (!opts.length) break;
    let pick = opts[0].id;
    if (new Set(opts.map((o) => o.label)).size > 1) pick = await ask(s, f, { type: 'hitChoice', text: `Choose a piece to lose in ${cname(cid)}.`, options: opts, cid });
    await removePieceAt(s, cid, pick[0], +pick.slice(1), by);
    left--; other++;
  }
  if (w || other) await fx(s, { k: 'hit', cid, f, w });
  await afterRemoval(s, f, cid, w, other, by, ctx);
  return { w, other };
}

export async function afterRemoval(s, f, cid, w, other, by, ctx = {}) {
  if (by === 'vagabond') {
    const v = P(s, 'vagabond');
    const wasHostile = ctx.hostileBefore ?? v.vb.rel[f] === 'hostile';
    const contract = (s.opts.bountyOnSoldiers ? w + other : other) > 0 && claimBounty(s, f, cid); // a paid contract doesn't make enemies
    // Three witchers (campaign): witchers aren't conquerors; they score from armies only through bounties.
    if (s.opts.trioNoBattleVP === false || !trio(s)) { if (wasHostile) { if (w + other) addVP(s, 'vagabond', w + other, 'infamy'); } else if (other) addVP(s, 'vagabond', other, 'removed pieces'); }
    if (w && !contract && v.vb.rel[f] !== 'hostile') { v.vb.rel[f] = 'hostile'; log(s, `The ${fname(f)} are now hostile to the Vagabond.`); }
  } else if (by && other) {
    let pts = other;
    if (by === 'eyrie' && P(s, 'eyrie').ey.leader === 'despot' && ctx.battle) pts += other;
    addVP(s, by, pts, 'removed pieces');
  }
  if (f === 'marquise' && w > 0) await fieldHospitals(s, cid, w);
}

async function fieldHospitals(s, cid, n) {
  const keep = s.board.find((c) => c.tok.some((t) => t.t === 'keep'));
  if (!keep) return;
  const p = P(s, 'marquise');
  const suit = suitOf(cid);
  const opts = p.hand.filter((c) => matches(c, suit));
  if (!opts.length) return;
  const id = await ask(s, 'marquise', { type: 'fieldHospital', bySuit: true, n, text: `Field Hospitals: spend a ${suit} card to return ${n} warrior${n > 1 ? 's' : ''} to the Keep?`, options: [...opts.map((c) => ({ id: c.id, label: `Spend ${cardLabel(c)}`, card: c.id })), { id: 'no', label: 'No' }] });
  if (id === 'no') return;
  spend(s, 'marquise', id);
  keep.w.marquise = (keep.w.marquise || 0) + n;
  log(s, `Field Hospitals: ${n} Marquise warrior${n > 1 ? 's' : ''} return to the Keep.`);
}

// ---------- Vagabond items ----------
export function vbItems(s) { return P(s, 'vagabond').vb.items; }
export function undamaged(s, t) { return vbItems(s).filter((i) => !i.d && (!t || i.t === t)); }
export function ready(s, t) { return vbItems(s).filter((i) => !i.d && !i.x && (!t || i.t === t)); }
// Factions allied with the Vagabond that have warriors in a clearing (they fight and move with him).
export function vbAllies(s, cid, except = []) {
  const v = P(s, 'vagabond');
  if (!v || !v.vb) return [];
  return Object.entries(v.vb.rel).filter(([f, r]) => r === 'allied' && !except.includes(f) && warriors(s, cid, f) > 0).map(([f]) => f);
}
export async function damageItems(s, n, cid = null, except = []) {
  for (let k = 0; k < n; k++) {
    const opts = undamaged(s);
    const allies = cid === null ? [] : vbAllies(s, cid, except);
    if (!opts.length && !allies.length) return;
    const uniq = allies.map((f) => ({ id: `ally:${f}`, label: `Lose an allied ${fname(f)} warrior` }));
    for (const it of opts) { const key = it.t + (it.x ? 'x' : ''); if (!uniq.some((u) => u.id === key)) uniq.push({ id: key, label: `${it.t}${it.x ? ' (exhausted)' : ''}` }); }
    const pick = uniq.length === 1 ? uniq[0].id : await ask(s, 'vagabond', { type: 'damage', text: `Vagabond: take a hit on an item or an allied warrior (${n - k} hit${n - k > 1 ? 's' : ''}).`, options: uniq });
    if (pick.startsWith('ally:')) { const f = pick.slice(5); C(s, cid).w[f]--; log(s, `An allied ${fname(f)} warrior falls fighting beside the Vagabond.`); continue; }
    const it = opts.find((i) => i.t + (i.x ? 'x' : '') === pick);
    it.d = true;
    log(s, `Vagabond's ${it.t} is damaged.`);
  }
}

// ---------- Battle ----------
export function canBeAttacked(s, cid, def) { return attackable(s, cid, def); }

export async function battle(s, att, def, cid) {
  if (def === 'monster') return fightMonster(s, att, cid);
  if (allied(s, att, def)) { log(s, `${fname(att)} will not attack their allies, ${fname(def)}.`); return; }
  if (att === 'vagabond' || def === 'vagabond') usePawnAt(s, cid); // three witchers: the one standing here fights
  const suit = suitOf(cid);
  let fallen = 0; // soldiers lost in a battle between armies may leave a monster behind (Witcher ruleset)
  const A = P(s, att); const D = P(s, def);
  log(s, `${fname(att)} attack ${fname(def)} in ${cname(cid)}.`);
  oathCheck(s, att, def);
  const ctx = { battle: true };
  if (att === 'vagabond') ctx.hostileBefore = A.vb.rel[def] === 'hostile';
  const ctxDef = { battle: true };
  if (def === 'vagabond') ctxDef.hostileBefore = D.vb.rel[att] === 'hostile';
  // Ambush
  if (!crafted(s, att, 'scouting_party')) {
    const amb = D.hand.filter((c) => c.key === 'ambush' && matches(c, suit));
    if (amb.length) {
      const id = await ask(s, def, { type: 'ambush', cid, att, text: `${fname(att)} attack you in ${cname(cid)}. Play an ambush?`, options: [...amb.map((c) => ({ id: c.id, label: `Ambush (${c.suit})`, card: c.id })), { id: 'no', label: 'No ambush' }] });
      if (id !== 'no') {
        note(s, { k: 'play', f: def, card: cardCopy(D.hand.find((c) => c.id === id)), verb: 'ambush' });
        spend(s, def, id);
        log(s, `${fname(def)} spring an ambush!`);
        await fx(s, { k: 'ambush', cid, f: def });
        const counter = A.hand.filter((c) => c.key === 'ambush' && matches(c, suit));
        let cancelled = false;
        if (counter.length) {
          const cid2 = await ask(s, att, { type: 'counterAmbush', text: 'You are ambushed! Counter with your own ambush?', options: [...counter.map((c) => ({ id: c.id, label: `Counter-ambush (${c.suit})`, card: c.id })), { id: 'no', label: 'No' }] });
          if (cid2 !== 'no') { note(s, { k: 'play', f: att, card: cardCopy(A.hand.find((c) => c.id === cid2)), verb: 'counter' }); spend(s, att, cid2); cancelled = true; log(s, `${fname(att)} cancel the ambush.`); }
        }
        if (!cancelled) {
          fallen += (await applyHits(s, att, cid, 2, def, ctxDef)).w;
          await step(s);
          if (att !== 'vagabond' && warriors(s, cid, att) === 0) { log(s, 'The attack is broken by the ambush.'); if (att !== 'vagabond' && def !== 'vagabond' && att !== 'wildhunt' && def !== 'wildhunt') await spawnFromBattle(s, cid, fallen); return; }
        }
      }
    }
  }
  if (!hasPieces(s, cid, def)) return;
  // Roll
  const d1 = rint(s, 4); const d2 = rint(s, 4);
  const hi = Math.max(d1, d2); const lo = Math.min(d1, d2);
  let aRoll = hi; let dRoll = lo;
  if (def === 'alliance') { aRoll = lo; dRoll = hi; }
  // An Allied Vagabond counts allied warriors in the clearing as his own fighters.
  const strength = (f) => f === 'wildhunt' ? huntStrength(s, cid) : (f === 'skellige' && C(s, cid).tok.some((t) => t.t === 'jarl') ? warriors(s, cid, f) + 2 : f === 'vagabond' ? undamaged(s, 'sword').length + vbAllies(s, cid, [att, def]).reduce((t, g) => t + warriors(s, cid, g), 0) : warriors(s, cid, f));
  let aRolled = Math.min(aRoll, strength(att));
  let dRolled = Math.min(dRoll, strength(def));
  let aExtra = 0; let dExtra = 0;
  if (strength(def) === 0) aExtra++;
  if (trio(s) && ((att === 'vagabond' && def === 'wildhunt') || (att === 'wildhunt' && def === 'vagabond'))) { if (att === 'vagabond') aExtra++; else dExtra++; } // witchers deal one hit more to the Hunt
  aExtra += battleExtra(s, att, cid);
  if (att === 'eyrie' && A.ey.leader === 'commander') aExtra++;
  // Novigrad's walls: the Guilds' sellswords defending their home city deal one hit more (GUILDS.walls).
  // The treasury: forts and upgrades (js/treasury.js).
  { const tb = battleBonus(s, att, def, cid); if (tb.a || tb.d) { aExtra += tb.a; dExtra += tb.d; log(s, `${tb.why.join(', ')}: ${tb.a ? `${fname(att)} +${tb.a}` : ''}${tb.a && tb.d ? ', ' : ''}${tb.d ? `${fname(def)} +${tb.d}` : ''}.`); } }
  if (def === 'guilds' && GUILDS.walls && warriors(s, cid, 'guilds') && THEME.start && cid === THEME.start.guildsHome) { dExtra += GUILDS.walls; log(s, 'Novigrad\'s walls hold: the sellswords deal a hit more.'); }
  // Proposal (js/proposals.js): Nilfgaard's forts give its defenders one hit more.
  if (def === 'marquise' && warriors(s, cid, 'marquise') && fortAt(s, cid) && proposed(s, 'nilForts')) { dExtra++; log(s, 'The fort\'s crossbowmen add a hit.'); }
  if (def === 'eyrie' && warriors(s, cid, 'eyrie') && tretogorWalls(s, cid)) { dExtra++; log(s, 'Tretogor\'s walls add a hit.'); } // quests: the defender of the North at home
  if (strength(att) === 0) aExtra = 0; if (strength(def) === 0) dExtra = 0; // no soldiers there, no extra hits
  await fx(s, { k: 'battle', cid, att, def, hi, lo, attHigh: def !== 'alliance', aHits: aRolled + aExtra, dHits: dRolled + dExtra, aDie: aRoll, dDie: dRoll, aRolled, dRolled, aExtra, dExtra });
  log(s, `Rolled ${hi} and ${lo}: ${fname(att)} ${aRolled} hit${aRolled === 1 ? '' : 's'}, ${fname(def)} ${dRolled}.${aExtra ? ` (+${aExtra} extra for attacker)` : ''}${dExtra ? ` (+${dExtra} extra for defender)` : ''}`);
  // Optional cards
  if (crafted(s, def, 'sappers') && strength(def) > 0) {
    const a = await ask(s, def, { type: 'sappers', text: 'Discard Sappers to deal an extra hit?', options: [{ id: 'yes', label: 'Use Sappers' }, { id: 'no', label: 'No' }] });
    if (a === 'yes') { dropCrafted(s, def, 'sappers'); dExtra++; log(s, `${fname(def)} use Sappers.`); }
  }
  if (crafted(s, att, 'brutal_tactics')) {
    const a = await ask(s, att, { type: 'brutal', text: 'Use Brutal Tactics: extra hit, defender scores 1 VP?', options: [{ id: 'yes', label: 'Use Brutal Tactics' }, { id: 'no', label: 'No' }] });
    if (a === 'yes') { aExtra++; addVP(s, def, 1, 'Brutal Tactics'); }
  }
  if (dRolled > 0 && crafted(s, att, 'armorers')) {
    const a = await ask(s, att, { type: 'armorers', incoming: dRolled, text: `Discard Armorers to ignore ${dRolled} rolled hit(s)?`, options: [{ id: 'yes', label: 'Use Armorers' }, { id: 'no', label: 'No' }] });
    if (a === 'yes') { dropCrafted(s, att, 'armorers'); dRolled = 0; log(s, `${fname(att)} use Armorers.`); }
  }
  if (aRolled > 0 && crafted(s, def, 'armorers')) {
    const a = await ask(s, def, { type: 'armorers', incoming: aRolled, text: `Discard Armorers to ignore ${aRolled} rolled hit(s)?`, options: [{ id: 'yes', label: 'Use Armorers' }, { id: 'no', label: 'No' }] });
    if (a === 'yes') { dropCrafted(s, def, 'armorers'); aRolled = 0; log(s, `${fname(def)} use Armorers.`); }
  }
  // Extra hits (upgrades, forts, walls, cards, the Jarl...) only count for a side with soldiers in the fight;
  // the defenceless +1 is the attacker's and stays.
  if (strength(att) === 0) aExtra = 0;
  if (strength(def) === 0) dExtra = 0;
  ctx.defending = true;
  fallen += (await applyHits(s, def, cid, aRolled + aExtra, att, ctx)).w;
  fallen += (await applyHits(s, att, cid, dRolled + dExtra, def, ctxDef)).w;
  await afterBattle(s, att, def, cid);
  await step(s);
  if (att !== 'vagabond' && def !== 'vagabond' && att !== 'wildhunt' && def !== 'wildhunt') await spawnFromBattle(s, cid, fallen);
}

// Faction hooks the new campaign factions fill in (skellige.js, mahakam.js, ...), kept here so the
// engine needn't import them: extra attack hits, and what happens after a battle or a removal.
export const HOOKS = { battleExtra: [], afterBattle: [], removed: [], discard: [] };
function battleExtra(s, att, cid) { return HOOKS.battleExtra.reduce((t, h) => t + (h(s, att, cid) || 0), 0); }
async function afterBattle(s, att, def, cid) { for (const h of HOOKS.afterBattle) await h(s, att, def, cid); }

export function dropCrafted(s, f, key) {
  const p = P(s, f);
  const i = p.crafted.indexOf(key);
  if (i >= 0) { p.crafted.splice(i, 1); const c = p.craftedCards?.find((x) => x.key === key); if (c) { p.craftedCards.splice(p.craftedCards.indexOf(c), 1); discard(s, c); } }
}

export function battleTargets(s, f, cid) { return enemiesIn(s, cid, f); }

// ---------- Crafting ----------
export function craftCapacity(s, f) {
  const cap = { fox: 0, rabbit: 0, mouse: 0 };
  for (const c of s.board) {
    const suit = suitOf(c.id);
    if (f === 'marquise') cap[suit] += c.b.filter((b) => b && b.f === f && b.t === 'workshop').length;
    if (f === 'eyrie') cap[suit] += c.b.filter((b) => b && b.f === f && b.t === 'roost').length;
    if (f === 'alliance') cap[suit] += c.tok.filter((t) => t.f === f && t.t === 'symp').length;
    const piece = { guilds: 'trade', church: 'temple', mahakam: 'market', skellige: 'longhall' }[f];
    if (piece) cap[suit] += c.b.filter((b) => b && b.f === f && b.t === piece).length + (f === 'church' ? c.tok.filter((k) => k.f === f && k.t === piece).length : 0);
  }
  if (f === 'vagabond') {
    const v = P(s, f);
    if (v.vb.loc.k === 'c') cap[suitOf(v.vb.loc.id)] += ready(s, 'hammer').length;
  }
  const used = s.ts.craftUsed || {};
  for (const k of SUITS) cap[k] -= used[k] || 0;
  return cap;
}
export function costFits(cost, cap) {
  if (!cost) return false;
  const need = { fox: 0, rabbit: 0, mouse: 0 }; let any = 0;
  for (const c of cost) { if (c === 'any') any++; else need[c]++; }
  let spare = 0;
  for (const k of SUITS) { if (cap[k] < need[k]) return false; spare += cap[k] - need[k]; }
  return spare >= any;
}
export function canCraft(s, f, card, cap = craftCapacity(s, f)) {
  const info = CARD_INFO[card.key];
  if (!card.cost) return false;
  if (info.kind === 'item' && s.items[info.item] <= 0) return false;
  if (info.kind === 'persistent' && crafted(s, f, card.key)) return false;
  return costFits(card.cost, cap);
}
export function craftActions(s, f, group = 'Craft') {
  const cap = craftCapacity(s, f);
  // Show what's left to craft with this turn, e.g. "Craft (1 fox, 2 mouse left)".
  const left = SUITS.filter((k) => cap[k] > 0).map((k) => `${cap[k]} ${k}`).join(', ');
  const label = left ? `${group} (${left} left)` : group;
  return P(s, f).hand.filter((c) => canCraft(s, f, c, cap)).map((c) => ({
    type: 'craft', card: c.id, path: [{ v: group, label }, { v: 'c' + c.id, label: cardLabel(c), card: c.id }],
  }));
}
export async function doCraft(s, f, cardId) {
  const p = P(s, f);
  const card = p.hand.find((c) => c.id === cardId);
  const info = CARD_INFO[card.key];
  const cap = craftCapacity(s, f);
  const used = s.ts.craftUsed || (s.ts.craftUsed = {});
  const anyN = card.cost.filter((c) => c === 'any').length;
  for (const c of card.cost) if (c !== 'any') { used[c] = (used[c] || 0) + 1; cap[c]--; }
  for (let i = 0; i < anyN; i++) { const k = SUITS.slice().sort((a, b) => cap[b] - cap[a])[0]; used[k] = (used[k] || 0) + 1; cap[k]--; }
  if (f === 'vagabond') {
    let n = card.cost.length;
    for (const it of ready(s, 'hammer')) { if (n-- <= 0) break; it.x = true; }
  }
  takeFromHand(s, f, cardId);
  note(s, { k: 'play', f, card: cardCopy(card), verb: 'craft' });
  log(s, `${fname(f)} craft ${info.name}.`);
  await fx(s, { k: 'craft', f });
  if (info.kind === 'item') {
    s.items[info.item]--;
    if (f === 'vagabond') p.vb.items.push({ t: info.item, x: false, d: false }); else p.items.push(info.item);
    discard(s, card);
    const pts = f === 'eyrie' && p.ey.leader !== 'builder' ? (s.opts?.exportsVP ?? (s.opts?.ruleset === 'witcher' ? 2 : 1)) : info.vp;
    addVP(s, f, pts, `crafted ${info.item}`);
  } else if (info.kind === 'persistent') {
    p.crafted.push(card.key);
    (p.craftedCards || (p.craftedCards = [])).push(card);
  } else if (info.kind === 'favor') {
    discard(s, card);
    await favor(s, f, info.suit);
  }
  await step(s);
}

async function favor(s, f, suit) {
  log(s, `${fname(f)} call in a favor in ${suit} clearings!`);
  for (const c of s.board) {
    if (suitOf(c.id) !== suit) continue;
    for (const p of s.players) {
      const g = p.f;
      if (g === f || g === 'vagabond' || allied(s, f, g)) continue;
      const w = c.w[g] || 0;
      c.w[g] = 0; fell(s, c.id, g, w, undefined, f);
      let other = 0;
      for (let i = 0; i < c.b.length; i++) if (c.b[i] && c.b[i].f === g) { await removePieceAt(s, c.id, 'b', i, f); other++; }
      for (let i = c.tok.length - 1; i >= 0; i--) if (c.tok[i].f === g && !palaceFixed(s, c.tok[i])) { await removePieceAt(s, c.id, 't', i, f); other++; }
      if (w || other) await afterRemoval(s, g, c.id, w, other, f, {});
    }
  }
}

// ---------- Common daylight/birdsong/evening options ----------
export function commonDaylightActions(s, f) {
  const p = P(s, f); const acts = [];
  if (f !== 'vagabond' && !p.dominance && p.vp >= 10) {
    for (const c of p.hand.filter((c) => c.key === 'dominance')) acts.push({ type: 'domPlay', card: c.id, path: [{ v: 'Dominance', label: 'Activate dominance' }, { v: 'd' + c.id, label: `Dominance (${c.suit})`, card: c.id }] });
  }
  // The Vagabond plays dominance to form a coalition with the player in last place (Law 3.3.1).
  if (f === 'vagabond' && !p.coalition && p.vp >= 10) {
    const low = Math.min(...s.players.filter((o) => o.f !== f).map((o) => o.vp));
    const partners = s.players.filter((o) => o.f !== f && o.vp === low && !o.dominance);
    for (const c of p.hand.filter((k) => k.key === 'dominance')) for (const o of partners) acts.push({ type: 'coalition', card: c.id, partner: o.f, path: [{ v: 'Coalition', label: 'Form a coalition' }, { v: 'd' + c.id, label: `Spend ${c.suit} dominance`, card: c.id }, { v: o.f, label: `With the ${fname(o.f)} (${o.vp} VP)` }] });
  }
  for (const d of s.domAvail) {
    for (const c of p.hand.filter((c) => c.suit === d.suit && c.key !== 'dominance')) acts.push({ type: 'domTake', dom: d.id, card: c.id, path: [{ v: 'TakeDom', label: 'Take a dominance card' }, { v: 'd' + d.id, label: `${d.suit} dominance` }, { v: 'c' + c.id, label: `Spend ${cardLabel(c)}`, card: c.id }] });
  }
  if (crafted(s, f, 'tax_collector') && !s.ts.taxUsed && f !== 'vagabond') {
    for (const c of s.board) if (warriors(s, c.id, f)) acts.push({ type: 'tax', cid: c.id, path: [{ v: 'Tax', label: 'Tax Collector' }, { v: 'c' + c.id, label: cname(c.id), clearing: c.id }] });
  }
  if (crafted(s, f, 'codebreakers') && !s.ts.codeUsed) {
    for (const o of s.players) if (o.f !== f) acts.push({ type: 'code', target: o.f, path: [{ v: 'Code', label: 'Codebreakers' }, { v: o.f, label: fname(o.f) }] });
  }
  // A player may throw away a Lasting card they crafted (bots never do).
  if (p.human) for (const key of p.crafted) acts.push({ type: 'unCraft', key, path: [{ v: 'Unlast', label: 'Discard a Lasting card' }, { v: 'k' + key, label: CARD_INFO[key] ? CARD_INFO[key].name : key }] });
  acts.push(...dealActions(s, f));
  acts.push(...treasuryActions(s, f)); // the campaign's treasury (js/treasury.js)
  acts.push(...diploActions(s, f)); // envoys, once 100 Prestige is reached (js/diplomacy.js)
  acts.push(...prestigeActions(s, f)); // sellswords, unrest, ransom (js/diplomacy.js)
  return acts;
}
export async function applyCommon(s, f, a) {
  const p = P(s, f);
  if (await applyDeal(s, f, a)) return true;
  if (await applyTreasury(s, f, a)) return true;
  if (await applyDiplo(s, f, a)) return true;
  if (await applyPrestige(s, f, a)) return true;
  if (a.type === 'unCraft') {
    dropCrafted(s, f, a.key);
    log(s, `${fname(f)} discard ${CARD_INFO[a.key] ? CARD_INFO[a.key].name : a.key}.`);
    return true;
  }
  if (a.type === 'domPlay') {
    const c = takeFromHand(s, f, a.card);
    note(s, { k: 'play', f, card: cardCopy(c), verb: 'dominance' });
    p.dominance = c.suit; p.domCard = c;
    log(s, `${fname(f)} activate ${c.suit} dominance! They no longer score points.`);
    return true;
  }
  if (a.type === 'coalition') {
    const c = takeFromHand(s, f, a.card);
    note(s, { k: 'play', f, card: cardCopy(c), verb: 'coalition' });
    p.coalition = a.partner; p.domCard = c;
    log(s, `The Vagabond forms a coalition with the ${fname(a.partner)}! He stops scoring and wins if they win.`);
    return true;
  }
  if (a.type === 'domTake') {
    spend(s, f, a.card);
    const i = s.domAvail.findIndex((d) => d.id === a.dom);
    p.hand.push(s.domAvail.splice(i, 1)[0]);
    log(s, `${fname(f)} take a dominance card.`);
    return true;
  }
  if (a.type === 'tax') {
    C(s, a.cid).w[f]--; draw(s, f, 1); s.ts.taxUsed = true;
    log(s, `${fname(f)} use Tax Collector in ${cname(a.cid)}.`);
    return true;
  }
  if (a.type === 'code') {
    s.ts.codeUsed = true;
    const hand = P(s, a.target).hand.map(cardLabel).join(', ') || 'nothing';
    log(s, `${fname(f)} read the ${fname(a.target)} hand${p.human ? `: ${hand}` : ''}.`);
    return true;
  }
  return false;
}

export function dominanceMet(s, f) {
  const p = P(s, f);
  if (!p.dominance) return false;
  if (p.dominance === 'bird') return (rules(s, 0, f) && rules(s, 2, f)) || (rules(s, 1, f) && rules(s, 3, f));
  return s.board.filter((c) => suitOf(c.id) === p.dominance && rules(s, c.id, f)).length >= RULES.domCount;
}

export async function birdsongCommon(s, f) {
  const p = P(s, f);
  if (dominanceMet(s, f)) { setWinner(s, f, `${p.dominance} dominance`); throw new GameOver(f); }
  if (crafted(s, f, 'better_burrow_bank')) {
    const others = s.players.filter((o) => o.f !== f);
    const t = await ask(s, f, { type: 'burrowBank', text: 'Better Burrow Bank: choose another player to also draw a card.', options: others.map((o) => ({ id: o.f, label: fname(o.f) })) });
    draw(s, f, 1); draw(s, t, 1);
    log(s, `Better Burrow Bank: ${fname(f)} and ${fname(t)} draw a card.`);
  }
  if (crafted(s, f, 'royal_claim')) {
    const n = s.board.filter((c) => rules(s, c.id, f)).length;
    const a = await ask(s, f, { type: 'royalClaim', n, text: `Discard Royal Claim to score ${n} VP?`, options: [{ id: 'yes', label: `Score ${n} VP` }, { id: 'no', label: 'Not yet' }] });
    if (a === 'yes') { dropCrafted(s, f, 'royal_claim'); addVP(s, f, n, 'Royal Claim'); }
  }
  if (crafted(s, f, 'stand_and_deliver')) {
    const others = s.players.filter((o) => o.f !== f && o.hand.length);
    if (others.length) {
      const t = await ask(s, f, { type: 'standDeliver', text: 'Stand and Deliver: take a random card from…', options: [...others.map((o) => ({ id: o.f, label: `${fname(o.f)} (${o.hand.length} cards)` })), { id: 'no', label: 'Skip' }] });
      if (t !== 'no') {
        const o = P(s, t);
        const c = o.hand.splice(rint(s, o.hand.length), 1)[0];
        p.hand.push(c);
        log(s, `Stand and Deliver: ${fname(f)} take a card from ${fname(t)}.`);
        addVP(s, t, 1, 'Stand and Deliver');
      }
    }
  }
}

export async function commandWarren(s, f) {
  if (!crafted(s, f, 'command_warren')) return;
  const opts = [];
  for (const c of s.board) {
    if (f === 'vagabond' ? !vbAt(s, c.id) || !ready(s, 'sword').length : !warriors(s, c.id, f)) continue;
    for (const d of battleTargets(s, f, c.id)) opts.push({ id: `${c.id}:${d}`, label: `Attack ${fname(d)} in ${cname(c.id)}`, clearing: c.id });
  }
  if (!opts.length) return;
  opts.push({ id: 'no', label: 'No battle' });
  const a = await ask(s, f, { type: 'commandWarren', text: 'Command Warren: initiate a battle?', options: opts });
  if (a === 'no') return;
  const [cid, d] = a.split(':');
  await battle(s, f, d, +cid);
}

export async function cobbler(s, f) {
  if (!crafted(s, f, 'cobbler') || f === 'vagabond') return;
  const acts = moveActions(s, f, 'Cobbler move');
  if (!acts.length) return;
  acts.push({ type: 'skip', end: true, path: [{ v: 'skip', label: 'Skip Cobbler' }] });
  const a = await chooseAction(s, f, acts, 'Cobbler: take a move?', { cobbler: true });
  if (a && a.type === 'move') await moveWarriors(s, f, a.from, a.to, a.n);
}

export function endAction(label = 'End phase') { return { type: 'end', end: true, path: [{ v: 'end', label, tone: 'end' }] }; }

export function forestName(id) { return `Forest ${String.fromCharCode(65 + id)}`; }
export { FORESTS, EYRIE };
