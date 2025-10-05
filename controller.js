(function () {
  const trackKeys = ['z','s','x','d','c','f','v'];
  const functionHold = { '4': 'selectTrack' };

  const state = {
    selectedTrack: 1,
    activeFunction: null,
    displayText: '',
    display: { type: 'text', text: '' },
    metronomeBpm: 120,
    metronomeOn: false,
    // metronome interaction
    rHoldActive: false,
    rAdjusted: false,
    metronomeToggleRequested: false
  };

  const menu = { items: ['Drums','Chords','Bass'], index: 0 };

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


