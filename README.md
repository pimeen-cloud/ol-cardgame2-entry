# Emberfall Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/pimeen-cloud/ol-cardgame2-entry/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/pimeen-cloud/ol-cardgame2-entry/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A card duel of four elements, built for the [make.fun](https://make.fun) best-card-game bounty.
You are the Sparksmith; across the volcanic table sits the Ember Warden, her hand face-up so
every move she might make can be read — and countered.

## How it plays

- Both duelists start at **30 life** with a 30-card deck and a five-card hand.
- Cards cost **ember**, refilled each turn and growing by one each round (3 up to 8).
- Four suits, told apart by colour *and* shape: **Flame ▲** (damage and burn),
  **Tide ●** (healing and draw), **Grove ■** (shield), **Storm ◆** (tricks and spikes).
  Every card prints its cost, its value and its effect in plain words.
- **Kindle:** the second card of one element in a turn burns for +3 bonus damage.
- **Ember Run:** three card values in a row in one turn draws a card and heals 2.
- **Counter:** Flame beats Grove, Grove beats Storm, Storm beats Tide, Tide beats Flame —
  strike with the element that beats your foe's last-played suit for +2.
- Shield blocks strikes but not burn; burn ticks at the start of the victim's turn.
- The Warden's AI hunts counters, guards against lethal, mends when low and kindles pairs —
  and her mood line in the HUD telegraphs her intent.
- Score rewards damage, kindles, runs and a healthy win; the end screen rates the duel ★☆☆–★★★.

## Controls

Mouse: click a card to play it, click **End turn** when spent.
Keyboard: `1`–`7` play a card, `←`/`→` choose, `Space` play chosen, `E` end turn,
`Enter` start/restart, `R` restart after a duel, `M` mute. All sound is synthesised
with WebAudio — card snaps, strikes, combo chimes and a quiet plucked-string bed.

## Layout

- `game/index.html` — title, table, win and loss screens (static, no network, no build step)
- `game/src/cards.js` — the four elements and the 20-card pool
- `game/src/ai.js` — the Ember Warden's decision scoring
- `game/src/render.js` — HUD, hands, arena, floating numbers, ember particles
- `game/src/audio.js` — WebAudio sound effects and music bed
- `game/src/main.js` — turn flow, combos, damage, input, screenshot states
- `game/src/style.css` — the volcanic table and card faces
- `screenshots/` — four real renders: mid-duel, title, victory, defeat
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome.
Screenshot states are built in: `?shot=play&seed=7`, `?shot=win`, `?shot=loss`.
