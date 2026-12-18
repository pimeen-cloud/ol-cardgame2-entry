// Emberfall Duel — every sound is synthesised with WebAudio; no audio files.
// A soft plucked-string bed under card snaps, thuds and combo chimes.

let ctx = null;
let muted = false;
let bedTimer = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, gainPeak, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + start + dur);
  gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ac.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.05);
}

function noiseBurst(start, dur, gainPeak, filterFreq) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = gainPeak;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(ac.currentTime + start);
}

export const sfx = {
  deal()    { noiseBurst(0, 0.09, 0.16, 2400); },
  select()  { tone(660, 0, 0.07, "sine", 0.05); },
  play()    { noiseBurst(0, 0.12, 0.22, 1500); tone(330, 0.02, 0.14, "triangle", 0.09, 220); },
  strike()  { noiseBurst(0, 0.2, 0.3, 700); tone(150, 0, 0.24, "sawtooth", 0.1, 60); },
  guard()   { tone(196, 0, 0.3, "sine", 0.12); tone(294, 0.05, 0.3, "sine", 0.08); },
  mend()    { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.32, "sine", 0.08)); },
  burn()    { noiseBurst(0, 0.4, 0.14, 900); tone(98, 0, 0.4, "triangle", 0.1, 73); },
  surge()   { [440, 587, 880].forEach((f, i) => tone(f, i * 0.06, 0.18, "triangle", 0.07)); },
  kindle()  { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.3, "sine", 0.09)); },
  hurt()    { tone(220, 0, 0.2, "square", 0.05, 140); },
  denied()  { tone(185, 0, 0.16, "square", 0.06); tone(185, 0.18, 0.16, "square", 0.06); },
  turn()    { tone(392, 0, 0.16, "triangle", 0.07); tone(523, 0.1, 0.2, "triangle", 0.07); },
  win()     { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.14, 0.55, "triangle", 0.11)); },
  loss()    { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.6, "triangle", 0.1)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

// Slow minor-key plucks (A C E G) as a campfire bed while the duel runs.
const BED_NOTES = [220, 261.6, 329.6, 392, 329.6, 261.6];
export function startBed() {
  if (bedTimer) return;
  let step = 0;
  bedTimer = setInterval(() => {
    if (!muted) tone(BED_NOTES[step % BED_NOTES.length], 0, 1.4, "triangle", 0.028);
    step++;
  }, 1150);
}
export function stopBed() {
  if (bedTimer) clearInterval(bedTimer);
  bedTimer = null;
}
