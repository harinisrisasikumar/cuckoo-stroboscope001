(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  class Level2 {
    constructor() {
      this.levelNumber = 2;
      this.time = 0;
      this.elapsedPlayTime = 0;
      this.pendulumHits = 0;
      this.requiredPendulumHits = 3;
      this.requiredFrozenGears = 4;
      this.maxLives = 3;
      this.lives = this.maxLives;
      this.completed = false;
      this.failed = false;
      this.hazardCooldown = 0;
      this.feedback = null;

      this.channels = [
        { xRatio: 0.23, speed: 2.1, phase: 0.3 },
        { xRatio: 0.46, speed: 2.55, phase: 1.7 },
        { xRatio: 0.7, speed: 2.9, phase: 3.1 },
      ];

      this.weights = [
        { xRatio: 0.34, swayAmp: 0.032, speedY: 2.8, speedX: 1.6, phase: 0.2 },
        { xRatio: 0.58, swayAmp: 0.034, speedY: 3.2, speedX: 1.9, phase: 1.8 },
        { xRatio: 0.81, swayAmp: 0.03, speedY: 3.5, speedX: 2.1, phase: 3.4 },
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
      // Tighter safe crossing gap in Level 2
      const gapH = Math.max(38, Math.min(54, totalH * 0.28));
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
        x: width * 0.91,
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
      const radius = Math.max(13, Math.min(19, Math.min(width, height) * 0.025));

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

      if (this.feedback) {
        this.feedback.timer += dt;
        if (this.feedback.timer >= this.feedback.duration) {
          this.feedback = null;
        }
      }

      if (!player || !player.initialized || this.completed || this.failed) return null;

      let tookHit = false;

      // Safe crossing gaps vs hazard channels
      const channels = this.getChannelRects(width, height);
      const footHalfW = 10;

      for (const ch of channels) {
        const overlapsX =
          player.x + footHalfW > ch.x && player.x - footHalfW < ch.x + ch.width;
        if (!overlapsX) continue;

        const inSafeGap =
          player.y >= ch.gapY + 4 && player.y <= ch.gapY + ch.gapH - 4;

        if (!inSafeGap && this.hazardCooldown <= 0) {
          this.hazardCooldown = 0.7;
          this.lives = Math.max(0, this.lives - 1);
          tookHit = true;
          player.x = ch.x - footHalfW - 8;
          player.vx = -135;
          this.feedback = {
            text: "USE SAFE CROSSING GAP!",
            color: "#ff8c78",
            x: ch.x + ch.width * 0.5,
            y: player.y - 48,
            timer: 0,
            duration: 1.0,
          };
          break;
        }
      }

      // Moving cuckoo-weight obstacles (dash grants safe pass-through)
      const isDashing = typeof player.isDashing === "function" && player.isDashing();
      if (!tookHit && !isDashing && this.hazardCooldown <= 0) {
        const weights = this.getWeightPositions(width, height);
        for (const w of weights) {
          const dist = Math.hypot(player.x - w.x, player.y - w.y);
          if (dist < w.radius + 14) {
            this.hazardCooldown = 0.7;
            this.lives = Math.max(0, this.lives - 1);
            tookHit = true;
            const pushDir = player.x <= w.x ? -1 : 1;
            player.x += pushDir * 30;
            player.vx = pushDir * 175;
            this.feedback = {
              text: "CUCKOO WEIGHT! (SHIFT TO DASH)",
              color: "#ff9e7d",
              x: w.x,
              y: w.y - 46,
              timer: 0,
              duration: 1.05,
            };
            break;
          }
        }
      }

      if (this.lives <= 0) {
        this.failed = true;
        return { failed: true, hit: tookHit };
      }

      // Goal pedestal check
      const goal = this.getGoalPosition(width, height);
      const distToGoal = Math.hypot(player.x - goal.x, player.y - goal.y);
      if (distToGoal <= goal.radius + 14) {
        if (this.areSubObjectivesDone(stroboscope)) {
          this.completed = true;
          return { completed: true, hit: tookHit };
        }
        if (this.hazardCooldown <= 0) {
          this.hazardCooldown = 0.9;
          this.feedback = {
            text: "COMPLETE LEVEL 2 OBJECTIVES!",
            color: "#f5c451",
            x: goal.x - 45,
            y: goal.y - 54,
            timer: 0,
            duration: 1.1,
          };
        }
      }

      return tookHit ? { hit: true } : null;
    }

    render(ctx, width, height, stroboscope, isPlaying) {
      const channels = this.getChannelRects(width, height);

      ctx.save();

      for (const ch of channels) {
        ctx.fillStyle = "#120b07";
        ctx.fillRect(ch.x, ch.topY, ch.width, ch.bottomY - ch.topY);
        ctx.strokeStyle = "#4d331d";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ch.x, ch.topY, ch.width, ch.bottomY - ch.topY);

        ctx.fillStyle = "#b84432";
        const stripeStep = 10;
        for (let y = ch.topY + 4; y < ch.bottomY - 6; y += stripeStep) {
          if (y + 5 > ch.gapY && y < ch.gapY + ch.gapH) continue;
          ctx.fillRect(ch.x + 4, y, ch.width - 8, 4);
        }

        ctx.fillStyle = "#8a5a2b";
        ctx.fillRect(ch.x - 2, ch.gapY, ch.width + 4, ch.gapH);
        ctx.strokeStyle = "#9ef0ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(ch.x - 2, ch.gapY, ch.width + 4, ch.gapH);
      }

      const goal = this.getGoalPosition(width, height);
      const unlocked = this.areSubObjectivesDone(stroboscope);
      const pulse = (Math.sin(this.time * 4.5) + 1) * 0.5;

      if (unlocked) {
        const glow = ctx.createRadialGradient(
          goal.x,
          goal.y,
          4,
          goal.x,
          goal.y,
          goal.radius * 1.9
        );
        glow.addColorStop(0, `rgba(126, 232, 255, ${0.35 + pulse * 0.2})`);
        glow.addColorStop(1, "rgba(126, 232, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(goal.x, goal.y, goal.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.ellipse(goal.x, goal.y, goal.radius, goal.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? "#2f6b73" : "#3a281a";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = unlocked ? "#9ef0ff" : "#8a642e";
      ctx.stroke();

      if (isPlaying) {
        ctx.fillStyle = unlocked ? "#9ef0ff" : "rgba(235, 220, 190, 0.72)";
        ctx.font = "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(
          unlocked ? "GOAL UNLOCKED" : "CUCKOO GOAL",
          goal.x,
          goal.y - goal.radius * 0.55 - 4
        );
      }

      // Draw faster moving cuckoo-weight obstacles
      const weights = this.getWeightPositions(width, height);
      for (const w of weights) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
        ctx.beginPath();
        ctx.ellipse(w.x, w.y + 4, w.radius * 0.9, w.radius * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(138, 118, 86, 0.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(w.anchorX, height * 0.16);
        ctx.lineTo(w.x, w.y - w.radius * 1.4);
        ctx.stroke();
        ctx.setLineDash([]);

        const wGrad = ctx.createLinearGradient(w.x - w.radius, w.y - w.radius, w.x + w.radius, w.y);
        wGrad.addColorStop(0, "#e5b85c");
        wGrad.addColorStop(0.5, "#8f4e24");
        wGrad.addColorStop(1, "#3d1e0d");
        ctx.fillStyle = wGrad;
        ctx.strokeStyle = "#241409";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(w.x, w.y - w.radius * 0.65, w.radius * 0.62, w.radius * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(w.x, w.y - w.radius * 1.65, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffe27a";
        ctx.fill();
      }

      if (isPlaying && this.feedback) {
        const progress = this.feedback.timer / this.feedback.duration;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(progress, 1.8));
        ctx.fillStyle = this.feedback.color;
        ctx.font = "700 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 5;
        ctx.fillText(
          this.feedback.text,
          this.feedback.x,
          this.feedback.y - progress * 22
        );
        ctx.restore();
      }

      ctx.restore();
    }
  }

  CuckooGame.Level2 = Level2;
})();
