// The match report: everything that happened in a game, for working out afterwards why someone won.
// The engine hands every event to ctl.report (see TRACE and report() in engine.js); this module keeps
// them, saves them with the game (localStorage, woodland-report) and draws the report panel.
//   log   every game log line
//   vp    points won or lost: { f, d, why, src, total }
//   dead  soldiers killed: { f, n, cid, by } (by: a faction, 'monster', 'hunt', 'sea')
//   piece buildings and tokens removed: { f, t, cid, by }
//   bot   each bot decision: { f, title, n, pick, via, top: [[label, score]...] }
//   ans   each bot answer to a question: { f, text, pick, n }
// Every event also carries r (round), c (the faction whose turn it is).
const KEY = 'woodland-report';
let R = null; let mark = 0; let fresh = false;

export function resetReport() { R = null; mark = 0; fresh = true; }
function open(s) {
  const seed = s.opts && s.opts.seed;
  if (R && R.seed === seed) return R;
  if (!fresh) try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old && old.seed === seed) { R = old; return R; } } catch (_) { /* ignore */ }
  fresh = false;
  R = { seed, started: s.round || 0, ev: [] };
  return R;
}
export function record(s, k, d) {
  const r = open(s);
  const c = s.players && s.players[s.cur] ? s.players[s.cur].f : null;
  r.ev.push({ k, r: s.round || 0, c, ...(typeof d === 'string' ? { m: d } : d) });
}
// The turn in hand can be undone or restarted: forget what it recorded.
export function markReport() { if (R) mark = R.ev.length; }
export function cutReport() { if (R) R.ev.length = Math.min(R.ev.length, mark); }
export function saveReport() { if (!R) return; try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (_) { /* storage full: kept for this visit only */ } }
export function reportReady(s) { return !!(R && s && s.opts && R.seed === s.opts.seed && R.ev.length); }

// ---------- Drawing it ----------
// Reasons that only differ by a number ("lost 2 soldiers to a monster", "tribute from 6 regions") share a row.
const reason = (e) => (e.why || e.src).replace(/\b\d+ /g, '').replace(/\bsoldier\b/, 'soldiers').replace(/\bregion\b/, 'regions');
const PIECE = { symp: 'sympathy', trade: 'trading post', wood: 'wood', base: 'base', keep: 'keep' };
const pname = (t) => PIECE[t] || t;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// U: { name(f), short(f), colour(f), place(cid), tx(text) } from main.js, so the right words are used.
export function reportHTML(s, U, tab = 'points', filter = 'all') {
  const ev = R ? R.ev : [];
  const fs = s.players.map((p) => p.f);
  const by = (k) => ev.filter((e) => e.k === k);
  const who = (b) => (b && fs.includes(b) ? U.short(b) : b === 'monster' ? 'Monsters' : b === 'hunt' ? 'The Wild Hunt' : b === 'sea' ? 'The sea' : 'Other');
  const dot = (f) => `<i class="rp-dot" style="background:${U.colour(f)}"></i>`;
  const partial = R && R.started > 1 ? `<p class="rp-note">This report starts in round ${R.started}: the game was begun before reports were kept.</p>` : '';
  let body = '';
  if (tab === 'points') {
    const vp = by('vp');
    // Points by reason, gains and losses apart.
    body += `<p class="rp-note">Every point won and lost, by reason. Rounds where the points came in are under each faction.</p>`;
    for (const f of fs.slice().sort((a, b) => s.players.find((p) => p.f === b).vp - s.players.find((p) => p.f === a).vp)) {
      const mine = vp.filter((e) => e.f === f);
      const rows = {}; for (const e of mine) { const k = reason(e); (rows[k] ||= [0, 0]); if (e.d > 0) rows[k][0] += e.d; else rows[k][1] += e.d; }
      const perRound = {}; for (const e of mine) perRound[e.r] = (perRound[e.r] || 0) + e.d;
      const list = Object.entries(rows).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1]));
      body += `<div class="rp-f"><h3>${dot(f)}${esc(U.name(f))} <span>${s.players.find((p) => p.f === f).vp} VP</span></h3>
        <table class="rp-t"><tr><th>Reason</th><th>Won</th><th>Lost</th></tr>${list.map(([k, [g, l]]) => `<tr><td>${esc(U.tx(k))}</td><td>${g || ''}</td><td class="neg">${l || ''}</td></tr>`).join('')}</table>
        <div class="rp-rounds">${Object.entries(perRound).map(([r, d]) => `<span class="${d < 0 ? 'neg' : ''}">R${r} ${d > 0 ? '+' : ''}${d}</span>`).join('')}</div></div>`;
    }
  } else if (tab === 'losses') {
    const dead = by('dead'); const pcs = by('piece');
    const grid = (list, title, unit) => {
      const t = {}; const tot = {};
      for (const e of list) { const n = e.n || 1; (t[e.f] ||= {})[who(e.by)] = (t[e.f][who(e.by)] || 0) + n; tot[e.f] = (tot[e.f] || 0) + n; }
      const causes = [...new Set(list.map((e) => who(e.by)))];
      return `<h3>${title}</h3><table class="rp-t"><tr><th>${unit}</th>${causes.map((c) => `<th>${esc(c)}</th>`).join('')}<th>All</th></tr>
        ${fs.map((f) => `<tr><td>${dot(f)}${esc(U.short(f))}</td>${causes.map((c) => `<td>${(t[f] && t[f][c]) || ''}</td>`).join('')}<td><b>${tot[f] || 0}</b></td></tr>`).join('')}</table>`;
    };
    body += `<p class="rp-note">Rows are who lost them, columns who took them.</p>`;
    body += grid(dead, 'Soldiers lost', 'Lost by ↓ / to →');
    body += grid(pcs.map((e) => ({ ...e, n: 1 })), 'Buildings and tokens lost', 'Lost by ↓ / to →');
    const kinds = {}; for (const e of pcs) (kinds[e.f] ||= {})[e.t] = (kinds[e.f][e.t] || 0) + 1;
    body += `<h3>Which pieces</h3>${fs.filter((f) => kinds[f]).map((f) => `<p>${dot(f)}<b>${esc(U.short(f))}</b>: ${Object.entries(kinds[f]).map(([t, n]) => `${n} ${esc(U.tx(pname(t)))}`).join(', ')}</p>`).join('') || '<p class="muted">None.</p>'}`;
  } else if (tab === 'bots') {
    const list = ev.filter((e) => (e.k === 'bot' || (e.k === 'ans' && filter !== 'all')) && (filter === 'all' || e.f === filter));
    body += `<p class="rp-note">Each choice a bot made, with the scores it gave its best options (higher is better; the pick is in bold). Pick a faction to see its answers to questions too.</p>`;
    body += `<div class="rp-filter">${['all', ...fs].map((f) => `<button data-rpf="${f}" class="${filter === f ? 'on' : ''}">${f === 'all' ? 'All' : esc(U.short(f))}</button>`).join('')}</div>`;
    let r0 = -1;
    for (const e of list.slice(-1500)) {
      if (e.r !== r0) { body += `<h4>Round ${e.r}</h4>`; r0 = e.r; }
      if (e.k === 'ans') { body += `<div class="rp-b ans">${dot(e.f)}${esc(U.short(e.f))}: ${esc(U.tx(e.text))} <b>${esc(U.tx(e.pick))}</b> <span class="muted">(of ${e.n})</span></div>`; continue; }
      const top = (e.top || []).map(([l, v]) => `<span class="${l === e.pick ? 'pk' : ''}">${esc(U.tx(l))} <i>${v}</i></span>`).join('');
      body += `<div class="rp-b">${dot(e.f)}<b>${esc(U.short(e.f))}</b> ${e.title ? `<span class="muted">${esc(U.tx(e.title))}</span> ` : ''}chose <b>${esc(U.tx(e.pick))}</b>${e.via !== 'ai' ? ` <span class="rp-via">${e.via}</span>` : ''} <span class="muted">(${e.n} option${e.n === 1 ? '' : 's'})</span>${top ? `<div class="rp-top">${top}</div>` : ''}</div>`;
    }
    if (list.length > 1500) body = body.replace('</div>', `</div><p class="rp-note">Showing the last 1500 of ${list.length}; the download has them all.</p>`);
  } else {
    let r0 = -1;
    for (const e of ev.filter((x) => x.k === 'log')) { if (e.r !== r0) { body += `<h4>Round ${e.r}</h4>`; r0 = e.r; } body += `<div class="rp-l">${esc(U.tx(e.m))}</div>`; }
  }
  const tabs = [['points', 'Points'], ['losses', 'Losses'], ['bots', 'Bot thinking'], ['log', 'Every move']];
  return `<div class="rp-head"><b>Match report</b><div class="rp-tabs">${tabs.map(([k, l]) => `<button data-rpt="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <button id="rpDown" class="ghost">Download</button><button id="rpClose" class="ghost">Close</button></div><div class="rp-body">${partial}${body || '<p class="muted">Nothing yet.</p>'}</div>`;
}

// The whole report as plain text, for a download.
export function reportText(s, U) {
  const ev = R ? R.ev : []; const fs = s.players.map((p) => p.f);
  const who = (b) => (b && fs.includes(b) ? U.short(b) : b === 'monster' ? 'monsters' : b === 'hunt' ? 'the Wild Hunt' : b === 'sea' ? 'the sea' : 'other');
  const out = [`Match report, seed ${R && R.seed}, ${s.winner ? `won by ${U.name(s.winner)} in round ${s.round}` : `round ${s.round}`}`, ''];
  out.push('FINAL SCORES'); for (const p of s.players.slice().sort((a, b) => b.vp - a.vp)) out.push(`  ${U.name(p.f)}: ${p.vp} VP`);
  out.push('', 'POINTS BY REASON');
  for (const f of fs) { const t = {}; for (const e of ev) if (e.k === 'vp' && e.f === f) t[reason(e)] = (t[reason(e)] || 0) + e.d; out.push(`  ${U.name(f)}`); for (const [k, v] of Object.entries(t).sort((a, b) => b[1] - a[1])) out.push(`    ${v > 0 ? '+' : ''}${v}  ${U.tx(k)}`); }
  out.push('', 'SOLDIERS LOST (to whom)');
  for (const f of fs) { const t = {}; for (const e of ev) if (e.k === 'dead' && e.f === f) t[who(e.by)] = (t[who(e.by)] || 0) + e.n; const tot = Object.values(t).reduce((a, b) => a + b, 0); if (tot) out.push(`  ${U.short(f)} ${tot}: ${Object.entries(t).map(([k, v]) => `${v} to ${k}`).join(', ')}`); }
  out.push('', 'BUILDINGS AND TOKENS LOST');
  for (const e of ev) if (e.k === 'piece') out.push(`  R${e.r} ${U.short(e.f)} ${U.tx(pname(e.t))} in ${U.place(e.cid)}, by ${who(e.by)}`);
  out.push('', 'EVERYTHING, IN ORDER (bot decisions with their top scores)');
  let r0 = -1;
  for (const e of ev) {
    if (e.r !== r0) { out.push('', `-- Round ${e.r} --`); r0 = e.r; }
    if (e.k === 'log') out.push(U.tx(e.m));
    else if (e.k === 'bot') out.push(`  [${U.short(e.f)} bot${e.title ? `, ${U.tx(e.title)}` : ''}] chose ${U.tx(e.pick)}${e.via !== 'ai' ? ` (${e.via})` : ''} from ${e.n}${e.top && e.top.length ? `: ${e.top.map(([l, v]) => `${U.tx(l)} ${v}`).join(' | ')}` : ''}`);
    else if (e.k === 'ans') out.push(`  [${U.short(e.f)} bot] ${U.tx(e.text)}: ${U.tx(e.pick)}`);
  }
  return out.join('\n');
}
