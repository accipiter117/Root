// The diplomacy screen (campaign with quests; Matthew, 8 Dec 2026): the two rulers face each other in
// close up, as in Civilization VI's leader screen. Your ruler stands left, theirs right and speaks; below
// is the table where each side's offer is set (cards, coin, a truce, an alliance, a war pact against a
// third faction). Their reply is weighed live (diplomacy.js verdict), "What would it take?" adds what
// they want, and Propose sends it for the Prestige fee shown. The same screen shows a bot's offer to you.
import { FACTIONS } from './data.js';
import { THEME, tx } from './theme.js';
import { sigil } from './sigils.js';
import { idleHref } from './spriteset.js';
import { loadCourt, courtFrame, courtLen, courtHas } from './court.js';
import { coins } from './treasury.js';
import { allyOf, allied, swornEnemies } from './relations.js';
import { pactBetween } from './deals.js';
import { attitude, moodOf, blank, feeOf, verdict, sweeten, describe, problem, warsOf, canTalk, TRUCE_ROUNDS, WAR_ROUNDS, ENVOYS, dip, UNLOCK } from './diplomacy.js';

export const RULER = { marquise: 'ruler-nilfgaard', eyrie: 'ruler-redania', alliance: 'ruler-elves', guilds: 'ruler-guilds', church: 'ruler-church', mahakam: 'ruler-mahakam', skellige: 'ruler-skellige' };
const TITLE = { marquise: 'The Emperor in the Sun', eyrie: 'The King of Redania', alliance: 'The King of the Free Elves', guilds: 'The Guildmaster of Novigrad', church: 'The Hierarch of the Eternal Fire', mahakam: 'The Elder of Mahakam', skellige: 'The Jarl of Skellige', vagabond: 'Geralt of Rivia' };
// What each ruler says: greeting, yes, no, and when you have nothing to offer them.
const LINES = {
  marquise: ['The Empire listens. Briefly.', 'It pleases the Emperor to agree.', 'The Emperor declines. Do not ask again soon.'],
  eyrie: ['Speak, and be quick about it. A king has wars to win.', 'Agreed. Redania remembers its friends.', 'No. Redania bends the knee to nobody.'],
  alliance: ["Speak, dh'oine. The forest is listening.", 'So be it. For now, our arrows look elsewhere.', 'No. We have heard human promises before.'],
  guilds: ['Business, then. Everything has a price.', 'A fair trade. The ledgers will show it.', 'The numbers do not add up. No.'],
  church: ['The Eternal Fire hears you, sinner.', 'The Fire blesses this pact.', 'The Fire does not bargain with heretics.'],
  mahakam: ['Out with it. The forges do not stoke themselves.', 'Done, and a dwarf keeps his word.', 'Not a chance, not for all the gold in the mountain.'],
  skellige: ['Say your piece over the mead, then.', 'Ha! Agreed. Let the skalds sing of it.', 'The clans say no. Sail home.'],
  vagabond: ['Witchers do not take sides. But talk.', 'Fine. Coin is coin.', 'No. Not my fight.'],
};
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (t) => esc(tx(String(t)));
const name = (f) => (FACTIONS[f] ? FACTIONS[f].name : f);

let ST = null; let raf = 0;
function figHref(f, anim, i, t) {
  if (f === 'vagabond') return idleHref('vagabond', Math.floor(t / 150) % 16, 0);
  const id = RULER[f]; if (!id || !courtHas(id)) return null;
  const len = courtLen(id, anim) || 1;
  return courtFrame(id, anim, anim === 'command' || anim === 'kneel' ? Math.min(len - 1, i) : i % len);
}
function tick(t) {
  if (!ST) return;
  for (const side of ['me', 'them']) {
    const im = $('dip-' + side); if (!im) continue;
    const f = side === 'me' ? ST.me : ST.them; const a = ST.anim[side];
    const ms = a.anim === 'speak' ? 140 : a.anim === 'command' || a.anim === 'kneel' ? 120 : 150;
    if (a.until && t > a.until) { a.anim = 'idle'; a.until = 0; a.t0 = t; }
    const href = figHref(f, a.anim, Math.floor((t - a.t0) / ms), t);
    if (href && im.getAttribute('src') !== href) im.setAttribute('src', href);
  }
  raf = requestAnimationFrame(tick);
}
function act(side, anim, ms) { const a = ST.anim[side]; a.anim = anim; a.t0 = performance.now(); a.until = ms ? performance.now() + ms : 0; }
const say = (txt, anim = 'speak', ms = 1800) => { ST.line = txt; act('them', anim, ms); };

/** Open the screen. mode 'propose' (resolve(json | 'cancel')) or 'offer' (resolve('yes'|'no')). */
export function openDiplomacy(S, me, mode, offer, resolve) {
  loadCourt().then(() => { if (ST) draw(S); });
  const talkable = S.players.map((p) => p.f).filter((f) => f !== me && f !== 'wildhunt');
  const them = mode === 'offer' ? offer.from : (ST && talkable.includes(ST.them) ? ST.them : talkable[0]);
  ST = { S, me, them, mode, offer, resolve, prop: mode === 'offer' ? offer : blank(me, them), line: '', anim: { me: { anim: 'idle', t0: 0 }, them: { anim: 'idle', t0: 0 } } };
  ST.line = mode === 'offer' ? `${(LINES[them] || LINES.eyrie)[0]} We propose ${describe(offer)}.` : (LINES[them] || LINES.eyrie)[0];
  $('dipPop').classList.remove('hidden');
  document.body.classList.add('dipOpen');
  act('them', 'speak', 2000);
  draw(S);
  cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
}
function close(val) {
  const r = ST && ST.resolve; ST = null; cancelAnimationFrame(raf);
  $('dipPop').classList.add('hidden'); document.body.classList.remove('dipOpen');
  if (r) r(val);
}
const stepper = (side, k, v, max) => `<span class="dp-step"><button data-dp="${side}:${k}:-">&minus;</button><b>${v}</b><button data-dp="${side}:${k}:+" ${v >= max ? 'disabled' : ''}>+</button></span>`;
function draw(S) {
  const { me, them, prop: p, mode } = ST; const offerMode = mode === 'offer';
  const pMe = S.players.find((x) => x.f === me); const pThem = S.players.find((x) => x.f === them);
  const v = offerMode ? null : verdict(S, p);
  const att = attitude(S, them, me);
  const list = S.players.map((x) => x.f).filter((f) => f !== me && f !== 'wildhunt').map((f) => {
    const a = attitude(S, f, me); const tags = [allied(S, f, me) ? 'Ally' : '', pactBetween(S, f, me) ? 'Truce' : '', swornEnemies(S, f, me) ? 'Sworn enemy' : '', ...warsOf(S, f).map((w) => `At war: ${name(w.target)}`)].filter(Boolean);
    return `<button class="dp-f${f === them ? ' on' : ''}" data-dpf="${f}" ${offerMode ? 'disabled' : ''}>${sigil(f, FACTIONS[f].color, 26, THEME.id === 'witcher')}<span><b>${T(name(f))}</b><small>${moodOf(a)}${tags.length ? ' · ' + T(tags.join(', ')) : ''}</small></span></button>`;
  }).join('');
  const fig = (side, f) => `<div class="dp-stage ${side}"><img id="dip-${side}" class="dp-fig${side === 'them' ? ' flip' : ''}" alt=""><div class="dp-name">${T(TITLE[f] || name(f))}<small>${T(name(f))}</small></div></div>`;
  const wars = S.players.map((x) => x.f).filter((f) => f !== me && f !== them && f !== 'wildhunt');
  const items = (side) => {
    // In an offer the proposal is theirs: what they give comes to you, and what they ask you give.
    const who = side === 'give' ? pMe : pThem; const o = offerMode ? p[side === 'give' ? 'get' : 'give'] : p[side];
    const coinMax = coins(S, who.f);
    return `<div class="dp-col"><h4>${side === 'give' ? 'You give' : `${T(name(them))} give`}</h4>
      <div class="dp-row"><span>Cards <small>(their least useful)</small></span>${offerMode ? `<b>${o.cards}</b>` : stepper(side, 'cards', o.cards, who.hand.length)}</div>
      <div class="dp-row"><span>Coin <small>(${coinMax} held)</small></span>${offerMode ? `<b>${o.coin}</b>` : stepper(side, 'coin', o.coin, coinMax)}</div></div>`;
  };
  const terms = offerMode ? `<div class="dp-terms"><p>${esc(describe(p))}</p></div>` : `<div class="dp-terms">
      <label><input type="checkbox" data-dpt="truce" ${p.truce ? 'checked' : ''}> Truce for ${TRUCE_ROUNDS} rounds</label>
      <label><input type="checkbox" data-dpt="alliance" ${p.alliance ? 'checked' : ''}> Alliance</label>
      <label>War pact: they march on <select data-dpw>${['', ...wars].map((f) => `<option value="${f}" ${p.war === f ? 'selected' : ''}>${f ? T(name(f)) : 'nobody'}</option>`).join('')}</select> for ${WAR_ROUNDS} rounds</label>
      <label><input type="checkbox" data-dpt="join" ${p.join ? 'checked' : ''} ${p.war ? '' : 'disabled'}> and you march with them</label></div>`;
  const locked = !offerMode && !canTalk(S, me);
  const left = `${ENVOYS - ((dip(S).sent || {})[me] || 0)} envoy${ENVOYS - ((dip(S).sent || {})[me] || 0) === 1 ? '' : 's'} left this Day`;
  const foot = offerMode
    ? `<div class="dp-foot"><button class="dp-no" data-dpa="no">Refuse</button><button class="dp-yes" data-dpa="yes">Accept</button></div>`
    : `<div class="dp-foot"><span class="dp-verdict ${v.ok ? 'ok' : ''}">${locked ? `Diplomacy opens at ${UNLOCK} Prestige (you have ${pMe.vp}).` : T(v.text)}</span>
        <span class="dp-fee">Fee ${feeOf(p)} Prestige · a refusal costs 1 · ${left}</span>
        <button data-dpa="take" ${locked ? 'disabled' : ''}>What would it take?</button><button data-dpa="cancel">Close</button><button class="dp-yes" data-dpa="send" ${locked || problem(S, p) ? 'disabled' : ''}>Propose</button></div>`;
  $('dipPop').innerHTML = `<div class="dp-box"><div class="dp-list">${list}</div><div class="dp-main">
    <div class="dp-scene">${fig('me', me)}<div class="dp-say"><div class="dp-mood">${T(name(them))} feel <b>${moodOf(att).toLowerCase()}</b> towards you</div><p>${esc(ST.line)}</p></div>${fig('them', them)}</div>
    <div class="dp-table">${items('give')}${terms}${items('get')}</div>${foot}</div></div>`;
}
document.addEventListener('click', (e) => {
  if (!ST) return; const S = ST.S;
  const f = e.target.closest('[data-dpf]'); if (f) { ST.them = f.dataset.dpf; ST.prop = blank(ST.me, ST.them); ST.line = (LINES[ST.them] || LINES.eyrie)[0]; act('them', 'speak', 1600); draw(S); return; }
  const st = e.target.closest('[data-dp]');
  if (st) { const [side, k, d] = st.dataset.dp.split(':'); const step = k === 'coin' ? 1 : 1; ST.prop[side][k] = Math.max(0, ST.prop[side][k] + (d === '+' ? step : -step)); draw(S); return; }
  const a = e.target.closest('[data-dpa]'); if (!a) return;
  const k = a.dataset.dpa;
  if (k === 'cancel') return close(ST.mode === 'offer' ? 'no' : 'cancel');
  if (k === 'yes' || k === 'no') { act('me', k === 'yes' ? 'command' : 'idle', 1200); return close(k); }
  if (k === 'take') {
    const q = sweeten(S, { ...ST.prop }, 4, 12);
    if (q) { ST.prop = q; say('That would do.'); } else say((LINES[ST.them] || LINES.eyrie)[2], 'command', 1500);
    draw(S); return;
  }
  if (k === 'send') { const p = { ...ST.prop }; return close(JSON.stringify(p)); }
});
document.addEventListener('change', (e) => {
  if (!ST) return;
  const t = e.target.closest('[data-dpt]'); if (t) { ST.prop[t.dataset.dpt] = t.checked; if (t.dataset.dpt === 'join' && !ST.prop.war) ST.prop.join = false; draw(ST.S); return; }
  const w = e.target.closest('[data-dpw]'); if (w) { ST.prop.war = w.value || null; if (!ST.prop.war) ST.prop.join = false; draw(ST.S); }
});
document.addEventListener('keydown', (e) => { if (ST && e.key === 'Escape') { e.stopPropagation(); close(ST.mode === 'offer' ? 'no' : 'cancel'); } }, true);
export const dipShowing = () => !!ST;
/** Say the ruler's answer after a proposal (from the diplo fx). */
export const RULER_LINES = LINES;
