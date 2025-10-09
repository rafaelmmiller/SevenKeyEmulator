(function () {
  function midiToFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  const majorScaleSemitones = [0,2,4,5,7,9,11];

  function triadForDegree(degreeIndex) {
    const degrees = [degreeIndex, (degreeIndex+2)%7, (degreeIndex+4)%7];
    const semis = degrees.map((deg, i) => majorScaleSemitones[deg] + 12 * Math.floor((degreeIndex + 2*i)/7));
    return semis;
  }

  function playTriad({ degreeIndex, transposeSemitones=0, baseMidiC4=60 }) {
    const triadSemis = triadForDegree(degreeIndex).map(semi => semi + transposeSemitones);
    const freqs = triadSemis.map(semi => midiToFreq(baseMidiC4 + semi));
    const oscs = freqs.map(freq => {
      const osc = new p5.Oscillator();
      osc.setType('sine');
      osc.freq(freq);
      osc.amp(0);
      osc.start();
      osc.amp(0.8, 0.02);
      return osc;
    });
    return oscs;
  }

  function stopOscs(oscs) {
    if (!oscs) return;
    oscs.forEach(osc => { osc.amp(0,0.03); setTimeout(() => osc.stop(), 60); });
  }

  window.Instruments = window.Instruments || {};
  window.Instruments.Chords = { playTriad, stopOscs };
})();


