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
    let displayText = dispText;
    if (selectedTrackText) displayText += `   ${selectedTrackText}`;
    text(displayText, displayX + displayW - 8, displayY + 8);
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
  drawButton(keysPressed.includes("d"), 120, 200, 55, 55);
  drawButton(keysPressed.includes("f"), 180, 200, 85, 55);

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
  // Pointer angle: menu mode uses index/length; otherwise transpose semitones
  let angle = -HALF_PI;
  const disp = (window.Controller && Controller.getDisplay) ? Controller.getDisplay() : null;
  if (disp && disp.type === 'menu') {
    angle = -HALF_PI + TWO_PI * (disp.index / Math.max(1, disp.length));
  } else if (disp && disp.type === 'bpm') {
    const bpm = disp.bpm;
    // Map 40..240 BPM to 0..1 turn
    const t = (Math.min(240, Math.max(40, bpm)) - 40) / 200;
    angle = -HALF_PI + TWO_PI * t;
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

  // Display numeric transpose inside dial
  if (typeof transposeSemitones === 'number') {
    fill(0);
    textAlign(CENTER, CENTER);
    text(`T:${transposeSemitones}`, dialCX, dialCY);
  }
}