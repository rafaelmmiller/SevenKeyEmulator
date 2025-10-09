(function () {
  function drumKick() {
    const osc = new p5.Oscillator('sine');
    osc.amp(0);
    osc.start();
    osc.freq(110);
    osc.freq(55, 0.06);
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
    const bursts = [0, 40, 80];
    bursts.forEach((ms) => {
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

  function triggerDrum(keyChar /*, degreeIndex */) {
    switch (keyChar) {
      case 'z': drumKick(); break;
      case 's': drumSnare(); break;
      case 'x': drumHat(false); break;
      case 'd': drumTom(); break;
      case 'c': drumHat(true); break;
      case 'f': drumClap(); break;
      case 'v': drumCrash(); break;
    }
  }

  window.Instruments = window.Instruments || {};
  window.Instruments.Drums = { triggerDrum };
})();


