(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  class Pendulum {
    constructor() {
      this.phase = 0;
      this.angle = 0;
      this.maxAngle = 0.56; // ~32 degrees each side
      this.baseFrequency = 2.35; // rad/s
      this.frequency = this.baseFrequency;

      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.cooldown = 0;

      this.pulseAlpha = 0;
      this.pulseColor = "#f5c451";
      this.feedback = null; // { text, color, timer, duration }
    }

    reset() {
      this.phase = 0;
      this.angle = 0;
      this.frequency = this.baseFrequency;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.cooldown = 0;
      this.pulseAlpha = 0;
      this.feedback = null;
    }

    getAnchor(width, height) {
      const roofPeakY = height * 0.06;
      const eavesY = height * 0.34;
      const beamY = roofPeakY + (eavesY - roofPeakY) * 0.55;
      const floorY = height * 0.76;

      return {
        x: width * 0.69,
        y: beamY,
        length: Math.max(110, (floorY - beamY) * 0.76),
        bobRadius: Math.max(14, Math.min(width, height) * 0.032),
      };
    }

    isPlayerInRange(player, width, height) {
      if (!player || !player.initialized) return false;
      const anchor = this.getAnchor(width, height);
      const maxDist = Math.max(95, width * 0.16);
      return Math.abs(player.x - anchor.x) <= maxDist;
    }

    attemptStrike(player, width, height) {
      if (this.cooldown > 0) return null;
      if (!this.isPlayerInRange(player, width, height)) {
        this.feedback = {
          text: "MOVE CLOSER",
          color: "#b89867",
          timer: 0,
          duration: 0.7,
        };
        this.cooldown = 0.2;
        return { result: "out_of_range" };
      }

      const absAngle = Math.abs(this.angle);
      const perfectThreshold = 0.085;
      const goodThreshold = 0.21;

      this.cooldown = 0.28;

      if (absAngle <= perfectThreshold) {
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const multiplier = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
        const points = 100 * multiplier;
        this.score += points;
        this.pulseAlpha = 1;
        this.pulseColor = "#ffe27a";
        this.feedback = {
          text: `PERFECT! +${points}`,
          color: "#ffe27a",
          timer: 0,
          duration: 0.95,
        };
        this.frequency = Math.min(3.4, this.baseFrequency + this.streak * 0.04);
        return { result: "perfect", points };
      }

      if (absAngle <= goodThreshold) {
