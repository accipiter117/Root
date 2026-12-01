import { CLEARINGS, PATHS, RIVERS, FORESTS, FACTIONS, CARD_INFO, SUIT_ICON, ITEM_ICON, EYRIE, MARQUISE, VAGABOND } from './data.js';
import { ctl, Restart, P, countOnMap, cardName, forestName } from './engine.js';
import { createGame, runSetup, playLoop, snapshot, restore, ORDER } from './game.js';
import { relLabel } from './vagabond.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'woodland-save-v1';
let S = null; // game state
let pending = null; // { prompt, f, resolve, reject }
let turnSnap = null;
let delay = +($('speed').value);

const SUITC = { fox: 'var(--fox)', rabbit: 'var(--rabbit)', mouse: 'var(--mouse)', bird: 'var(--bird)' };
const SUITFILL = { fox: '#f2b4a4', rabbit: '#f6e2a0', mouse: '#f6c79c' };
const BLD = { sawmill: '🪚', workshop: '🔧', recruiter: '⛺', roost: '🪺', base: '✊', ruin: '🏚️' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// ---------------- Rendering ----------------
function hotSets() {
  const hc = new Map(); const hf = new Map(); const hk = new Map();
  if (!pending) return { hc, hf, hk };
  for (const o of pending.prompt.options) {
    if (o.clearing !== undefined && o.clearing !== null) { if (!hc.has(o.clearing)) hc.set(o.clearing, []); hc.get(o.clearing).push(o.id); }
    if (o.forest !== undefined && o.forest !== null) hf.set(o.forest, o.id);
    if (o.card !== undefined && o.card !== null) hk.set(o.card, o.id);
  }
  return { hc, hf, hk };
}

function renderMap() {
  const { hc, hf } = hotSets();
  let h = '<rect x="0" y="0" width="4600" height="4400" rx="120" fill="#e9dcbc"/>';
  for (const f of FORESTS) h += `<g class="forest ${hf.has(f.id) ? 'hot' : ''}" data-forest="${f.id}"><circle cx="${f.x}" cy="${f.y}" r="170" fill="#9cbf86" opacity=".75"/><text x="${f.x}" y="${f.y + 40}" class="ico" font-size="120">🌲</text></g>`;
  for (const [a, b] of RIVERS) h += `<line class="river" x1="${CLEARINGS[a].x}" y1="${CLEARINGS[a].y}" x2="${CLEARINGS[b].x}" y2="${CLEARINGS[b].y}"/>`;
  for (const [a, b] of PATHS) h += `<line class="path" x1="${CLEARINGS[a].x}" y1="${CLEARINGS[a].y}" x2="${CLEARINGS[b].x}" y2="${CLEARINGS[b].y}"/>`;
  for (const c of CLEARINGS) {
    const st = S.board[c.id];
    const R = 330;
    h += `<g class="clr ${hc.has(c.id) ? 'hot' : ''}" data-clearing="${c.id}">`;
    h += `<circle class="disc" cx="${c.x}" cy="${c.y}" r="${R}" fill="${SUITFILL[c.suit]}"/>`;
    h += `<text x="${c.x - R + 20}" y="${c.y - R + 60}" class="ico" font-size="150">${SUIT_ICON[c.suit]}</text>`;
    h += `<text x="${c.x + R - 40}" y="${c.y - R + 80}" class="lbl" text-anchor="middle">${c.id + 1}</text>`;
    // slots
    const n = st.b.length; const sw = 170; const x0 = c.x - (n * sw + (n - 1) * 20) / 2;
    st.b.forEach((b, i) => {
      const x = x0 + i * (sw + 20); const y = c.y - 230;
      if (!b) h += `<rect x="${x}" y="${y}" width="${sw}" height="${sw}" rx="22" fill="#fff" opacity=".85" stroke="#8a7a58" stroke-width="8"/>`;
      else {
        const col = b.t === 'ruin' ? '#8f8a80' : FACTIONS[b.f].color;
        h += `<rect x="${x}" y="${y}" width="${sw}" height="${sw}" rx="22" fill="${col}" stroke="#2e2618" stroke-width="8"/>`;
        h += `<text x="${x + sw / 2}" y="${y + sw / 2 + 6}" class="ico">${b.t === 'base' ? SUIT_ICON[b.suit] : BLD[b.t]}</text>`;
      }
    });
    // warriors
    const ws = ORDER.filter((f) => (st.w[f] || 0) > 0);
    const vbHere = S.players.some((p) => p.f === 'vagabond' && p.vb && p.vb.loc && p.vb.loc.k === 'c' && p.vb.loc.id === c.id);
    const units = ws.map((f) => ({ f, n: st.w[f] }));
    if (vbHere) units.push({ f: 'vagabond', n: '🧭' });
    units.forEach((u, i) => {
      const x = c.x - ((units.length - 1) * 190) / 2 + i * 190; const y = c.y + 60;
      h += `<circle cx="${x}" cy="${y}" r="88" fill="${FACTIONS[u.f].color}" stroke="#fff" stroke-width="10"/>`;
      h += `<text x="${x}" y="${y + 6}" class="${typeof u.n === 'number' ? 'cnt' : 'ico'}">${u.n}</text>`;
    });
    // tokens
    const toks = {};
    for (const t of st.tok) toks[t.t] = (toks[t.t] || 0) + 1;
    const tl = Object.entries(toks);
    tl.forEach(([t, k], i) => {
      const x = c.x - ((tl.length - 1) * 210) / 2 + i * 210; const y = c.y + 225;
      const icon = t === 'wood' ? '🪵' : t === 'keep' ? '🏰' : '✊';
      const col = t === 'symp' ? FACTIONS.alliance.color : t === 'keep' ? '#fff' : '#c79a5b';
      h += `<circle cx="${x}" cy="${y}" r="80" fill="${col}" stroke="#2e2618" stroke-width="6"/><text x="${x}" y="${y + 6}" class="ico" font-size="90">${icon}</text>`;
      if (k > 1) h += `<text x="${x + 80}" y="${y - 50}" class="lbl" font-size="95">×${k}</text>`;
    });
    if (S.ruinItems[c.id]?.length) h += `<text x="${c.x + R - 60}" y="${c.y + R - 40}" class="ico" font-size="100" opacity=".7">❔</text>`;
    h += '</g>';
  }
  // Vagabond in forest
  const vb = S.players.find((p) => p.f === 'vagabond');
  if (vb && vb.vb && vb.vb.loc && vb.vb.loc.k === 'f') {
    const f = FORESTS[vb.vb.loc.id];
    h += `<circle cx="${f.x + 120}" cy="${f.y - 120}" r="88" fill="${FACTIONS.vagabond.color}" stroke="#fff" stroke-width="10"/><text x="${f.x + 120}" y="${f.y - 114}" class="ico">🧭</text>`;
  }
  $('map').innerHTML = h;
}

function cardHTML(c, hot) {
  const info = CARD_INFO[c.key];
  const cost = c.cost ? c.cost.map((x) => (x === 'any' ? '⭐' : SUIT_ICON[x])).join('') : '';
  const sub = info.kind === 'item' ? `${ITEM_ICON[info.item]} ${info.vp} VP` : info.kind === 'ambush' ? 'Ambush' : info.kind === 'dominance' ? 'Dominance' : info.kind === 'favor' ? 'Favor' : 'Effect';
  return `<div class="card ${hot ? 'hot' : ''}" data-card="${c.id}" title="${esc(info.text || '')}"><div class="band" style="background:${SUITC[c.suit]}"></div><div class="nm">${SUIT_ICON[c.suit]} ${esc(info.name)}</div><div class="ct">${sub}${cost ? ' · craft ' + cost : ''}</div></div>`;
}

function renderHand() {
  const human = S.players.find((p) => p.human);
  const { hk } = hotSets();
  let h = '';
  if (human) {
    h += `<h4>Your hand (${human.hand.length})</h4><div class="cards">${human.hand.map((c) => cardHTML(c, hk.has(c.id))).join('') || '<i>Empty</i>'}</div>`;
    if (human.f === 'alliance' && human.al) h += `<h4>Supporters (${human.al.supporters.length})</h4><div class="cards">${human.al.supporters.map((c) => `<span class="card small" style="border-color:${SUITC[c.suit]}">${SUIT_ICON[c.suit]} ${esc(cardName(c))}</span>`).join('') || '<i>None</i>'}</div>`;
  }
  $('hand').innerHTML = h;
}

function boardHTML(p) {
  const F = FACTIONS[p.f];
  const active = S.players[S.cur] === p && S.phase === 'play';
  let h = `<div class="board ${active ? 'active' : ''}"><div class="hd"><span class="sw" style="background:${F.color}"></span><span class="nm">${F.name}${p.human ? ' (you)' : ''}</span><span class="vp">${p.dominance ? '👑' + SUIT_ICON[p.dominance] : p.vp}</span></div>`;
  h += `<div class="row">🃏 ${p.hand.length} cards${p.crafted.length ? ' · ' + p.crafted.map((k) => `<span class="pill">${esc(CARD_INFO[k].name)}</span>`).join('') : ''}${p.items.length ? ' · ' + p.items.map((i) => ITEM_ICON[i]).join('') : ''}</div>`;
  if (p.f === 'marquise') {
    const parts = ['sawmill', 'workshop', 'recruiter'].map((t) => { const n = countOnMap(S, 'marquise', t); return `${BLD[t]} <b>${n}</b>/6${n < 6 ? ` (next ${MARQUISE.cost[n]}🪵)` : ''}`; });
    h += `<div class="row">${parts.join(' · ')}</div><div class="row">Warriors in supply <b>${MARQUISE.warriors - countOnMap(S, 'marquise', 'warrior')}</b> · Wood on map <b>${countOnMap(S, 'marquise', 'wood')}</b></div>`;
  }
  if (p.f === 'eyrie' && p.ey) {
    const L = EYRIE.leaders[p.ey.leader];
    h += `<div class="row">Leader <b>${L ? L.name : '-'}</b> · Roosts <b>${countOnMap(S, 'eyrie', 'roost')}</b>/7 · Supply <b>${EYRIE.warriors - countOnMap(S, 'eyrie', 'warrior')}</b></div>`;
    h += '<div class="decree">' + EYRIE.columns.map((k) => `<div><div class="h">${k}</div>${p.ey.decree[k].map((c) => (c.vizier ? '👑' : SUIT_ICON[c.suit])).join(' ')}</div>`).join('') + '</div>';
  }
  if (p.f === 'alliance' && p.al) {
    const bases = S.board.flatMap((c) => c.b.filter((b) => b && b.t === 'base').map((b) => SUIT_ICON[b.suit]));
    h += `<div class="row">Supporters <b>${p.al.supporters.length}</b> · Officers <b>${p.al.officers}</b> · Sympathy <b>${countOnMap(S, 'alliance', 'symp')}</b>/10 · Bases ${bases.join('') || '—'}</div>`;
  }
  if (p.f === 'vagabond' && p.vb) {
    h += `<div class="row"><b>${VAGABOND.characters[p.vb.char].name}</b> · ${p.vb.loc ? (p.vb.loc.k === 'f' ? forestName(p.vb.loc.id) : 'Clearing ' + (p.vb.loc.id + 1)) : ''}</div>`;
    h += `<div class="row">${p.vb.items.map((i) => `<span class="pill ${i.d ? 'd' : ''} ${i.x ? 'x' : ''}" title="${i.t}${i.x ? ' (exhausted)' : ''}${i.d ? ' (damaged)' : ''}">${ITEM_ICON[i.t]}</span>`).join('')}</div>`;
    h += `<div class="row">${Object.entries(p.vb.rel).map(([f, r]) => `${FACTIONS[f].short}: <b>${relLabel(r)}</b>`).join(' · ')}</div>`;
    h += `<div class="row">Quests: ${p.vb.quests.map((q) => `<span class="pill">${SUIT_ICON[q.suit]} ${q.req.map((t) => ITEM_ICON[t]).join('')}</span>`).join('')} · done ${p.vb.done.length}</div>`;
  }
  return h + '</div>';
}

function renderBoards() {
  let h = `<h4>Factions · deck ${S.deck.length} · discard ${S.discard.length}${S.domAvail.length ? ' · dominance available ' + S.domAvail.map((d) => SUIT_ICON[d.suit]).join('') : ''}</h4>`;
  h += S.players.map(boardHTML).join('');
  $('boards').innerHTML = h;
}

function renderPrompt() {
  const el = $('prompt');
  if (!pending) {
    const p = S.players[S.cur];
    el.innerHTML = S.phase === 'play' && p ? `<div class="who">${FACTIONS[p.f].name} · ${S.ts.phase || ''}</div><div class="thinking">Thinking…</div>` : '';
    return;
  }
  const { prompt, f } = pending;
  let h = `<div class="who" style="color:${FACTIONS[f].color}">${FACTIONS[f].name}${S.ts.phase ? ' · ' + S.ts.phase : ''}</div><div class="txt">${esc(prompt.text || 'Choose')}</div><div class="opts">`;
  for (const o of prompt.options) h += `<button data-opt="${esc(o.id)}" class="${o.tone || ''}">${esc(o.label)}</button>`;
  el.innerHTML = h + '</div>';
}

function renderLog() {
  if ($('logPanel').classList.contains('hidden')) return;
  $('log').innerHTML = S.log.slice(-150).map((l) => `<div class="${l.startsWith('—') ? 'rnd' : ''}">${esc(l)}</div>`).join('');
  $('logPanel').scrollTop = 1e9;
}

function renderStatus() {
  const p = S.players[S.cur];
  const last = S.log.slice(-1)[0] || '';
  $('status').textContent = S.phase === 'play' ? `Round ${S.round} · ${FACTIONS[p.f].short} · ${last}` : last;
  $('btnRestart').disabled = !(p && p.human && turnSnap && S.phase === 'play');
}

function render() {
  if (!S) return;
  renderMap(); renderHand(); renderBoards(); renderPrompt(); renderLog(); renderStatus();
}

// ---------------- Interaction ----------------
function answer(id) {
  if (!pending) return;
  const opt = pending.prompt.options.find((o) => String(o.id) === String(id));
  if (!opt) return;
  const r = pending.resolve;
  pending = null;
  r(opt.id);
}

$('prompt').addEventListener('click', (e) => { const b = e.target.closest('button[data-opt]'); if (b) answer(b.dataset.opt); });
$('map').addEventListener('click', (e) => {
  if (!pending) return;
  const g = e.target.closest('[data-clearing],[data-forest]');
  if (!g) return;
  const { hc, hf } = hotSets();
  if (g.dataset.clearing !== undefined) { const ids = hc.get(+g.dataset.clearing); if (ids && ids.length === 1) answer(ids[0]); }
  else if (g.dataset.forest !== undefined && hf.has(+g.dataset.forest)) answer(hf.get(+g.dataset.forest));
});
$('hand').addEventListener('click', (e) => {
  if (!pending) return;
  const c = e.target.closest('[data-card]');
  if (!c) return;
  const { hk } = hotSets();
  if (hk.has(+c.dataset.card)) answer(hk.get(+c.dataset.card));
});
$('speed').addEventListener('change', (e) => { delay = +e.target.value; try { localStorage.setItem('woodland-speed', delay); } catch (_) { /* ignore */ } });
$('btnLog').addEventListener('click', () => { $('logPanel').classList.toggle('hidden'); render(); });
$('btnRestart').addEventListener('click', () => {
  if (!pending || !turnSnap) return;
  const rej = pending.reject; pending = null; rej(new Restart());
});
$('btnNew').addEventListener('click', () => { if (confirm('Abandon this game and start a new one?')) { try { localStorage.removeItem(SAVE); } catch (_) { /* ignore */ } location.reload(); } });

ctl.askHuman = (s, f, prompt) => new Promise((resolve, reject) => {
  pending = { prompt, f, resolve, reject };
  render();
});
ctl.onStep = async (s) => {
  const p = s.players[s.cur];
  if (p && p.human) { render(); return; }
  if (delay > 0) { render(); await sleep(delay); }
};

// ---------------- Setup screen ----------------
const pick = { me: 'marquise', opp: new Set(['eyrie', 'alliance', 'vagabond']), char: 'thief' };
function drawSetup() {
  $('pickFaction').innerHTML = ORDER.map((f) => `<button data-f="${f}" class="${pick.me === f ? 'on' : ''}">${FACTIONS[f].name}</button>`).join('');
  $('pickOpp').innerHTML = ORDER.filter((f) => f !== pick.me).map((f) => `<button data-f="${f}" class="${pick.opp.has(f) ? 'on' : ''}">${FACTIONS[f].name}</button>`).join('');
  $('pickChar').innerHTML = Object.entries(VAGABOND.characters).map(([k, c]) => `<button data-c="${k}" class="${pick.char === k ? 'on' : ''}" title="${esc(c.special)}">${c.name}</button>`).join('');
  const vbIn = pick.me === 'vagabond' || pick.opp.has('vagabond');
  $('vbRow').classList.toggle('hidden', !vbIn);
  $('btnStart').disabled = pick.opp.size === 0;
}
$('pickFaction').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.me = b.dataset.f; pick.opp.delete(pick.me); if (!pick.opp.size) ORDER.filter((f) => f !== pick.me).slice(0, 3).forEach((f) => pick.opp.add(f)); drawSetup(); });
$('pickOpp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const f = b.dataset.f; if (pick.opp.has(f)) pick.opp.delete(f); else pick.opp.add(f); drawSetup(); });
$('pickChar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick.char = b.dataset.c; drawSetup(); });

async function host(fresh) {
  for (;;) {
    try {
      if (fresh) { await runSetup(S); fresh = false; }
      await playLoop(S, {
        turnStart: async (s) => {
          try { localStorage.setItem(SAVE, snapshot(s)); } catch (_) { /* storage full or blocked */ }
          turnSnap = s.players[s.cur].human ? snapshot(s) : null;
          render();
        },
      });
      break;
    } catch (e) {
      if (e instanceof Restart) { restore(S, turnSnap); S.log.push('↺ Turn restarted.'); continue; }
      console.error(e);
      alert('Something went wrong: ' + e.message + '\nThe game has been saved at the start of this turn.');
      return;
    }
  }
  render();
  try { localStorage.removeItem(SAVE); } catch (_) { /* ignore */ }
  const w = S.players.find((p) => p.f === S.winner);
  $('endBody').innerHTML = `<h1>${w.human ? '🏆 You win!' : `${FACTIONS[S.winner].name} win`}</h1><p class="sub">By ${esc(S.winReason)} in round ${S.round}.</p>${S.players.map((p) => `<div class="row"><b>${FACTIONS[p.f].name}</b>: ${p.vp} VP</div>`).join('')}<button class="primary big" onclick="location.reload()">New game</button>`;
  $('endgame').classList.remove('hidden');
}

$('btnStart').addEventListener('click', () => {
  const factions = [{ f: pick.me, human: true }, ...[...pick.opp].map((f) => ({ f, human: false }))];
  S = createGame({ factions, seed: (Math.random() * 2 ** 31) | 0, vbChar: pick.char });
  $('setup').classList.add('hidden');
  render();
  host(true);
});
$('btnResume').addEventListener('click', () => {
  S = JSON.parse(localStorage.getItem(SAVE));
  $('setup').classList.add('hidden');
  render();
  host(false);
});

try {
  const sp = localStorage.getItem('woodland-speed');
  if (sp !== null) { $('speed').value = sp; delay = +sp; }
  if (localStorage.getItem(SAVE)) $('resumeRow').classList.remove('hidden');
} catch (_) { /* ignore */ }
drawSetup();
