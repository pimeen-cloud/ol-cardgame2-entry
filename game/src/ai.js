// Emberfall Duel — the Ember Warden's brain. Her hand is face-up, so her
// choices are meant to be read and countered: she favours the element that
// beats the last suit you played, guards when you threaten lethal, mends
// when she is low, and kindles pairs whenever she can afford them.

import { counters } from "./cards.js";

// Score one card for the Warden in the current position. Higher is better.
function scoreCard(state, card, playedThisTurn) {
  const me = state.warden;
  const foe = state.player;
  let score = card.amount * 2 - card.cost;

  if (card.kind === "strike" || card.kind === "burn") {
    if (counters(card.suit, state.lastPlayerSuit)) score += 7; // counter hit
    if (card.kind === "strike" && card.amount >= foe.life + foe.shield) score += 100; // lethal
    if (foe.shield > 0 && card.kind === "burn") score += 4; // burn slips past shield
  }
  if (card.kind === "mend") {
    if (me.life <= 10) score += 16;
    else if (me.life >= 26) score -= 12; // never waste a big heal at full life
  }
  if (card.kind === "guard") {
    const threat = foe.hand.reduce((sum, c) => sum + (c.kind === "strike" ? c.amount : 0), 0);
    if (threat >= me.life) score += 14;
    if (me.shield >= 10) score -= 8;
  }
  if (card.kind === "surge" && me.hand.length <= 3) score += 6;

  // Kindle: a second card of a suit already played this turn is worth +3.
  if (playedThisTurn.some((c) => c.suit === card.suit)) score += 9;
  // Holding a pair she can still afford next is worth a little patience.
  const pairInHand = me.hand.some((c) => c.id !== card.id && c.suit === card.suit);
  if (pairInHand && playedThisTurn.length === 0) score += 2;

  return score;
}

// Pick the Warden's next card, or null when she is done for the turn.
// She keeps playing while anything affordable scores above doing nothing.
export function chooseWardenCard(state, playedThisTurn) {
  const affordable = state.warden.hand.filter((c) => c.cost <= state.warden.ember);
  if (affordable.length === 0) return null;
  let best = null;
  let bestScore = 1; // a card must beat idling
  for (const card of affordable) {
    const s = scoreCard(state, card, playedThisTurn);
    if (s > bestScore) { bestScore = s; best = card; }
  }
  return best;
}

// Her mood line in the HUD — a readable tell of what she is about to do.
export function wardenMood(state) {
  const w = state.warden;
  if (w.life <= 8) return "cornered, eyes blazing";
  if (w.shield >= 8) return "sheltering behind roots";
  if (state.player.life <= 10) return "smelling victory";
  if (w.burn > 0) return "shaking off the flames";
  return "watching you";
}
