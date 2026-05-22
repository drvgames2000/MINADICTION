// Procedural mining sounds via Web Audio API.
// Each mineral has a distinctive timbre, all ~1s duration.

let _ctx = null;
let _masterGain = null;
let _sfxVolume = parseFloat(localStorage.getItem("minadiction_sfx_volume") || "1");
let _muted = localStorage.getItem("minadiction_muted") === "1";

function ctx() {
  if (!_ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    _ctx = new AC();
    _masterGain = _ctx.createGain();
    _masterGain.gain.value = _muted ? 0 : _sfxVolume;
    _masterGain.connect(_ctx.destination);
  }
  return _ctx;
}

function dest() { ctx(); return _masterGain; }

export function setSfxVolume(v) {
  _sfxVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("minadiction_sfx_volume", String(_sfxVolume)); } catch (_) {}
  if (_masterGain) _masterGain.gain.value = _muted ? 0 : _sfxVolume;
}
export function setMuted(m) {
  _muted = !!m;
  try { localStorage.setItem("minadiction_muted", m ? "1" : "0"); } catch (_) {}
  if (_masterGain) _masterGain.gain.value = _muted ? 0 : _sfxVolume;
}
export function getSfxVolume() { return _sfxVolume; }
export function getMuted() { return _muted; }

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
  g.connect(dest());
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
  g.connect(dest());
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
  silver: () => {
    // Bright bell-like chime with shimmer
    tone({ freq: 1568, type: "triangle", duration: 0.9, gain: 0.13 });
    tone({ freq: 2349, type: "sine",     duration: 0.95, gain: 0.07, attack: 0.01 });
    tone({ freq: 3136, type: "sine",     duration: 0.6,  gain: 0.05, attack: 0.02 });
    noiseBurst({ duration: 0.07, gain: 0.05, filterFreq: 5000 });
  },
  gold: () => {
    tone({ freq: 880, type: "sine", duration: 1.0, gain: 0.14 });
    tone({ freq: 1320, type: "sine", duration: 1.0, gain: 0.08 });
    tone({ freq: 1760, type: "sine", duration: 0.9, gain: 0.05 });
  },
  platinum: () => {
    // Pure, ethereal multi-octave sine — colder than gold
    tone({ freq: 1244, type: "sine",     duration: 1.0, gain: 0.12 });
    tone({ freq: 1865, type: "sine",     duration: 1.0, gain: 0.08, attack: 0.015 });
    tone({ freq: 2489, type: "triangle", duration: 0.95, gain: 0.05, attack: 0.02 });
    tone({ freq: 622,  type: "sine",     duration: 0.8, gain: 0.04 });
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
  mythril: () => {
    // Magical crystalline harmonic with subtle chorus (detune)
    tone({ freq: 1480, type: "triangle", duration: 1.0, gain: 0.12 });
    tone({ freq: 1480, type: "sine",     duration: 1.0, gain: 0.06, detune: 12 });
    tone({ freq: 2960, type: "sine",     duration: 0.95, gain: 0.06 });
    tone({ freq: 3920, type: "sine",     duration: 0.8, gain: 0.04, attack: 0.05 });
    noiseBurst({ duration: 0.05, gain: 0.04, filterFreq: 7000 });
  },
  alexandrite: () => {
    // Color-shifting gem — two sweeping pure tones that briefly interleave
    tone({ freq: 1175, type: "sine",     duration: 1.0, gain: 0.11 });
    tone({ freq: 1480, type: "triangle", duration: 1.0, gain: 0.09, attack: 0.04 });
    tone({ freq: 1865, type: "sine",     duration: 1.0, gain: 0.07, attack: 0.08 });
    tone({ freq: 2349, type: "sine",     duration: 0.9, gain: 0.05, attack: 0.12 });
  },
  blackopal: () => {
    // Deep mysterious bass with crystalline overtones
    tone({ freq: 75,   type: "sine",     duration: 1.0, gain: 0.16 });
    tone({ freq: 150,  type: "triangle", duration: 1.0, gain: 0.09, detune: 10 });
    tone({ freq: 1600, type: "sine",     duration: 0.95, gain: 0.06, attack: 0.03 });
    tone({ freq: 2400, type: "sine",     duration: 0.7, gain: 0.04, attack: 0.06 });
    noiseBurst({ duration: 0.18, gain: 0.06, filterFreq: 280 });
  },
  gem_spawn: () => {
    // Crystalline ascending chime when a free gem spawns on the grid (attention call)
    tone({ freq: 2093, type: "sine",     duration: 0.9, gain: 0.12 });
    tone({ freq: 2637, type: "sine",     duration: 0.9, gain: 0.10, attack: 0.06 });
    tone({ freq: 3136, type: "triangle", duration: 0.7, gain: 0.07, attack: 0.12 });
    tone({ freq: 4186, type: "sine",     duration: 0.5, gain: 0.05, attack: 0.18 });
  },
  gem_collect: () => {
    // Sparkly arpeggio when the gem is collected (different from spawn so player can tell apart)
    tone({ freq: 1568, type: "triangle", duration: 0.6, gain: 0.14 });
    tone({ freq: 2093, type: "triangle", duration: 0.55, gain: 0.12, attack: 0.05 });
    tone({ freq: 2637, type: "sine",     duration: 0.5, gain: 0.10, attack: 0.10 });
    tone({ freq: 3136, type: "sine",     duration: 0.45, gain: 0.07, attack: 0.15 });
    noiseBurst({ duration: 0.06, gain: 0.06, filterFreq: 6000 });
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
