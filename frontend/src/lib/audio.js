// Procedural mining sounds via Web Audio API.
// Each mineral has a distinctive timbre, all ~1s duration.

let _ctx = null;
function ctx() {
  if (!_ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    _ctx = new AC();
  }
  return _ctx;
}

// Generic note: oscillator with envelope and optional noise burst
function tone({ freq, type = "sine", duration = 1.0, gain = 0.18, detune = 0, attack = 0.005, release = null }) {
  const c = ctx();
  const now = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (detune) osc.detune.setValueAtTime(detune, now);
  osc.connect(g);
  g.connect(c.destination);
  const rel = release ?? duration;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(gain, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + rel);
  osc.start(now);
  osc.stop(now + rel + 0.05);
}

function noiseBurst({ duration = 0.15, gain = 0.12, filterFreq = 1500 }) {
  const c = ctx();
  const now = c.currentTime;
  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(c.destination);
  src.start(now);
}

const RECIPES = {
  coal: () => {
    noiseBurst({ duration: 0.25, gain: 0.16, filterFreq: 350 });
    tone({ freq: 90, type: "square", duration: 0.9, gain: 0.1 });
  },
  copper: () => {
    tone({ freq: 520, type: "triangle", duration: 0.8, gain: 0.15 });
    tone({ freq: 780, type: "sine", duration: 0.9, gain: 0.08, attack: 0.01 });
    noiseBurst({ duration: 0.1, gain: 0.08, filterFreq: 2200 });
  },
  iron: () => {
    tone({ freq: 240, type: "square", duration: 0.95, gain: 0.13 });
    tone({ freq: 360, type: "square", duration: 0.95, gain: 0.08, detune: -8 });
    noiseBurst({ duration: 0.18, gain: 0.14, filterFreq: 1800 });
  },
  gold: () => {
    tone({ freq: 880, type: "sine", duration: 1.0, gain: 0.14 });
    tone({ freq: 1320, type: "sine", duration: 1.0, gain: 0.08 });
    tone({ freq: 1760, type: "sine", duration: 0.9, gain: 0.05 });
  },
  ruby: () => {
    tone({ freq: 1100, type: "triangle", duration: 1.0, gain: 0.13 });
    tone({ freq: 1650, type: "sine", duration: 1.0, gain: 0.09 });
    noiseBurst({ duration: 0.08, gain: 0.07, filterFreq: 4000 });
  },
  emerald: () => {
    tone({ freq: 1320, type: "sine", duration: 1.0, gain: 0.12 });
    tone({ freq: 1980, type: "triangle", duration: 1.0, gain: 0.08 });
    tone({ freq: 660, type: "sine", duration: 1.0, gain: 0.05 });
  },
  diamond: () => {
    tone({ freq: 1760, type: "sine", duration: 1.0, gain: 0.12 });
    tone({ freq: 2640, type: "sine", duration: 1.0, gain: 0.08 });
    tone({ freq: 3520, type: "sine", duration: 0.9, gain: 0.05 });
    noiseBurst({ duration: 0.06, gain: 0.05, filterFreq: 6000 });
  },
  voidstone: () => {
    tone({ freq: 55, type: "sine", duration: 1.0, gain: 0.18 });
    tone({ freq: 110, type: "square", duration: 1.0, gain: 0.1, detune: 15 });
    tone({ freq: 2200, type: "triangle", duration: 0.8, gain: 0.06 });
    noiseBurst({ duration: 0.3, gain: 0.1, filterFreq: 200 });
  },
  levelup: () => {
    tone({ freq: 523.25, type: "triangle", duration: 0.25, gain: 0.18 });
    setTimeout(() => tone({ freq: 659.25, type: "triangle", duration: 0.25, gain: 0.18 }), 90);
    setTimeout(() => tone({ freq: 783.99, type: "triangle", duration: 0.35, gain: 0.2 }), 180);
    setTimeout(() => tone({ freq: 1046.5, type: "sine", duration: 0.6, gain: 0.16 }), 300);
  },
};

export function playMine(mineralKey) {
  try {
    const c = ctx();
    if (c.state === "suspended") c.resume();
    const fn = RECIPES[mineralKey];
    if (fn) fn();
  } catch (e) {
    // silent
  }
}

export function playLevelUp() {
  try {
    const c = ctx();
    if (c.state === "suspended") c.resume();
    RECIPES.levelup();
  } catch (e) {}
}
