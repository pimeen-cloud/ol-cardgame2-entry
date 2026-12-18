// Emberfall Duel — drawing the table: HUD bars, both hands, the arena,
// floating combat numbers and the drifting ember particles behind it all.

import { SUITS, cardText } from "./cards.js";
import { wardenMood } from "./ai.js";

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ["screen-title", "screen-play", "screen-win", "screen-loss"]) {
    $(id).classList.toggle("hidden", id !== `screen-${name}`);
  }
}

function cardElement(card, owner, index, state) {
  const el = document.createElement("div");
  el.className = `card ${card.suit} ${owner}-card`;
  el.dataset.cardId = card.id;
  el.style.animationDelay = `${index * 70}ms`;
  const suit = SUITS[card.suit];
  const keyHint = owner === "player" && state.phase === "player"
    ? `<span class="key-hint">${index + 1}</span>` : "";
  el.innerHTML = `
    ${keyHint}
    <div class="band"></div>
    <div class="cost" title="Ember cost">${card.cost}</div>
    <div class="suit-glyph" title="${suit.name}">${suit.glyph}</div>
    <div class="art">${card.art}</div>
    <div class="card-name">${card.name}</div>
    <div class="value">${card.value}</div>
    <div class="card-text">${cardText(card)}</div>`;
  if (owner === "player") {
    if (card.cost > state.player.ember || state.phase !== "player") el.classList.add("unaffordable");
    if (index === state.selected) el.classList.add("selected");
  }
  return el;
}

function renderHand(rowId, duelist, owner, state, onPick) {
  const row = $(rowId);
  row.innerHTML = "";
  duelist.hand.forEach((card, i) => {
    const el = cardElement(card, owner, i, state);
    if (owner === "player") el.addEventListener("click", () => onPick(i));
    row.appendChild(el);
  });
}

function renderLife(prefix, duelist) {
  $(`${prefix}-life-fill`).style.width = `${Math.max(0, (duelist.life / duelist.maxLife) * 100)}%`;
  $(`${prefix}-life-text`).textContent = `${Math.max(0, duelist.life)} / ${duelist.maxLife} HP`;
  $(`${prefix}-shield`).textContent = `🛡 ${duelist.shield} shield`;
  const burn = $(`${prefix}-burn`);
  burn.classList.toggle("hidden", duelist.burn <= 0);
  if (duelist.burn > 0) burn.textContent = `🔥 burning ${duelist.burn}`;
}

export function renderAll(state, onPick) {
  renderLife("warden", state.warden);
  renderLife("player", state.player);
  $("warden-mood").textContent = `— ${wardenMood(state)}`;
  $("round-label").textContent = `ROUND ${state.round}`;
  $("turn-label").textContent =
    state.phase === "player" ? "Your turn — play your cards" :
    state.phase === "warden" ? "The Warden's turn…" : "The duel is decided";
  $("score-label").textContent = `Score ${state.score} · Best combo ×${state.bestCombo}`;
  renderHand("warden-row", state.warden, "warden", state, onPick);
  renderHand("player-row", state.player, "player", state, onPick);

  $("deck-count").textContent = `deck ${state.player.deck.length}`;
  $("discard-count").textContent = `discard ${state.discardCount}`;

  const slot = $("played-slot");
  slot.innerHTML = "";
  for (const card of state.playedThisTurn) {
    const mini = document.createElement("div");
    mini.className = "mini-card";
    mini.style.color = SUITS[card.suit].color;
    mini.innerHTML = `${SUITS[card.suit].glyph}<small>${card.name}</small>`;
    slot.appendChild(mini);
  }

  const tray = $("ember-tray");
  tray.innerHTML = `<span>Ember</span>`;
  for (let i = 0; i < state.player.maxEmber; i++) {
    const pip = document.createElement("span");
    pip.className = "ember-pip" + (i < state.player.ember ? "" : " spent");
    tray.appendChild(pip);
  }
  tray.innerHTML += `<span>${state.player.ember} / ${state.player.maxEmber}</span>`;

  const suitsPlayed = state.playedThisTurn.map((c) => SUITS[c.suit].glyph).join(" ");
  $("combo-tray").innerHTML = state.phase === "player"
    ? (suitsPlayed
        ? `Played ${suitsPlayed} — match a suit to <b>KINDLE +3</b>, run 3 values to <b>draw + heal</b>`
        : `Tip: two of one element <b>KINDLES +3</b> · three values in a row <b>draws + heals</b>`)
    : "";
  $("btn-end").disabled = state.phase !== "player";
}

export function setLog(text) { $("log-line").textContent = text; }

export function showBanner(text) {
  const banner = $("banner");
  banner.textContent = text;
  banner.classList.remove("pop");
  void banner.offsetWidth; // restart the pop animation
  banner.classList.add("pop");
}

// Floating "-7" / "+4 shield" numbers over the side that was hit.
export function floater(text, color, side) {
  const el = document.createElement("div");
  el.className = "floater";
  el.textContent = text;
  el.style.color = color;
  el.style.left = side === "warden" ? `${300 + Math.random() * 160}px` : `${820 + Math.random() * 160}px`;
  el.style.top = side === "warden" ? "120px" : "470px";
  $("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

export function hurtFlash() {
  const stage = $("stage");
  stage.classList.remove("hurt-flash");
  void stage.offsetWidth;
  stage.classList.add("hurt-flash");
}

export function renderEndStats(elId, state, won) {
  const stars = won ? (state.player.life >= 20 ? "★★★" : state.player.life >= 10 ? "★★☆" : "★☆☆") : "☆☆☆";
  $(elId).innerHTML = `
    <div><b>${state.score}</b>final score</div>
    <div><b>${state.round}</b>rounds fought</div>
    <div><b>×${state.bestCombo}</b>best combo</div>
    <div><b>${Math.max(0, state.player.life)} HP</b>life remaining</div>
    <div><b>${stars}</b>duel rating</div>`;
}

// Drifting embers on the canvas behind the table.
export function startEmberParticles() {
  const canvas = $("embers");
  const g = canvas.getContext("2d");
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 800,
    r: 0.8 + Math.random() * 2.4, vy: -0.25 - Math.random() * 0.7,
    sway: Math.random() * Math.PI * 2,
  }));
  (function frame(t) {
    g.clearRect(0, 0, 1280, 800);
    for (const m of motes) {
      m.y += m.vy;
      m.x += Math.sin(t / 900 + m.sway) * 0.35;
      if (m.y < -6) { m.y = 806; m.x = Math.random() * 1280; }
      g.beginPath();
      g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      g.fillStyle = "rgba(255, 170, 80, 0.55)";
      g.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}
