(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  class Level1 {
    constructor() {
      this.time = 0;
      this.elapsedPlayTime = 0;
      this.pendulumHits = 0;
      this.requiredPendulumHits = 2;
      this.requiredFrozenGears = 3;
      this.maxLives = 3;
      this.lives = this.maxLives;
      this.completed = false;
      this.failed = false;
      this.hazardCooldown = 0;
      this.feedback = null;

      this.channels = [
        { xRatio: 0.28, speed: 1.45, phase: 0.2 },
        { xRatio: 0.54, speed: 1.85, phase: 2.1 },
      ];

      this.weights = [
        { xRatio: 0.41, swayAmp: 0.025, speedY: 2.1, speedX: 1.1, phase: 0.4 },
        { xRatio: 0.79, swayAmp: 0.028, speedY: 2.5, speedX: 1.3, phase: 2.2 },
      ];
    }

    reset() {
      this.time = 0;
      this.elapsedPlayTime = 0;
      this.pendulumHits = 0;
      this.lives = this.maxLives;
      this.completed = false;
      this.failed = false;
      this.hazardCooldown = 0;
      this.feedback = null;
    }

    recordPendulumHit() {
      if (this.completed) return;
      this.pendulumHits = Math.min(this.requiredPendulumHits, this.pendulumHits + 1);
    }

    getFrozenCount(stroboscope) {
      if (!stroboscope) return 0;
      return stroboscope.gears.filter((g) => g.frozen).length;
    }

    areSubObjectivesDone(stroboscope) {
      return (
        this.getFrozenCount(stroboscope) >= this.requiredFrozenGears &&
        this.pendulumHits >= this.requiredPendulumHits
      );
    }

    getChannelRects(width, height) {
      const floorY = height * 0.76;
      const topY = floorY + 6;
      const bottomY = Math.max(topY + 60, height - 10);
      const totalH = bottomY - topY;
      const gapH = Math.max(46, Math.min(68, totalH * 0.36));
      const channelW = Math.max(22, Math.min(30, width * 0.028));
      const travel = Math.max(10, totalH - gapH);

      return this.channels.map((ch) => {
        const cx = width * ch.xRatio;
        const norm = (Math.sin(this.time * ch.speed + ch.phase) + 1) * 0.5;
        const gapY = topY + norm * travel;

        return {
          x: cx - channelW * 0.5,
          width: channelW,
          topY,
          bottomY,
          gapY,
          gapH,
        };
      });
    }

    getGoalPosition(width, height) {
      return {
        x: width * 0.9,
        y: height * 0.88,
        radius: Math.max(22, Math.min(32, Math.min(width, height) * 0.042)),
      };
    }

    getWeightPositions(width, height) {
      const floorY = height * 0.76;
      const minY = floorY + 14;
      const maxY = Math.max(minY + 30, height - 18);
      const midY = (minY + maxY) * 0.5;
      const ampY = (maxY - minY) * 0.46;
      const radius = Math.max(12, Math.min(18, Math.min(width, height) * 0.024));

      return this.weights.map((w) => {
        const x =
          width * w.xRatio +
          Math.sin(this.time * w.speedX + w.phase) * (width * w.swayAmp);
        const y = midY + Math.sin(this.time * w.speedY + w.phase) * ampY;
        return {
          anchorX: width * w.xRatio,
          x,
          y,
          radius,
        };
      });
    }

    update(dt, width, height, player, stroboscope) {
      this.time += dt;
      if (!this.completed) {
        this.elapsedPlayTime += dt;
      }

      if (this.hazardCooldown > 0) {
        this.hazardCooldown = Math.max(0, this.hazardCooldown - dt);
      }
