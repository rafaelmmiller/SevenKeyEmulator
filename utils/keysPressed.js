function getKeysPressed() {
  let keysPressed = [];
  // 5 / 6 for transpose
  if (keyIsDown(53)) {
    keysPressed.push("5");
  }
  if (keyIsDown(54)) {
    keysPressed.push("6");
  }
  // 1-4 function keys (e.g., record/play/stop/selectTrack)
  if (keyIsDown(49)) keysPressed.push("1");
  if (keyIsDown(50)) keysPressed.push("2");
  if (keyIsDown(51)) keysPressed.push("3");
  if (keyIsDown(52)) keysPressed.push("4");

  // 1 / 2 / 3 / 4 for record / play / stop / select track
  if (keyIsDown(49)) {
    keysPressed.push("1");
  }
  if (keyIsDown(50)) {
    keysPressed.push("2");
  }
  if (keyIsDown(51)) {
    keysPressed.push("3");
  }
  if (keyIsDown(52)) {
    keysPressed.push("4");
  }
  if (keyIsDown(81)) {
    keysPressed.push("q");
  }
  if (keyIsDown(87)) {
    keysPressed.push("w");
  }
  if (keyIsDown(69)) {
    keysPressed.push("e");
  }
  if (keyIsDown(82)) {
    keysPressed.push("r");
  }


  // Chord trigger keys: S D F Z X C V
  if (keyIsDown(83)) {
    keysPressed.push("s");
  }
  if (keyIsDown(68)) {
    keysPressed.push("d");
  }
  if (keyIsDown(70)) {
    keysPressed.push("f");
  }
  if (keyIsDown(90)) {
    keysPressed.push("z");
  }
  if (keyIsDown(88)) {
    keysPressed.push("x");
  }
  if (keyIsDown(67)) {
    keysPressed.push("c");
  }
  if (keyIsDown(86)) {
    keysPressed.push("v");
  }
  return keysPressed;
}