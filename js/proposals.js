// Campaign rules for the original four factions (Nilfgaard, Redania, the Scoia'tael, the Witcher),
// tested in the Dec 2026 balance pass (docs/balance.md) and approved by Matthew. They are on in every
// campaign; `opts.proposals: false` turns them all off for tests, and each can be set alone by its key.
//   witcherNoLoss  The Witcher no longer loses VP when other factions lose soldiers to monsters.
//   coupCap        A Political Coup costs Redania at most 3 VP.
//   nilForts       Imperial forts: Nilfgaard soldiers defending a region with a barracks or the Imperial Palace deal one hit more.
export const PROPOSALS = ['witcherNoLoss', 'coupCap', 'nilForts'];
/** Is campaign rule `k` on in this game? Campaign only. */
export function proposed(s, k) {
  const o = s && s.opts; if (!o || o.map !== 'continent') return false;
  return o[k] ?? (o.proposals !== false);
}
/** A Nilfgaard fort: a region with a barracks or the Imperial Palace (the Keep). */
export function fortAt(s, cid) { const c = s.board[cid]; return c.b.some((b) => b && b.f === 'marquise' && b.t === 'recruiter') || c.tok.some((t) => t.t === 'keep'); }
