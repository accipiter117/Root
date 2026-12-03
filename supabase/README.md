# Online play: Supabase

Project "Woodland Witcher" (ref `wawzcmfcglrexnbslzxz`, eu-west-1). Applied through the Supabase connector as
migrations `woodland_multiplayer`, `touch_game_private` and `woodland_grants`:

- `games` (code, host, ruleset, opts with seed and factions, status lobby/playing/over)
- `seats` (one per faction; `user_id` null means a bot plays it)
- `moves` (game, seq, faction, answer `{ id }`, hash): every human decision in order; primary key (game_id, seq) stops clashes
- Row rules: anyone signed in (anonymous sign-ins on) can read; hosts create games and lay out seats in the lobby;
  `take_seat` / `leave_seat` functions move players between seats while in the lobby; only a seat's owner can post its moves,
  and only while the game is playing. Realtime is on for all three tables.

The browser loads `vendor/supabase.js` (supabase-js 2.120.0, UMD build, MIT) only when you go online.
