(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  class BatterySystem {
    constructor() {
      this.strobeCharge = 100; // 0 - 100 (powers stroboscope & gear freeze)
      this.dashCharge = 100;   // 0 - 100 (powers high-speed dashes)
      this.strobeLocked = false;
    }

    reset() {
      this.strobeCharge = 100;
      this.dashCharge = 100;
      this.strobeLocked = false;
    }

    canUseStrobe() {
      return !this.strobeLocked && this.strobeCharge > 0;
    }

    canDash(cost = 35) {
      return this.dashCharge >= cost;
    }

    consumeDash(cost = 35) {
      if (!this.canDash(cost)) return false;
      this.dashCharge = Math.max(0, this.dashCharge - cost);
      return true;
    }

    consumeFreeze(cost = 18) {
      this.strobeCharge = Math.max(0, this.strobeCharge - cost);
      if (this.strobeCharge <= 0) {
        this.strobeLocked = true;
