// Emberfall Duel — game flow: turns, combos, damage and the win/loss checks.
// You and the Ember Warden each hold a face-up hand; spend ember on cards,
// kindle same-element pairs for +3, run three values in a row to draw and
// heal, and counter her last element for +2. First to 0 life loses.

import { SUITS, buildDeck, makeRng, counters } from "./cards.js";
import { chooseWardenCard } from "./ai.js";
import { sfx, toggleMute, isMuted, startBed, stopBed } from "./audio.js";
import {
  showScreen, renderAll, setLog, showBanner, floater, hurtFlash,
  renderEndStats, startEmberParticles,
} from "./render.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || (Date.now() % 100000);
const rng = makeRng(seed);

function freshDuelist() {
  return {
    life: 30, maxLife: 30, shield: 0, burn: 0, burnTurns: 0,
    ember: 3, maxEmber: 3, hand: [], deck: buildDeck(rng), discard: [],
  };
}

const state = {
  phase: "title", round: 1, score: 0, bestCombo: 0, selected: 0,
  player: freshDuelist(), warden: freshDuelist(),
  playedThisTurn: [], discardCount: 0,
  lastPlayerSuit: null, lastWardenSuit: null, runClaimed: false,
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const render = () => renderAll(state, (i) => { state.selected = i; playPlayerCard(i); });

function drawCards(who, count) {
  for (let n = 0; n < count && who.hand.length < 7; n++) {
    if (who.deck.length === 0) { // reshuffle the discard pile back in
      who.deck = who.discard.splice(0);
      for (let i = who.deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [who.deck[i], who.deck[j]] = [who.deck[j], who.deck[i]];
      }
    }
    if (who.deck.length > 0) who.hand.push(who.deck.pop());
  }
}

function dealDamage(target, amount, side, label) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.life -= through;
  floater(blocked && !through ? `🛡 blocked ${blocked}` : `-${through} HP`, "#ff7a5c", side);
  if (label) setLog(label);
  if (side === "player" && through > 0) { hurtFlash(); sfx.hurt(); }
  return through;
}

// Resolve one played card for either duelist. Returns a log line.
function resolveCard(attacker, defender, card, side) {
  const foeSide = side === "player" ? "warden" : "player";
  const foeLastSuit = side === "player" ? state.lastWardenSuit : state.lastPlayerSuit;
  let line = `${side === "player" ? "You play" : "Warden plays"} ${card.name}.`;

  if (card.kind === "strike") {
    let dmg = card.amount;
    if (foeLastSuit && counters(card.suit, foeLastSuit)) {
      dmg += 2;
      line += ` Counter! ${SUITS[card.suit].name} beats ${SUITS[foeLastSuit].name}: +2.`;
      showBanner("COUNTER +2");
    }
    const through = dealDamage(defender, dmg, foeSide);
    if (side === "player") state.score += through * 10;
    sfx.strike();
  } else if (card.kind === "burn") {
    defender.burn = Math.max(defender.burn, card.amount);
    defender.burnTurns = 2;
    floater(`🔥 burn ${card.amount}`, "#ffb75c", foeSide);
    line += ` Flames cling for ${card.amount} a turn, ignoring shield.`;
    sfx.burn();
  } else if (card.kind === "guard") {
    attacker.shield = Math.min(15, attacker.shield + card.amount);
    floater(`🛡 +${card.amount}`, "#a8d8ff", side);
    sfx.guard();
  } else if (card.kind === "mend") {
    const healed = Math.min(card.amount, attacker.maxLife - attacker.life);
    attacker.life += healed;
    floater(`+${healed} HP`, "#7ee081", side);
    sfx.mend();
  } else if (card.kind === "surge") {
    drawCards(attacker, card.amount);
    attacker.ember = Math.min(attacker.maxEmber + 2, attacker.ember + 1);
    floater(`draw ${card.amount}`, "#ffd98a", side);
    sfx.surge();
  }

  // Kindle: the second (and third…) card of one element this turn.
  const sameSuit = state.playedThisTurn.filter((c) => c.suit === card.suit).length;
  if (sameSuit >= 1) {
    showBanner(`KINDLE! ${SUITS[card.suit].glyph} +3`);
    const through = dealDamage(defender, 3, foeSide);
    if (side === "player") { state.score += 50 + through * 10; }
    state.bestCombo = Math.max(state.bestCombo, sameSuit + 1);
    line += ` Kindle bonus burns for 3 more!`;
    sfx.kindle();
  }

  // Run: three values in a row among this turn's cards, once per turn.
  if (!state.runClaimed) {
    const values = [...new Set(state.playedThisTurn.map((c) => c.value))].sort((a, b) => a - b);
    const hasRun = values.some((v) => values.includes(v + 2) && values.includes(v + 4));
    if (hasRun) {
      state.runClaimed = true;
      drawCards(attacker, 1);
      attacker.life = Math.min(attacker.maxLife, attacker.life + 2);
      showBanner("EMBER RUN! draw + heal 2");
      if (side === "player") state.score += 75;
      state.bestCombo = Math.max(state.bestCombo, 3);
      line += ` A run of values! Draw a card, heal 2.`;
      sfx.kindle();
    }
  }
  return line;
}

function checkEnd() {
  if (state.warden.life <= 0 && state.player.life > 0) return endDuel(true);
  if (state.player.life <= 0) return endDuel(false);
  return false;
}

function endDuel(won) {
  state.phase = "over";
  stopBed();
  if (won) {
    state.score += 300 + state.player.life * 20;
    renderEndStats("win-stats", state, true);
    showScreen("win");
    sfx.win();
  } else {
    renderEndStats("loss-stats", state, false);
    showScreen("loss");
    sfx.loss();
  }
  return true;
}

async function playPlayerCard(index) {
  if (state.phase !== "player") return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.ember) {
    sfx.denied();
    setLog(`Not enough ember for ${card.name} — it costs ${card.cost}, you have ${state.player.ember}.`);
    const el = document.querySelectorAll("#player-row .card")[index];
    if (el) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 400); }
    return;
  }
  state.player.ember -= card.cost;
  state.player.hand.splice(index, 1);
  state.player.discard.push(card);
  state.discardCount++;
  state.playedThisTurn.push(card);
  state.lastPlayerSuit = card.suit;
  state.selected = Math.max(0, Math.min(state.selected, state.player.hand.length - 1));
  sfx.play();
  setLog(resolveCard(state.player, state.warden, card, "player"));
  render();
  checkEnd();
}

function beginTurn(who, side) {
  who.maxEmber = Math.min(8, 2 + state.round);
  who.ember = who.maxEmber;
  state.playedThisTurn = [];
  state.runClaimed = false;
  if (who.burn > 0 && who.burnTurns > 0) {
    who.life -= who.burn;
    floater(`🔥 -${who.burn} HP`, "#ffb75c", side);
    setLog(`${side === "player" ? "You burn" : "The Warden burns"} for ${who.burn}.`);
    who.burnTurns--;
    if (who.burnTurns === 0) who.burn = 0;
    sfx.burn();
  }
  drawCards(who, 2);
}

async function wardenTurn() {
  state.phase = "warden";
  beginTurn(state.warden, "warden");
  render();
  if (checkEnd()) return;
  await wait(750);
  let card;
  while ((card = chooseWardenCard(state, state.playedThisTurn)) !== null) {
    state.warden.ember -= card.cost;
    state.warden.hand = state.warden.hand.filter((c) => c.id !== card.id);
    state.warden.discard.push(card);
    state.discardCount++;
    state.playedThisTurn.push(card);
    state.lastWardenSuit = card.suit;
    sfx.play();
    setLog(resolveCard(state.warden, state.player, card, "warden"));
    render();
    if (checkEnd()) return;
    await wait(800);
  }
  setLog("The Warden lowers her hand. Your move, Sparksmith.");
  state.round++;
  state.phase = "player";
  beginTurn(state.player, "player");
  sfx.turn();
  render();
  checkEnd();
}

function startDuel() {
  state.round = 1; state.score = 0; state.bestCombo = 0; state.selected = 0;
  state.player = freshDuelist();
  state.warden = freshDuelist();
  state.playedThisTurn = []; state.discardCount = 0;
  state.lastPlayerSuit = null; state.lastWardenSuit = null;
  drawCards(state.player, 5);
  drawCards(state.warden, 5);
  state.phase = "player";
  state.player.ember = state.player.maxEmber = 3;
  showScreen("play");
  showBanner("ROUND 1 — YOUR MOVE");
  setLog("The Warden shuffles a deck of living embers…");
  sfx.deal();
  startBed();
  render();
}

// Screenshot states (?shot=play|win|loss&seed=7): real game states, posed
// mid-duel so every screen can be photographed exactly as players see it.
function poseForScreenshot(shot) {
  startDuel();
  if (shot === "play") {
    state.round = 3;
    state.score = 640; state.bestCombo = 2;
    state.player.life = 22; state.player.shield = 4;
    state.player.ember = 4; state.player.maxEmber = 5;
    state.warden.life = 17; state.warden.shield = 6;
    state.warden.burn = 2; state.warden.burnTurns = 1;
    state.lastWardenSuit = "grove";
    state.playedThisTurn = state.player.discard.slice(0, 0);
    const kindle = { suit: "flame", value: 2, cost: 1, kind: "strike", amount: 3, name: "Spark Jab", art: "✦", id: 9001 };
    state.playedThisTurn = [kindle];
    state.discardCount = 9;
    showBanner("KINDLE! ▲ +3");
    setLog("You play Spark Jab. Counter! Flame beats Grove: +2. Kindle bonus burns for 3 more!");
    render();
  } else if (shot === "win") {
    state.round = 6; state.score = 1180; state.bestCombo = 3;
    state.player.life = 14; state.warden.life = 0;
    endDuel(true);
  } else if (shot === "loss") {
    state.round = 5; state.score = 430; state.bestCombo = 2;
    state.player.life = 0; state.warden.life = 11;
    endDuel(false);
  }
}

// ---------- input: mouse buttons and full keyboard play ----------
document.getElementById("btn-start").addEventListener("click", startDuel);
document.getElementById("btn-again-win").addEventListener("click", startDuel);
document.getElementById("btn-again-loss").addEventListener("click", startDuel);
document.getElementById("btn-end").addEventListener("click", () => {
  if (state.phase === "player") wardenTurn();
});
document.getElementById("btn-mute").addEventListener("click", (e) => {
  e.currentTarget.textContent = toggleMute() ? "🔇" : "🔊";
});

document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "m") {
    document.getElementById("btn-mute").textContent = toggleMute() ? "🔇" : "🔊";
    return;
  }
  if (state.phase === "title" && (key === "enter" || key === " ")) { startDuel(); return; }
  if (state.phase === "over" && (key === "enter" || key === "r")) { startDuel(); return; }
  if (state.phase !== "player") return;
  if (/^[1-7]$/.test(key)) playPlayerCard(Number(key) - 1);
  else if (key === "arrowleft") { state.selected = Math.max(0, state.selected - 1); sfx.select(); render(); }
  else if (key === "arrowright") { state.selected = Math.min(state.player.hand.length - 1, state.selected + 1); sfx.select(); render(); }
  else if (key === " " || key === "enter") { e.preventDefault(); playPlayerCard(state.selected); }
  else if (key === "e") wardenTurn();
});

startEmberParticles();
const shot = params.get("shot");
if (shot) document.body.classList.add("still"); // posed screenshots: no mid-animation frames
if (shot && shot !== "title") poseForScreenshot(shot);
else showScreen("title");
