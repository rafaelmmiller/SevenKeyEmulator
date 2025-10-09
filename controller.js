(function () {
  const trackKeys = ['z','s','x','d','c','f','v'];
  const functionHold = { '4': 'selectTrack' };

  // Use centralized ProgramState
  const state = (typeof window !== 'undefined' && window.ProgramState) ? window.ProgramState : {
    selectedTrack: 1,
    instrumentMenu: { items: ['Drums','Chords','Bass'], index: 0 },
    currentInstrument: 'Drums',
    activeFunction: null,
    displayText: '',
    display: { type: 'text', text: '' },
    metronomeBpm: 120,
    metronomeOn: false,
    rHoldActive: false,
    rAdjusted: false,
    metronomeToggleRequested: false,
    recordArmedByTrack: {},
    recordingActive: false,
    recordingTrack: null,
    captureStartMs: 0,
    captureTransportStartMs: 0,
    trackEvents: {},
    tracksInstrument: {},
    activeNoteStartByTrackKey: {},
    notesByTrack: {},
    transportPlaying: false,
    transportSpeed: 0.0,
    lastTransportTickMs: null,
    transportMs: 0,
    lastPlaybackMs: 0,
    seekHoldActive: false,
    seekBaseMs: 200,
    seekCount: 0,
    lastSeekDir: 0,
    lastSeekTimeMs: 0,
    seekPerformed: false,
    lastSeekRepeatMs: 0,
    playPressTimeMs: 0,
    holdTapThresholdMs: 200
  };

  // Reference instrument menu from state
  const menu = state.instrumentMenu || (state.instrumentMenu = { items: ['Drums','Chords','Bass'], index: 0 });

  function setInstrument(name) {
    // Placeholder – wire to your real instrument setter later
    state.currentInstrument = name;
  }

  function getActiveFunction(keys) {
    for (const k in functionHold) if (keys.includes(k)) return functionHold[k];
    return null;
  }

  function keyToTrackIndex(k) {
    const i = trackKeys.indexOf(k);
    return i >= 0 ? (i + 1) : null; // 1..7
  }

  function update(keys, prev) {
    const consumed = new Set();
    state.activeFunction = getActiveFunction(keys);

    // Metronome adjust when r is held
    if (keys.includes('r')) {
      state.activeFunction = 'metronomeMenu';
      state.rHoldActive = true;
      // adjust bpm with 5/6 on edges, clamp 40..240
      if (!prev.includes('5') && keys.includes('5')) { state.metronomeBpm = Math.max(40, state.metronomeBpm - 1); state.rAdjusted = true; }
      if (!prev.includes('6') && keys.includes('6')) { state.metronomeBpm = Math.min(240, state.metronomeBpm + 1); state.rAdjusted = true; }

      state.display = { type: 'bpm', bpm: state.metronomeBpm };
      return { consumed: new Set(['5','6']), state };
    }

    // r released: toggle metronome if no adjustment occurred
    if (state.rHoldActive && prev.includes('r') && !keys.includes('r')) {
      if (!state.rAdjusted) state.metronomeToggleRequested = true;
      state.rHoldActive = false;
      state.rAdjusted = false;
    }

    // Instrument menu when '3' is held (pause button)
    if (keys.includes('3')) {
      state.activeFunction = 'instrumentMenu';
      // rotate menu with 5/6 on edges
      if (!prev.includes('5') && keys.includes('5')) menu.index = (menu.index - 1 + menu.items.length) % menu.items.length;
      if (!prev.includes('6') && keys.includes('6')) menu.index = (menu.index + 1) % menu.items.length;

      state.display = {
        type: 'menu',
        current: menu.items[menu.index],
        next: menu.items[(menu.index + 1) % menu.items.length],
        prev: menu.items[(menu.index - 1 + menu.items.length) % menu.items.length],
        index: menu.index,
        length: menu.items.length
      };

      return { consumed: new Set(['5','6']), state };
    }

    // --- Edge actions: Record (1) arm toggle; Play (2) toggles recording if armed ---
    const recArmPressed = !prev.includes('1') && keys.includes('1');
    if (recArmPressed) {
      const tr = state.selectedTrack || 1;
      const armed = !!state.recordArmedByTrack[tr];
      state.recordArmedByTrack[tr] = !armed;
    }

    // Defer play/record toggle to key release to distinguish tap vs seek-hold

    // On play (2) press: mark press time and reset seek flag
    const playPressed = (!prev.includes('2') && keys.includes('2'));
    if (playPressed) {
      state.playPressTimeMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      state.seekPerformed = false;
    }

    // Seeking: while holding play (2), 5/6 jump backward/forward with accelerating step
    if (keys.includes('2') && !state.activeFunction) {
      state.seekHoldActive = true;
      if (typeof state.seekBaseMs !== 'number' || !isFinite(state.seekBaseMs) || state.seekBaseMs <= 0) {
        state.seekBaseMs = 200;
      }
      const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      let didSeek = false;
      let dir = 0;
      // Option A: 5 = backward, 6 = forward
      if (!prev.includes('5') && keys.includes('5')) { dir = -1; consumed.add('5'); didSeek = true; }
      if (!prev.includes('6') && keys.includes('6')) { dir = +1; consumed.add('6'); didSeek = true; }
      if (didSeek && dir !== 0) {
        if (state.lastSeekDir === dir && (nowMs - state.lastSeekTimeMs) < 500) {
          state.seekCount = Math.min(8, state.seekCount + 1);
        } else {
          state.seekCount = 0;
        }
        const base = Number(state.seekBaseMs) || 0;
        const step = 1 + (Number(state.seekCount) || 0);
        const delta = base * step;
        const cur = Number(state.transportMs);
        const curMs = Number.isFinite(cur) ? cur : 0;
        const next = curMs + dir * delta;
        console.log('[SEEK tap]', {dir, base, step, delta, curMs, next});
        state.transportMs = Math.max(0, next);
        state.lastSeekDir = dir;
        state.lastSeekTimeMs = nowMs;
        state.seekPerformed = true;
        state.lastSeekRepeatMs = nowMs;
      }
      // Auto-repeat while holding 5/6
      const heldDir = keys.includes('6') ? +1 : (keys.includes('5') ? -1 : 0);
      if (heldDir !== 0) {
        const interval = Math.max(60, 200 - state.seekCount * 20); // faster with more taps
        if (!state.lastSeekRepeatMs) state.lastSeekRepeatMs = nowMs;
        if (nowMs - state.lastSeekRepeatMs >= interval) {
          const base = Number(state.seekBaseMs) || 0;
          const step = 1 + (Number(state.seekCount) || 0);
          const delta = base * step;
          const cur = Number(state.transportMs);
          const curMs = Number.isFinite(cur) ? cur : 0;
          const next = curMs + heldDir * delta;
          console.log('[SEEK hold]', {heldDir, base, step, delta, curMs, next});
          state.transportMs = Math.max(0, next);
          state.lastSeekRepeatMs = nowMs;
          state.seekPerformed = true;
          state.lastSeekDir = heldDir;
        }
      }
    }
    if (prev.includes('2') && !keys.includes('2')) {
      state.seekHoldActive = false;
      state.seekCount = 0;
      state.lastSeekDir = 0;
      state.lastSeekRepeatMs = 0;
      const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const heldMs = state.playPressTimeMs ? (nowMs - state.playPressTimeMs) : 0;
      const wasHold = state.seekPerformed || (heldMs >= (state.holdTapThresholdMs || 200));
      // If no hold/seek occurred, treat as tap: toggle play/record; otherwise stop
      const tr = state.selectedTrack || 1;
      if (!wasHold) {
        if (state.recordArmedByTrack[tr]) {
          state.recordingActive = !state.recordingActive;
          if (state.recordingActive) {
            state.recordingTrack = tr;
            state.captureStartMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            state.captureTransportStartMs = state.transportMs || 0;
            if (!state.trackEvents[tr]) state.trackEvents[tr] = [];
            state.tracksInstrument[tr] = state.currentInstrument || 'Chords';
          } else {
            state.recordingTrack = null;
          }
        } else {
          state.transportPlaying = !state.transportPlaying;
          state.lastTransportTickMs = null;
        }
      } else {
        // if it was a seek-hold, always stop transport after release
        state.transportPlaying = false;
        state.lastTransportTickMs = null;
      }
      state.playPressTimeMs = 0;
      state.seekPerformed = false;
    }

    // Commit instrument selection on '3' release
    if (prev.includes('3') && !keys.includes('3')) {
      setInstrument(menu.items[menu.index]);
    }

    if (state.activeFunction === 'selectTrack') {
      state.displayText = 'Select tracks 1–7 (z s x d c f v)';
      for (const k of trackKeys) {
        const justPressed = !prev.includes(k) && keys.includes(k);
        if (justPressed) {
          const t = keyToTrackIndex(k);
          if (t) state.selectedTrack = t;
          consumed.add(k);
        }
      }
      state.display = { type: 'text', text: state.displayText, selectedTrack: state.selectedTrack };
    } else {
      state.displayText = '';
      state.display = { type: 'text', text: '', selectedTrack: state.selectedTrack };
    }

    return { consumed, state };
  }

  function getDisplay() { return state.display; }

  window.Controller = { update, getDisplay, state };
})();


