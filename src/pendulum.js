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
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const points = 50;
        this.score += points;
        this.pulseAlpha = 0.75;
        this.pulseColor = "#e09f45";
        this.feedback = {
          text: `GOOD +${points}`,
          color: "#f0b965",
          timer: 0,
          duration: 0.85,
        };
        return { result: "good", points };
      }

      this.streak = 0;
      this.frequency = this.baseFrequency;
      this.pulseAlpha = 0.6;
      this.pulseColor = "#c75146";
      this.feedback = {
        text: "MISS",
        color: "#e06c60",
        timer: 0,
        duration: 0.75,
      };
      return { result: "miss", points: 0 };
    }

    update(dt) {
      this.phase += dt * this.frequency;
      this.angle = Math.sin(this.phase) * this.maxAngle;

      if (this.cooldown > 0) {
        this.cooldown = Math.max(0, this.cooldown - dt);
      }

      if (this.pulseAlpha > 0) {
        this.pulseAlpha = Math.max(0, this.pulseAlpha - dt * 2.4);
      }

      if (this.feedback) {
        this.feedback.timer += dt;
        if (this.feedback.timer >= this.feedback.duration) {
          this.feedback = null;
        }
      }
    }

    render(ctx, width, height, player, isPlaying) {
      const anchor = this.getAnchor(width, height);
      const bobX = anchor.x + Math.sin(this.angle) * anchor.length;
      const bobY = anchor.y + Math.cos(this.angle) * anchor.length;
      const targetX = anchor.x;
      const targetY = anchor.y + anchor.length;

      const inRange = isPlaying && this.isPlayerInRange(player, width, height);
      const aligned = Math.abs(this.angle) <= 0.21;

      ctx.save();

      // Faint swing arc guide
      ctx.strokeStyle = "rgba(217, 173, 91, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(
        anchor.x,
        anchor.y,
        anchor.length,
        Math.PI * 0.5 - this.maxAngle,
        Math.PI * 0.5 + this.maxAngle
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Timing sweet-spot target ring at bottom-center of swing
      ctx.beginPath();
      ctx.arc(targetX, targetY, anchor.bobRadius * 1.35, 0, Math.PI * 2);
      ctx.strokeStyle = aligned && inRange
        ? "rgba(255, 226, 122, 0.95)"
        : inRange
          ? "rgba(217, 173, 91, 0.55)"
          : "rgba(217, 173, 91, 0.22)";
      ctx.lineWidth = aligned && inRange ? 3 : 2;
      ctx.stroke();

      // Inner target tick
      ctx.beginPath();
      ctx.arc(targetX, targetY, anchor.bobRadius * 0.55, 0, Math.PI * 2);
      ctx.strokeStyle = inRange
        ? "rgba(255, 226, 122, 0.45)"
        : "rgba(217, 173, 91, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Stroboscopic flash ring on strike
      if (this.pulseAlpha > 0) {
        const expand = (1 - this.pulseAlpha) * anchor.bobRadius * 2.4;
        ctx.save();
        ctx.globalAlpha = this.pulseAlpha;
        ctx.beginPath();
        ctx.arc(targetX, targetY, anchor.bobRadius + expand, 0, Math.PI * 2);
        ctx.strokeStyle = this.pulseColor;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Pivot bracket on collar beam
      ctx.fillStyle = "#5c3d1e";
      ctx.strokeStyle = "#26160c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pendulum rod
      ctx.strokeStyle = "#b88a44";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(bobX, bobY);
      ctx.stroke();

      // Brass pendulum bob with warm stroboscopic core
      const bobGrad = ctx.createRadialGradient(
        bobX - anchor.bobRadius * 0.25,
        bobY - anchor.bobRadius * 0.25,
        2,
        bobX,
        bobY,
        anchor.bobRadius
      );
      bobGrad.addColorStop(0, aligned && isPlaying ? "#fff1b8" : "#f0cb78");
      bobGrad.addColorStop(0.7, "#b98434");
      bobGrad.addColorStop(1, "#6b4719");

      ctx.beginPath();
      ctx.arc(bobX, bobY, anchor.bobRadius, 0, Math.PI * 2);
      ctx.fillStyle = bobGrad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#3a250d";
      ctx.stroke();

      // Subtle floor interaction zone marker & prompt when playing
      if (isPlaying) {
        const floorY = height * 0.76 + 18;
        ctx.fillStyle = inRange
          ? "rgba(245, 196, 81, 0.9)"
          : "rgba(215, 200, 175, 0.5)";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(
          inRange ? "[SPACE] Strike Beat" : "Walk under pendulum",
          anchor.x,
          Math.min(height - 24, floorY)
        );
      }

      // Floating timing feedback text
      if (this.feedback) {
        const progress = this.feedback.timer / this.feedback.duration;
        const alpha = 1 - Math.pow(progress, 1.8);
        const rise = progress * 28;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = this.feedback.color;
        ctx.font = "700 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 6;
        ctx.fillText(
          this.feedback.text,
          targetX,
          targetY - anchor.bobRadius - 14 - rise
        );
        ctx.restore();
      }

      ctx.restore();
    }
  }

  CuckooGame.Pendulum = Pendulum;
})();
