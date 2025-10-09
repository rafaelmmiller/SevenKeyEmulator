(function () {
  class Button {
    constructor({ holdThresholdMs = 200 } = {}) {
      this.isDown = false;
      this.holdThresholdMs = holdThresholdMs;
      this.downAtMs = 0;
      this.lastHoldMs = 0;
      this.onPress = () => {};
      this.onHold = (_dt, _held) => {};
      this.onRelease = (_held) => {};
    }
    update(isDown, nowMs) {
      if (isDown && !this.isDown) {
        this.isDown = true;
        this.downAtMs = nowMs;
        this.lastHoldMs = nowMs;
        this.onPress();
        return;
      }
      if (!isDown && this.isDown) {
        this.isDown = false;
        const held = nowMs - this.downAtMs;
        this.onRelease(held);
        return;
      }
      if (isDown && this.isDown) {
        const held = nowMs - this.downAtMs;
        const dt = nowMs - this.lastHoldMs;
        this.lastHoldMs = nowMs;
        if (held >= this.holdThresholdMs) this.onHold(dt, held);
      }
    }
  }

  window.InputButtons = { Button };
})();


