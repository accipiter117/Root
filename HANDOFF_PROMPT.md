Paste this into a new Claude chat with the accipiter117/Root repo attached:

---

I'm continuing work on Woodland, my browser version of Root with a Witcher adaptation and a 44-region
campaign. The code is in accipiter117/Root and live at https://accipiter117.github.io/Root/.

Read `docs/handover.md` first (how I like to work, what's open), then `CLAUDE.md` (the full reference for
the code). Keep to vanilla JS with no build step, gate any rule change on a new-game option so saves and
replays still play the same, run `node test/headless.mjs 100` and `tools/balance/par.sh 200` after rules or
bot changes, and push to main once checked. Write in plain British English with no em dashes.
