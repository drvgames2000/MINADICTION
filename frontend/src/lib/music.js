// Procedural background music for MINADICTION — "Cave March".
// Style: A-minor pentatonic, ~80 BPM, plucky lead + low bass + soft kick.
// Designed to be catchy, looping seamlessly, and built entirely with Web Audio
// (no audio files, no licensing, fully muteable, no network).
//
// Public API:
//   startMusic(), stopMusic(), toggleMusic()
//   setMusicEnabled(boolean), isMusicEnabled()
//   setMusicVolume(0..1), getMusicVolume()

let _ctx = null;
let _musicGain = null;
let _enabled = localStorage.getItem("minadiction_music_on") !== "0"; // default ON
let _volume = parseFloat(localStorage.getItem("minadiction_music_vol") || "0.35");
let _playing = false;
let _stopId = 0; // increments on stop, so any in-flight scheduled loop cancels itself

const BPM = 82;
const BEAT = 60 / BPM;     // seconds per beat
const BAR = BEAT * 4;
const LOOP_BARS = 8;
const LOOP_LEN = BAR * LOOP_BARS;

// Note frequencies (Hz)
const N = {
  A2: 110.00, E2: 82.41, G2: 98.00,
  E3: 164.81, G3: 196.00, A3: 220.00, C4: 261.63, D4: 293.66, E4: 329.63,
  G4: 392.00, A4: 440.00, C5: 523.25, D5: 587.33, E5: 659.25,
  G5: 783.99,
};

// Lead melody: [noteFreq | 0 (rest), durationInBeats] — total = 32 beats (8 bars × 4).
// Catchy 4+4 phrase, call/response, resolves to A.
const LEAD = [
  // Bar 1 — call
  [N.A4, 0.5], [N.C5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.A4, 1], [N.G4, 1],
  // Bar 2 — response
  [N.E4, 0.5], [N.G4, 0.5], [N.A4, 1], [N.G4, 0.5], [N.E4, 0.5], [0, 1],
  // Bar 3 — rise
  [N.A4, 0.5], [N.C5, 0.5], [N.D5, 0.5], [N.E5, 0.5], [N.D5, 1], [N.C5, 1],
  // Bar 4 — peak & descend
  [N.E5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.A4, 0.5], [N.G4, 1], [0, 1],
  // Bar 5 — variation
  [N.A4, 0.5], [N.C5, 0.5], [N.E5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.A4, 0.5], [N.G4, 1],
  // Bar 6
  [N.E4, 0.5], [N.G4, 0.5], [N.A4, 1], [N.C5, 0.5], [N.A4, 0.5], [0, 1],
  // Bar 7
  [N.G4, 0.5], [N.A4, 0.5], [N.C5, 0.5], [N.A4, 0.5], [N.G4, 0.5], [N.E4, 0.5], [N.G4, 1],
  // Bar 8 — resolve
  [N.A4, 2], [0, 2],
];

// Bass line: one note per beat. Mirrors a steady mining march.
// 32 beats total. Pattern: A A A G | E E G A | A A A G | E G A A | … (root-V root-flat-VII)
const BASS = [
  N.A2, N.A2, N.A2, N.G2,
  N.E2, N.E2, N.G2, N.A2,
  N.A2, N.A2, N.A2, N.G2,
  N.E2, N.G2, N.A2, N.A2,
  N.A2, N.A2, N.E2, N.E2,
  N.G2, N.G2, N.A2, N.A2,
  N.A2, N.A2, N.G2, N.G2,
  N.A2, N.A2, N.E2, N.E2,
];

// Kick drum: 1 on beats 1 and 3 of each bar, 0 elsewhere.
function isKickBeat(beatIdx) {
  const inBar = beatIdx % 4;
  return inBar === 0 || inBar === 2;
}

function ctxRef() {
  if (!_ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    _ctx = new AC();
    _musicGain = _ctx.createGain();
    _musicGain.gain.value = _enabled ? _volume : 0;
    _musicGain.connect(_ctx.destination);
  }
  return _ctx;
}

// ---- Voices ----------------------------------------------------------------

// Plucked lead: triangle + soft sine octave above, AD envelope.
function pluck(freq, when, durBeats) {
  if (!freq) return;
  const c = _ctx;
  const dur = durBeats * BEAT;
  const o1 = c.createOscillator(); o1.type = "triangle"; o1.frequency.value = freq;
  const o2 = c.createOscillator(); o2.type = "sine";     o2.frequency.value = freq * 2;
  const g = c.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.16, when + 0.012);
  g.gain.exponentialRampToValueAtTime(0.04, when + Math.min(0.35, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.05);

  const sub = c.createGain(); sub.gain.value = 0.35;
  o2.connect(sub); sub.connect(g);
  o1.connect(g);
  g.connect(_musicGain);
  o1.start(when); o2.start(when);
  o1.stop(when + dur + 0.08); o2.stop(when + dur + 0.08);
}

// Bass: thick low sawtooth with quick attack and gentle low-pass.
function bassNote(freq, when, durBeats) {
  if (!freq) return;
  const c = _ctx;
  const dur = durBeats * BEAT;
  const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = freq;
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
  const g = c.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.12, when + 0.015);
  g.gain.exponentialRampToValueAtTime(0.04, when + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.02);
  o.connect(lp); lp.connect(g); g.connect(_musicGain);
  o.start(when); o.stop(when + dur + 0.05);
}

// Kick drum: pitched sine sweep + click.
function kick(when) {
  const c = _ctx;
  const o = c.createOscillator(); o.type = "sine";
  o.frequency.setValueAtTime(120, when);
  o.frequency.exponentialRampToValueAtTime(45, when + 0.18);
  const g = c.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.22, when + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
  o.connect(g); g.connect(_musicGain);
  o.start(when); o.stop(when + 0.25);
}

// Soft hi-hat (very low gain) on offbeats — adds groove, fills silence.
function hat(when) {
  const c = _ctx;
  const bufSize = Math.floor(c.sampleRate * 0.05);
  const buf = c.createBuffer(1, bufSize, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
  const src = c.createBufferSource(); src.buffer = buf;
  const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 7000;
  const g = c.createGain(); g.gain.value = 0.04;
  src.connect(hp); hp.connect(g); g.connect(_musicGain);
  src.start(when);
}

// ---- Loop scheduling -------------------------------------------------------

function scheduleLoop(startAt, myId) {
  if (myId !== _stopId) return; // cancelled before this fired
  const c = _ctx;

  // 1) Lead — variable note durations
  let t = startAt;
  for (const [freq, durBeats] of LEAD) {
    if (freq) pluck(freq, t, durBeats);
    t += durBeats * BEAT;
  }

  // 2) Bass — one per beat
  for (let i = 0; i < BASS.length; i++) {
    bassNote(BASS[i], startAt + i * BEAT, 0.95);
  }

  // 3) Kick + hat groove
  const totalBeats = LOOP_BARS * 4;
  for (let b = 0; b < totalBeats; b++) {
    const when = startAt + b * BEAT;
    if (isKickBeat(b)) kick(when);
    // hi-hat on the offbeat (the "and" of each beat)
    hat(when + BEAT * 0.5);
  }

  // Schedule the next loop a little before this one ends, for seamless playback.
  const nextStart = startAt + LOOP_LEN;
  const delayMs = Math.max(0, (nextStart - c.currentTime - 0.2) * 1000);
  setTimeout(() => scheduleLoop(nextStart, myId), delayMs);
}

// ---- Public API ------------------------------------------------------------

export function startMusic() {
  if (_playing || !_enabled) return;
  const c = ctxRef();
  if (c.state === "suspended") c.resume().catch(() => {});
  _playing = true;
  _stopId++;
  const myId = _stopId;
  scheduleLoop(c.currentTime + 0.12, myId);
}

export function stopMusic() {
  if (!_playing) return;
  _playing = false;
  _stopId++; // any in-flight setTimeout will see id mismatch and bail out
  if (_musicGain) {
    // Quick fade-out to avoid clicks.
    const now = _ctx.currentTime;
    _musicGain.gain.cancelScheduledValues(now);
    _musicGain.gain.setValueAtTime(_musicGain.gain.value, now);
    _musicGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    setTimeout(() => {
      if (_musicGain) _musicGain.gain.value = _enabled ? _volume : 0;
    }, 200);
  }
}

export function toggleMusic() {
  if (_playing) stopMusic(); else startMusic();
}

export function setMusicEnabled(on) {
  _enabled = !!on;
  try { localStorage.setItem("minadiction_music_on", on ? "1" : "0"); } catch (_) {}
  if (_musicGain) _musicGain.gain.value = on ? _volume : 0;
  if (on) startMusic(); else stopMusic();
}
export function isMusicEnabled() { return _enabled; }
export function isMusicPlaying() { return _playing; }

export function setMusicVolume(v) {
  _volume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("minadiction_music_vol", String(_volume)); } catch (_) {}
  if (_musicGain && _enabled) _musicGain.gain.value = _volume;
}
export function getMusicVolume() { return _volume; }
