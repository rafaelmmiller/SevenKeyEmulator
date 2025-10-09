(function () {
  const ProgramState = {
    selectedTrack: 1,
    instrumentMenu: { items: ['Drums','Chords','Bass'], index: 0 },
    currentInstrument: 'Drums',
    metronomeBpm: 120,
    metronomeOn: false,
    // transport/timeline
    transportPlaying: false,
    transportSpeed: 0.0,
    transportMs: 0,
    transportStartMs: null,
    lastTransportTickMs: null,
    lastPlaybackMs: 0,
    // seek defaults
    seekHoldActive: false,
    seekBaseMs: 200,
    seekCount: 0,
    lastSeekDir: 0,
    lastSeekTimeMs: 0,
    lastSeekRepeatMs: 0,
    seekPerformed: false,
    // record
    recordArmedByTrack: {},
    recordingActive: false,
    recordingTrack: null,
    captureStartMs: 0,
    captureTransportStartMs: 0,
    trackEvents: {},
    notesByTrack: {},
    tracksInstrument: {},
    activeNoteStartByTrackKey: {},
    // UI display
    display: { type: 'text', text: '' },
    activeFunction: null
  };

  window.ProgramState = ProgramState;
})();


