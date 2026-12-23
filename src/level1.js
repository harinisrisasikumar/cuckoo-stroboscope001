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

      if (this.feedback) {
        this.feedback.timer += dt;
        if (this.feedback.timer >= this.feedback.duration) {
          this.feedback = null;
        }
      }

      if (!player || !player.initialized || this.completed || this.failed) return null;

      let tookHit = false;

      // Check safe crossing gaps vs hazard channels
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
          // Push player safely back to the left edge of the channel
          player.x = ch.x - footHalfW - 8;
          player.vx = -120;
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

      // Check moving cuckoo-weight obstacles (dash grants safe pass-through)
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
            player.x += pushDir * 28;
            player.vx = pushDir * 160;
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

      // Check goal pedestal reach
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
            text: "COMPLETE OBJECTIVES FIRST!",
            color: "#f5c451",
            x: goal.x - 40,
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

      // Draw clockwork floor channels & moving safe crossing gaps
      for (const ch of channels) {
        // Dark recessed trench
        ctx.fillStyle = "#120b07";
        ctx.fillRect(ch.x, ch.topY, ch.width, ch.bottomY - ch.topY);
        ctx.strokeStyle = "#4d331d";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ch.x, ch.topY, ch.width, ch.bottomY - ch.topY);

        // Animated hazard chevrons above and below the safe gap
        ctx.fillStyle = "#a84232";
        const stripeStep = 10;
        for (let y = ch.topY + 4; y < ch.bottomY - 6; y += stripeStep) {
          if (y + 5 > ch.gapY && y < ch.gapY + ch.gapH) continue;
          ctx.fillRect(ch.x + 4, y, ch.width - 8, 4);
        }

        // Safe crossing bridge inside the gap
        ctx.fillStyle = "#8a5a2b";
