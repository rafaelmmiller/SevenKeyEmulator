// Diatonic scale (in semitones from C) for a major key: C D E F G A B
const majorScaleSemitones = [0, 2, 4, 5, 7, 9, 11];

// Mapping chord trigger keys → degree index in the scale (left→right like piano)
// z s x d c f v => I, ii, iii, IV, V, vi, vii°
const chordKeyToDegreeIndex = { z: 0, s: 1, x: 2, d: 3, c: 4, f: 5, v: 6 };

// Base MIDI note for C4
const baseMidiC4 = 60;

let transposeSemitones = 0; // changed by Q/W

let oscillators = {};
let prevKeysPressed = [];
let currentlyHeldChordKeys = new Set();
let bassOsc = null;
let activeBassKey = null;
// Metronome state
let metronomeOn = false;
let metronomeIntervalId = null;
let metronomeBpm = 120;
let metronomeBeatIndex = 0; // 0..3
let metronomeHoldPrev = false;
let metronomePreviewStarted = false;
let lastTransportPlaying = false;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function triadForDegree(degreeIndex) {
  // Build a triad: degree, degree+2, degree+4 (stacked thirds)
  const degrees = [degreeIndex, (degreeIndex + 2) % 7, (degreeIndex + 4) % 7];
  // Calculate semitone offsets relative to C within one or two octaves to keep voicing sensible
  const semis = degrees.map((deg, i) => majorScaleSemitones[deg] + 12 * Math.floor((degreeIndex + 2 * i) / 7));
  return semis;
}

function setup() {
  createCanvas(400, 400);
}

// active voices keyed by chord key -> array of oscillators
let activeChordOscillators = {};

function startChordForKey(chordKey) {
  const degreeIndex = chordKeyToDegreeIndex[chordKey];
  if (degreeIndex === undefined) return;
  currentlyHeldChordKeys.add(chordKey);

  const instrument = (window.Controller && Controller.state && Controller.state.currentInstrument) || 'Chords';

  // Ensure audio context is running on first gesture
  if (typeof getAudioContext === 'function') {
    try {
      const ac = getAudioContext();
      if (ac && ac.state !== 'running' && typeof userStartAudio === 'function') {
        userStartAudio();
      }
    } catch (e) {}
  }

  if (instrument === 'Chords') {
    const triadSemis = triadForDegree(degreeIndex).map(semi => semi + transposeSemitones);
    const baseMidi = baseMidiC4; // base root around middle C
    const freqs = triadSemis.map(semi => midiToFreq(baseMidi + semi));
    const oscs = freqs.map(freq => {
      const osc = new p5.Oscillator();
      osc.setType('sine');
      osc.freq(freq);
      osc.amp(0);
      osc.start();
      osc.amp(0.8, 0.02);
      return osc;
    });
    activeChordOscillators[chordKey] = oscs;
  } else if (instrument === 'Bass') {
    // monophonic bass oscillator
    const rootSemi = majorScaleSemitones[degreeIndex] + transposeSemitones - 12; // one octave down
    const freq = midiToFreq(baseMidiC4 + rootSemi);
    if (!bassOsc) {
      bassOsc = new p5.Oscillator();
      bassOsc.setType('triangle');
      bassOsc.freq(freq);
      bassOsc.amp(0);
      bassOsc.start();
  } else {
      bassOsc.freq(freq);
    }
    bassOsc.amp(0.9, 0.01);
    activeBassKey = chordKey;
  } else if (instrument === 'Drums') {
    // Drum one-shots by key
    triggerDrum(chordKey, degreeIndex);
  }

  // Capture event if recording is active
  if (window.Controller && Controller.state && Controller.state.recordingActive) {
    const tr = Controller.state.recordingTrack;
    if (tr) {
      const relMs = (Controller.state.transportMs || 0) - (Controller.state.captureTransportStartMs || 0);
      // one-shots list for drums
      if (!Controller.state.trackEvents[tr]) Controller.state.trackEvents[tr] = [];
      Controller.state.trackEvents[tr].push({ t: relMs, type: 'down', key: chordKey });
      // sustained notes list for chords/bass
      const id = `${tr}:${chordKey}`;
      if (!Controller.state.activeNoteStartByTrackKey) Controller.state.activeNoteStartByTrackKey = {};
      Controller.state.activeNoteStartByTrackKey[id] = relMs;
    }
  }
}

function stopChordForKey(chordKey) {
  currentlyHeldChordKeys.delete(chordKey);
  const instrument = (window.Controller && Controller.state && Controller.state.currentInstrument) || 'Chords';
  if (instrument === 'Chords') {
    const oscs = activeChordOscillators[chordKey];
    if (!oscs) return;
    oscs.forEach(osc => {
      osc.amp(0, 0.03);
      setTimeout(() => osc.stop(), 60);
    });
    delete activeChordOscillators[chordKey];
  } else if (instrument === 'Bass') {
    // stop bass when no chord keys are held
    if (currentlyHeldChordKeys.size === 0 && bassOsc) {
      bassOsc.amp(0, 0.03);
    }
  } else if (instrument === 'Finger') {
    // one-shots already stopped automatically
  }

  // Capture note up if recording
  if (window.Controller && Controller.state && Controller.state.recordingActive) {
    const tr = Controller.state.recordingTrack;
    if (tr) {
      const relMs = (Controller.state.transportMs || 0) - (Controller.state.captureTransportStartMs || 0);
      if (!Controller.state.trackEvents[tr]) Controller.state.trackEvents[tr] = [];
      Controller.state.trackEvents[tr].push({ t: relMs, type: 'up', key: chordKey });
      // finalize sustained note duration
      const id = `${tr}:${chordKey}`;
      const startMs = Controller.state.activeNoteStartByTrackKey ? Controller.state.activeNoteStartByTrackKey[id] : undefined;
      if (startMs !== undefined) {
        const durMs = Math.max(0, relMs - startMs);
        if (!Controller.state.notesByTrack[tr]) Controller.state.notesByTrack[tr] = [];
        Controller.state.notesByTrack[tr].push({ t: startMs, durMs, key: chordKey });
        delete Controller.state.activeNoteStartByTrackKey[id];
      }
    }
  }
}

// ---- Drum synthesis helpers ----
function triggerDrum(keyChar, degreeIndex) {
  switch (keyChar) {
    case 'z':
      drumKick();
      break;
    case 's':
      drumSnare();
      break;
    case 'x':
      drumHat(false);
      break;
    case 'd':
      drumTom();
      break;
    case 'c':
      drumHat(true);
      break;
    case 'f':
      drumClap();
      break;
    case 'v':
      drumCrash();
      break;
    default: {
      // fallback blip
      const rootSemi = majorScaleSemitones[degreeIndex] + transposeSemitones;
      const freq = midiToFreq(baseMidiC4 + rootSemi);
      const osc = new p5.Oscillator();
      osc.setType('sine');
      osc.freq(freq);
      osc.amp(0);
      osc.start();
      osc.amp(0.8, 0.005);
      setTimeout(() => { osc.amp(0, 0.05); setTimeout(() => osc.stop(), 120); }, 80);
    }
  }
}

// ---- Metronome ----
function startMetronome() {
  if (metronomeOn) return;
  metronomeOn = true;
  if (window.Controller && Controller.state) Controller.state.metronomeOn = true;
  metronomeBeatIndex = 0;
  const intervalMs = computeMetronomeIntervalMs();
  if (metronomeIntervalId) clearInterval(metronomeIntervalId);
  metronomeIntervalId = setInterval(() => {
    clickMetronome(metronomeBeatIndex);
    metronomeBeatIndex = (metronomeBeatIndex + 1) % 4;
  }, intervalMs);
}

function pauseMetronome() {
  if (!metronomeOn) return;
  metronomeOn = false;
  if (window.Controller && Controller.state) Controller.state.metronomeOn = false;
  if (metronomeIntervalId) clearInterval(metronomeIntervalId);
  metronomeIntervalId = null;
}

function stopMetronome() {
  pauseMetronome();
  metronomeBeatIndex = 0;
}

function refreshMetronomeTempoIfRunning() {
  if (!metronomeOn) return;
  const intervalMs = computeMetronomeIntervalMs();
  if (metronomeIntervalId) clearInterval(metronomeIntervalId);
  metronomeIntervalId = setInterval(() => {
    clickMetronome(metronomeBeatIndex);
    metronomeBeatIndex = (metronomeBeatIndex + 1) % 4;
  }, intervalMs);
}

function computeMetronomeIntervalMs() {
  const bpm = (window.Controller && Controller.state && Controller.state.metronomeBpm) || metronomeBpm;
  metronomeBpm = bpm;
  let factor = 1.0;
  if (!metronomePreviewStarted && window.Controller && Controller.state) {
    const delta = Controller.state.transportSpeed || 0;
    factor = Math.abs(1.0 + delta);
    if (!isFinite(factor) || factor <= 0) factor = 1.0;
  }
  const effBpm = bpm * factor;
  return (60 / effBpm) * 1000;
}

function clickMetronome(beatIndex) {
  // Accent beat 1 with higher pitch, others lower
  const freq = beatIndex === 0 ? 2000 : 1200;
  const osc = new p5.Oscillator('square');
  const filt = new p5.Filter('highpass');
  filt.freq(800);
  osc.disconnect();
  osc.connect(filt);
  filt.amp(0);
  osc.freq(freq);
  osc.start();
  filt.amp(0.6, 0.001);
  setTimeout(() => { filt.amp(0, 0.03); setTimeout(() => osc.stop(), 60); }, 20);
}

function drumKick() {
  const osc = new p5.Oscillator('sine');
  osc.amp(0);
  osc.start();
  // pitch drop 110 -> 55 Hz
  osc.freq(110);
  osc.freq(55, 0.06);
  // amp env
  osc.amp(1.0, 0.005);
  setTimeout(() => { osc.amp(0, 0.15); setTimeout(() => osc.stop(), 200); }, 30);
}

function drumSnare() {
  const noise = new p5.Noise('white');
  const filt = new p5.Filter('bandpass');
  filt.freq(1800);
  filt.res(1.2);
  noise.disconnect();
  noise.connect(filt);
  filt.amp(0);
  noise.start();
  filt.amp(0.9, 0.001);
  setTimeout(() => { filt.amp(0, 0.18); setTimeout(() => noise.stop(), 220); }, 20);

  // body tone
  const tone = new p5.Oscillator('sine');
  tone.freq(190);
  tone.amp(0);
  tone.start();
  tone.amp(0.4, 0.002);
  setTimeout(() => { tone.amp(0, 0.12); setTimeout(() => tone.stop(), 160); }, 10);
}

function drumHat(open) {
  const noise = new p5.Noise('white');
  const hp = new p5.Filter('highpass');
  hp.freq(9000);
  hp.res(0.7);
  noise.disconnect();
  noise.connect(hp);
  hp.amp(0);
  noise.start();
  hp.amp(0.7, 0.001);
  const decay = open ? 0.45 : 0.06;
  setTimeout(() => { hp.amp(0, decay); setTimeout(() => noise.stop(), Math.max(80, decay*1000)); }, 10);
}

function drumTom() {
  const osc = new p5.Oscillator('sine');
  osc.amp(0);
  osc.start();
  // 220 -> 170 Hz gentle drop
  osc.freq(220);
  osc.freq(170, 0.12);
  osc.amp(0.9, 0.003);
  setTimeout(() => { osc.amp(0, 0.22); setTimeout(() => osc.stop(), 260); }, 20);
}

function drumClap() {
  const noise = new p5.Noise('white');
  const bp = new p5.Filter('bandpass');
  bp.freq(2000);
  bp.res(1.5);
  noise.disconnect();
  noise.connect(bp);
  bp.amp(0);
  noise.start();
  // multiple short bursts
  const bursts = [0, 40, 80];
  bursts.forEach((ms, i) => {
    setTimeout(() => { bp.amp(0.8, 0.001); }, ms);
    setTimeout(() => { bp.amp(0, 0.03); }, ms + 15);
  });
  setTimeout(() => noise.stop(), 260);
}

function drumCrash() {
  const noise = new p5.Noise('white');
  const hp = new p5.Filter('highpass');
  hp.freq(6000);
  hp.res(0.8);
  noise.disconnect();
  noise.connect(hp);
  hp.amp(0);
  noise.start();
  hp.amp(0.8, 0.001);
  setTimeout(() => { hp.amp(0, 1.0); setTimeout(() => noise.stop(), 1100); }, 30);
}

function draw() {
  background(220);

  let keysPressed = getKeysPressed();

  // Update controller (function-hold handling) and get consumed keys
  let consumed = new Set();
  let activeFunction = null;
  if (window.Controller && Controller.update) {
    const upd = Controller.update(keysPressed, prevKeysPressed);
    consumed = upd.consumed || new Set();
    activeFunction = (upd.state && upd.state.activeFunction) || null;
    // If controller adjusted BPM while running, refresh interval
    refreshMetronomeTempoIfRunning();
    // Start preview tick on r-hold start
    const rHold = !!(upd.state && upd.state.rHoldActive);
    if (rHold && !metronomeHoldPrev) {
      if (!metronomeOn) { startMetronome(); metronomePreviewStarted = true; }
    }
    // r tap toggles metronome
    let didToggle = false;
    if (upd.state && upd.state.metronomeToggleRequested) {
      if (window.Controller && Controller.state) {
        Controller.state.metronomeOn = !Controller.state.metronomeOn;
      }
      upd.state.metronomeToggleRequested = false;
      didToggle = true;
    }
    // Stop preview on r-hold end if we started it and no toggle occurred
    if (!rHold && metronomeHoldPrev) {
      if (metronomePreviewStarted && !didToggle && metronomeOn) {
        pauseMetronome();
      }
      metronomePreviewStarted = false;
    }
    metronomeHoldPrev = rHold;
  }

  // Start/stop metronome based on transport state when metronomeOn flag is true
  if (window.Controller && Controller.state && !metronomePreviewStarted) {
    const playing = !!Controller.state.transportPlaying;
    if (playing !== lastTransportPlaying) {
      if (Controller.state.metronomeOn && playing && !metronomeOn) {
        startMetronome();
      } else if ((!playing) && metronomeOn) {
        pauseMetronome();
      }
    }
    refreshMetronomeTempoIfRunning();
    lastTransportPlaying = playing;
  }

  // Maintain transport time for UI timeline (runs when transport playing or recording)
  if (window.Controller && Controller.state) {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const running = !!(Controller.state.recordingActive || Controller.state.transportPlaying);
    if (running && !Controller.state.seekHoldActive) {
      // tick by speed when transportPlaying; else sync to wall time (metronome/recording)
      if (Controller.state.transportPlaying) {
        const last = Controller.state.lastTransportTickMs || now;
        const dt = now - last;
        Controller.state.lastTransportTickMs = now;
        // speed mapping: 0 means 1x; positive speeds go faster, negatives go reverse
        const speedDelta = Controller.state.transportSpeed || 0.0;
        const factor = 1.0 + speedDelta; // 0.0 -> 1x, 0.1 -> 1.1x, -0.5 -> 0.5x, <0 -> reverse
        Controller.state.transportMs = Math.max(0, (Controller.state.transportMs || 0) + dt * factor);
      } else {
        if (!Controller.state.transportStartMs) {
          const curMs = Controller.state.transportMs || 0;
          Controller.state.transportStartMs = now - curMs;
        }
        Controller.state.transportMs = now - Controller.state.transportStartMs;
      }
    } else {
      // pause transport timekeeping (retain current position)
      Controller.state.transportStartMs = null;
      Controller.state.lastTransportTickMs = null;
    }
  }

  // Simple playback of recorded drum one-shots aligned to timeline
  if (window.Controller && Controller.state && Controller.state.trackEvents) {
    const st = Controller.state;
    const nowMs = st.transportMs || 0;
    const lastMs = st.lastPlaybackMs || 0;
    const forward = (st.transportSpeed || 0) >= -1.0; // treat factor>=0 as forward
    const factor = 1 + (st.transportSpeed || 0);
    const instrument = st.currentInstrument || 'Chords';
    // Only auto-play drums tracks when instrument is Drums or for all tracks with locked instrument Drums
    for (const trKey in st.trackEvents) {
      const trInst = st.tracksInstrument && st.tracksInstrument[trKey];
      const playDrums = (trInst === 'Drums' || instrument === 'Drums');
      if (!playDrums) continue;
      const events = st.trackEvents[trKey];
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (ev.type !== 'down') continue; // one-shots
        const t = ev.t + (st.captureTransportStartMs || 0);
        if (factor >= 0) {
          if (t > lastMs && t <= nowMs) triggerDrum(ev.key, 0);
        } else {
          if (t < lastMs && t >= nowMs) triggerDrum(ev.key, 0);
        }
      }
    }
    st.lastPlaybackMs = nowMs;
  }

  drawKeyboard(keysPressed);

  // Handle transpose with 5/6 (momentary), unless controller consumes them
  const was5 = prevKeysPressed.includes('5');
  const is5 = keysPressed.includes('5');
  const was6 = prevKeysPressed.includes('6');
  const is6 = keysPressed.includes('6');
  if (!consumed.has('5') && !was5 && is5) transposeSemitones -= 1;
  if (!consumed.has('6') && !was6 && is6) transposeSemitones += 1;

  // Transport-like controls: 3 = stop
  const wasStop = prevKeysPressed.includes('3');
  const isStop = keysPressed.includes('3');
  if (!wasStop && isStop) {
    stopMetronome();
  }

  // Start chords for newly pressed chord keys (only when not in a function and not consumed)
  for (let key of keysPressed) {
    if ((key in chordKeyToDegreeIndex) && !prevKeysPressed.includes(key) && !consumed.has(key) && !activeFunction) {
      startChordForKey(key);
    }
  }

  // Stop chords for released keys
  for (let key of prevKeysPressed) {
    if ((key in chordKeyToDegreeIndex) && !keysPressed.includes(key)) {
      stopChordForKey(key);
    }
  }

  prevKeysPressed = keysPressed;
}