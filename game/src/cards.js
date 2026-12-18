// Emberfall Duel — the four elements and the card pool both duelists draw from.
// Every card has a readable cost (ember), a value (its rank for runs) and one
// plain effect. Suits differ by colour AND shape so they read at a glance.

export const SUITS = {
  flame: { name: "Flame", glyph: "▲", color: "#ff6b4a", beats: "grove" },
  tide:  { name: "Tide",  glyph: "●", color: "#4ac3ff", beats: "flame" },
  grove: { name: "Grove", glyph: "■", color: "#7ee081", beats: "storm" },
  storm: { name: "Storm", glyph: "◆", color: "#c792ff", beats: "tide" },
};

// kind: strike (damage), guard (shield), mend (heal), burn (damage over time),
// surge (draw + ember). amount is the headline number printed on the card.
const POOL = [
  // Flame — raw damage and lingering burn
  { suit: "flame", value: 2, cost: 1, kind: "strike", amount: 3, name: "Spark Jab",     art: "✦" },
  { suit: "flame", value: 4, cost: 2, kind: "burn",   amount: 2, name: "Cinderbrand",   art: "♨" },
  { suit: "flame", value: 6, cost: 3, kind: "strike", amount: 7, name: "Ember Lance",   art: "➤" },
  { suit: "flame", value: 8, cost: 4, kind: "strike", amount: 10, name: "Pyre Fall",    art: "☄" },
  { suit: "flame", value: 10, cost: 5, kind: "burn",  amount: 4, name: "Heart of Ash",  art: "♥" },
  // Tide — healing and steady pressure
  { suit: "tide", value: 2, cost: 1, kind: "mend",   amount: 3, name: "Cool Spring",   art: "❧" },
  { suit: "tide", value: 4, cost: 2, kind: "strike", amount: 4, name: "Riptide Cut",   art: "≈" },
  { suit: "tide", value: 6, cost: 3, kind: "mend",   amount: 7, name: "Moonlit Pool",  art: "☾" },
  { suit: "tide", value: 8, cost: 3, kind: "surge",  amount: 2, name: "Undertow",      art: "↺" },
  { suit: "tide", value: 10, cost: 5, kind: "strike", amount: 9, name: "Drowning Wave", art: "♒" },
  // Grove — shields that grow into thorns
  { suit: "grove", value: 2, cost: 1, kind: "guard", amount: 4, name: "Bark Skin",     art: "♣" },
  { suit: "grove", value: 4, cost: 2, kind: "guard", amount: 7, name: "Root Wall",     art: "⚘" },
  { suit: "grove", value: 6, cost: 3, kind: "strike", amount: 6, name: "Thorn Volley", art: "✿" },
  { suit: "grove", value: 8, cost: 4, kind: "guard", amount: 11, name: "Elder Canopy", art: "♠" },
  { suit: "grove", value: 10, cost: 5, kind: "mend",  amount: 9, name: "First Bloom",   art: "❀" },
  // Storm — cheap tricks, card draw, sudden spikes
  { suit: "storm", value: 2, cost: 1, kind: "surge", amount: 1, name: "Static Snatch", art: "⚡" },
  { suit: "storm", value: 4, cost: 2, kind: "strike", amount: 5, name: "Gale Talon",   art: "☁" },
  { suit: "storm", value: 6, cost: 2, kind: "guard", amount: 6, name: "Mist Veil",     art: "≋" },
  { suit: "storm", value: 8, cost: 4, kind: "strike", amount: 9, name: "Skyfall Bolt",  art: "↯" },
  { suit: "storm", value: 10, cost: 5, kind: "surge", amount: 3, name: "Tempest Eye",   art: "◎" },
];

export function cardText(card) {
  switch (card.kind) {
    case "strike": return `Deal ${card.amount} damage`;
    case "guard":  return `Gain ${card.amount} shield`;
    case "mend":   return `Heal ${card.amount} life`;
    case "burn":   return `Burn ${card.amount} for 2 turns`;
    case "surge":  return `Draw ${card.amount}, +1 ember`;
    default:       return "";
  }
}

// Deterministic shuffle so a ?seed= screenshot always shows the same duel.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let nextCardId = 1;

// A 30-card deck: the 20-card pool plus a second copy of every cheap card,
// so early turns always have a play and late turns still find finishers.
export function buildDeck(rng) {
  const deck = [];
  for (const proto of POOL) deck.push({ ...proto, id: nextCardId++ });
  for (const proto of POOL) {
    if (proto.cost <= 2) deck.push({ ...proto, id: nextCardId++ });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// True when `attacker` counter-hits `defenderSuit` for the +2 bonus.
export function counters(attackerSuit, defenderSuit) {
  return SUITS[attackerSuit].beats === defenderSuit;
}
