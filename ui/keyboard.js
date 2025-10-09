function drawButton(isPressed, x, y, width, height, type) {
  if (isPressed) {
    fill(0);
  } else {
    fill(255);
  }
  rect(x, y, width, height);

  if (type === "record") {
    noStroke();
    fill('red');
    circle(x + width / 2, y + height / 2, 40);
    fill('white');
    circle(x + width / 2, y + height / 2, 35);
    fill('red');
    circle(x + width / 2, y + height / 2, 20);
    stroke(0);
  }

  if (type === "play") {
    noStroke();
    // Draw black triangle (play symbol)
    fill(0);
    let cx = x + width / 2;
    let cy = y + height / 2;
    let size = 18;
    let h = size * Math.sqrt(3) / 2;
    triangle(
      cx - size / 2, cy - h / 2,
      cx - size / 2, cy + h / 2,
      cx + size / 2, cy
    );
    stroke(0);
  }

  if (type === "stop") {
    noStroke();
    fill(0);
    rect(x + width / 2 - 9, y + height / 2 - 9, 18, 18, 0);
    stroke(0);
  }

  if (type === "selectTrack") {
    noStroke();
    const pad = 10;
    const barH = 6;
    const gap = 6;
    const cx = x + width / 2;
    const left = x + pad;
    const right = x + width - pad;
    const topY = y + height/2 - (barH*1.5 + gap);
    
    fill(200); rect(left, topY, right-left, barH, 2);
    fill(0);   rect(left, topY + barH + gap, right-left, barH, 2); // selected
    fill(200); rect(left, topY + 2*(barH + gap), right-left, barH, 2);
    stroke(0);
  }

  if (type === "instrument") {
    noFill();
    stroke(0);
    const left = x + 8, right = x + width - 8, mid = y + height/2;
    beginShape();
    for (let i = 0; i <= 16; i++) {
      const t = i/16;
      const px = left + (right - left)*t;
      const py = mid + Math.sin(t * TWO_PI) * 8;
      vertex(px, py);
    }
    endShape();
  }

  if (type === "metronome") {
    // classic pendulum metronome
    noFill();
    stroke(0);
    const cx = x + width/2, cy = y + height/2;

    // body (pyramid)
    beginShape();
    vertex(cx - 14, cy + 14);
    vertex(cx + 14, cy + 14);
    vertex(cx + 8, cy - 16);
    vertex(cx - 8, cy - 16);
    endShape(CLOSE);

    // scale marks
    line(cx - 6, cy - 8, cx + 6, cy - 8);
    line(cx - 5, cy - 2, cx + 5, cy - 2);

    // arm
    const armAngle = -PI/6; // slight tilt; animate if you want
    const ax = cx + 1, ay = cy - 14;
    line(ax, ay, ax + 20 * cos(armAngle), ay + 20 * sin(armAngle));

    // weight on arm
    fill(0);
    noStroke();
    circle(ax + 12 * cos(armAngle), ay + 12 * sin(armAngle), 5);
    stroke(0);
  }

}

function drawKeyboard(keysPressed) {
  // Display area (3 buttons wide x 1 button high)
  const btnW = 55;
  const btnH = 55;
  const gap = 5; // implied by positions in layout
  const displayX = 30;
  const displayY = 20;
  const displayW = btnW * 3 + gap * 2; // 175
  const displayH = btnH;               // 55
  push();
  noFill();
  stroke(0);
  rect(displayX, displayY, displayW, displayH);
  // Header text (top-left): previous option when menu is active, else current instrument
  fill(0);
  textAlign(LEFT, TOP);
  textSize(10);
  let headerText = 'READY';
  let showMet = false;
  if (window.Controller) {
    const disp = Controller.getDisplay ? Controller.getDisplay() : null;
    if (disp && disp.type === 'menu') {
      headerText = disp.prev || '';
    } else if (Controller.state && Controller.state.currentInstrument) {
      headerText = Controller.state.currentInstrument;
    }
    showMet = !!(Controller.state && Controller.state.metronomeOn);
  }
  text(headerText, displayX + 8, displayY + 4);
  if (showMet) {
    // Draw a small 'M' at bottom-right when metronome is on
    textAlign(RIGHT, BOTTOM);
    text('M', displayX + displayW - 8, displayY + displayH - 4);
  }
  // Record indicator (top-right): show when record is armed or recording
  if (window.Controller && Controller.state) {
    const st = Controller.state;
    const selTr = st.selectedTrack || 1;
    const armed = !!(st.recordArmedByTrack && st.recordArmedByTrack[selTr]);
    const active = !!st.recordingActive;
    if (armed || active) {
      if (active) {
        noStroke();
        fill('red');
        circle(displayX + displayW - 12, displayY + 12, 10);
      } else {
        noFill();
        stroke('red');
        circle(displayX + displayW - 12, displayY + 12, 10);
        stroke(0);
      }
      stroke(0);
    }
  }

  // Display text from Controller (function prompts, selected track, menus)
  fill(0);
  textAlign(RIGHT, CENTER);
  let dispText = '';
  let selectedTrackText = '';
  let menuRender = null;
  if (window.Controller && Controller.getDisplay) {
    const disp = Controller.getDisplay();
    if (disp && disp.type === 'menu') {
      menuRender = disp; // { current, next, index, length }
    } else {
      if (disp && disp.text) dispText = disp.text;
      if (disp && typeof disp.selectedTrack === 'number') {
        selectedTrackText = `${disp.selectedTrack}`;
      }
    }
  }
  if (menuRender) {
    // Left-aligned current item (big)
    textAlign(LEFT, CENTER);
    textSize(20);
    text(menuRender.current, displayX + 8, displayY + displayH / 2 - 6);
    // Left-aligned next item (small) near bottom
    textAlign(LEFT, BOTTOM);
    textSize(12);
    text(menuRender.next, displayX + 8, displayY + displayH - 6);
  } else if (window.Controller && Controller.getDisplay && Controller.getDisplay().type === 'bpm') {
    // BPM adjust display
    textAlign(LEFT, CENTER);
    textSize(18);
    const disp = Controller.getDisplay();
    text(`BPM ${disp.bpm}`, displayX + 8, displayY + displayH / 2 - 6);
  } else {
    // Timecode at top-right (mm:ss:cc)
    let timeText = '';
    if (window.Controller && Controller.state) {
      const t = Math.max(0, Controller.state.transportMs || 0);
      const mm = Math.floor(t / 60000);
      const ss = Math.floor((t % 60000) / 1000);
      const cs = Math.floor((t % 1000) / 10); // centiseconds
      const pad2 = (n) => (n < 10 ? '0' + n : '' + n);
      timeText = `${pad2(mm)}:${pad2(ss)}:${pad2(cs)}`;
    }
    let displayText = timeText || dispText;
    if (selectedTrackText) displayText += `   ${selectedTrackText}`;
    text(displayText, displayX + displayW - 8, displayY + 8);
  }

  // Timeline: horizontal track line with event ticks and moving playhead
  if (window.Controller && Controller.state) {
    const st = Controller.state;
    const left = displayX + 8;
    const right = displayX + displayW - 8;
    const midY = displayY + displayH / 2 + 10;
    // base line
    stroke(0);
    line(left, midY, right, midY);
    // scale: show ~4s across full width
    const viewMs = 4000;
    const widthPx = right - left;
    const msToPx = widthPx / viewMs;
    const tNow = st.transportMs || 0;
    const centerX = left + widthPx / 2;
    const rawPlayX = left + tNow * msToPx;
    const scroll = Math.max(0, rawPlayX - centerX);
    // grid ticks (beat and subdivisions)
    const bpm = st.metronomeBpm || 120;
    const beatMs = 60000 / bpm;
    const subDiv = 4; // quarters of a beat (16th if in 4/4)
    const leftMs = scroll / msToPx;
    const rightMs = (scroll + widthPx) / msToPx;
    // draw minor subdivision ticks
    stroke(180);
    const firstSubIndex = Math.floor(leftMs / (beatMs / subDiv));
    for (let i = firstSubIndex; ; i++) {
      const t = i * (beatMs / subDiv);
      if (t > rightMs) break;
      const x = left + t * msToPx - scroll;
      const isBeat = (i % subDiv) === 0;
      const h = isBeat ? 10 : 4;
      line(x, midY - h, x, midY + h);
    }
    // draw events for all tracks
    if (st.trackEvents) {
      for (const trKey in st.trackEvents) {
        const isSel = (parseInt(trKey, 10) === (st.selectedTrack || 1));
        stroke(isSel ? 'black' : 150);
        const events = st.trackEvents[trKey];
        for (let i = 0; i < events.length; i++) {
          const ev = events[i];
          const x = left + ev.t * msToPx - scroll;
          if (x >= left && x <= right) {
            line(x, midY - 6, x, midY + 6);
          }
        }
      }
    }
    // draw playhead
    stroke(0);
    const playX = Math.min(rawPlayX, centerX);
    line(playX, midY - 12, playX, midY + 12);
    // playhead marker
    noStroke();
    fill(0);
    triangle(playX - 4, midY - 14, playX + 4, midY - 14, playX, midY - 6);
    stroke(0);
  }
  pop();

  // Top row: 1 2 3 4 (shifted down)
  drawButton(keysPressed.includes("1"), 30, 80, 55, 55, "record");
  drawButton(keysPressed.includes("2"), 90, 80, 55, 55, "play");
  drawButton(keysPressed.includes("3"), 150, 80, 55, 55, "instrument");
  drawButton(keysPressed.includes("4"), 210, 80, 55, 55, "selectTrack");

  // Second row: q w e r
  drawButton(keysPressed.includes("q"), 30, 140, 55, 55);
  drawButton(keysPressed.includes("w"), 90, 140, 55, 55);
  drawButton(keysPressed.includes("e"), 150, 140, 55, 55);
  drawButton(keysPressed.includes("r"), 210, 140, 55, 55, "metronome");

  // Third row: s d f (s wide, f wide)
  drawButton(keysPressed.includes("s"), 30, 200, 85, 55);
  fill(0);
  circle(90, 227, 35);
  noFill();
  drawButton(keysPressed.includes("d"), 120, 200, 55, 55);
  fill(0)
  circle(148, 227, 35);
  noFill();
  drawButton(keysPressed.includes("f"), 180, 200, 85, 55);
  fill(0);
  circle(205, 227, 35);
  noFill();

  // Bottom row: z x c v (tall keys)
  drawButton(keysPressed.includes("z"), 30, 260, 55, 100);
  drawButton(keysPressed.includes("x"), 90, 260, 55, 100);
  drawButton(keysPressed.includes("c"), 150, 260, 55, 100);
  drawButton(keysPressed.includes("v"), 210, 260, 55, 100);

  // Transpose dial to the right of the display (controlled by 5/6)
  const dialCX = displayX + displayW + 35; // visually to the right of display
  const dialCY = displayY + displayH / 2;
  const dialR = 25;
  push();
  noFill();
  stroke(0);
  circle(dialCX, dialCY, dialR * 2);
  // Marker reacts if 5 or 6 pressed
  const inc = keysPressed.includes('6');
  const dec = keysPressed.includes('5');
  if (inc || dec) {
    fill(0);
  } else {
    noFill();
  }
  // Pointer angle: menu mode uses index/length; bpm uses bpm; transport uses speed; otherwise transpose
  let angle = -HALF_PI;
  const disp = (window.Controller && Controller.getDisplay) ? Controller.getDisplay() : null;
  if (disp && disp.type === 'menu') {
    angle = -HALF_PI + TWO_PI * (disp.index / Math.max(1, disp.length));
  } else if (disp && disp.type === 'bpm') {
    const bpm = disp.bpm;
    // Map 40..240 BPM to 0..1 turn
    const t = (Math.min(240, Math.max(40, bpm)) - 40) / 200;
    angle = -HALF_PI + TWO_PI * t;
  } else if (window.Controller && Controller.state && (Controller.state.transportPlaying || Controller.state.seekHoldActive)) {
    // Center 0.0 (normal speed) at TOP; right is faster, left is slower/negative
    const s = Math.max(-3, Math.min(3, window.Controller.state.transportSpeed || 0));
    angle = -HALF_PI + s * (Math.PI / 6);
  } else {
    let semis = 0;
    if (typeof transposeSemitones === 'number') {
      semis = ((transposeSemitones % 12) + 12) % 12; // 0..11
    }
    angle = -HALF_PI + (TWO_PI / 12) * semis; // base at top
  }
  const px = dialCX + Math.cos(angle) * (dialR - 4);
  const py = dialCY + Math.sin(angle) * (dialR - 4);
  // draw pointer
  line(dialCX, dialCY, px, py);
  pop();

  // Dial center label: show speed when transport playing, else transpose
  fill(0);
  textAlign(CENTER, CENTER);
  if (window.Controller && Controller.state && (Controller.state.transportPlaying || Controller.state.seekHoldActive)) {
    const delta = window.Controller.state.transportSpeed || 0;
    const factor = 1.0 + delta;
    if (window.Controller.state.seekHoldActive) {
      text('SEEK', dialCX, dialCY);
    } else {
      text(`x${factor.toFixed(2)}`, dialCX, dialCY);
    }
  } else if (typeof transposeSemitones === 'number') {
    text(`T:${transposeSemitones}`, dialCX, dialCY);
  }
}