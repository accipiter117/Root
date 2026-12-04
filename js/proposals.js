// Proposed changes to the original four factions (Nilfgaard, Redania, the Scoia'tael, the Witcher) for
// the campaign, kept apart for Matthew to review (docs/balance.md). They are off unless the game's
// options turn them on: `opts.proposals: true` (the "Proposed rules" switch on the setup screen) turns on
// every one, and each can also be set on its own (true or false) by its key.
//   witcherNoLoss  The Witcher no longer loses VP when other factions lose soldiers to monsters.
//   coupCap        A Political Coup costs Redania at most 3 VP.
//   nilForts       Imperial forts: Nilfgaard soldiers defending a region with a barracks or the Imperial Palace deal one hit more.
export const PROPOSALS = ['witcherNoLoss', 'coupCap', 'nilForts'];
/** Is proposal `k` on in this game? Campaign only. */
export function proposed(s, k) {
  const o = s && s.opts; if (!o || o.map !== 'continent') return false;
  return o[k] ?? !!o.proposals;
}
/** A Nilfgaard fort: a region with a barracks or the Imperial Palace (the Keep). */
export function fortAt(s, cid) { const c = s.board[cid]; return c.b.some((b) => b && b.f === 'marquise' && b.t === 'recruiter') || c.tok.some((t) => t.t === 'keep'); }
