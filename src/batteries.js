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
      }
    }

    rechargeFromPendulum(amount = 24) {
      this.strobeCharge = Math.min(100, this.strobeCharge + amount);
      this.dashCharge = Math.min(100, this.dashCharge + amount * 0.6);
      if (this.strobeCharge >= 15) {
        this.strobeLocked = false;
      }
    }

    update(dt, isPlaying, strobeHz) {
      if (!isPlaying) return;

      // Dash battery recharges steadily
      this.dashCharge = Math.min(100, this.dashCharge + dt * 20);

      // Strobe battery drains gently proportional to flash rate when active,
      // or recharges when recovering from lockout
      if (this.strobeLocked) {
        this.strobeCharge = Math.min(100, this.strobeCharge + dt * 14);
        if (this.strobeCharge >= 20) {
          this.strobeLocked = false;
        }
      } else {
        const drain = (1.6 + strobeHz * 1.4) * dt;
        this.strobeCharge = Math.max(0, this.strobeCharge - drain);
        if (this.strobeCharge <= 0) {
          this.strobeLocked = true;
        }
      }
    }
  }

  CuckooGame.BatterySystem = BatterySystem;
})();
