(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  const GEAR_PALETTES = [
    { fill: "#b88a44", stroke: "#4a3012", notch: "#fff0b3" },
    { fill: "#8f6d4c", stroke: "#362516", notch: "#ffd980" },
    { fill: "#c27d48", stroke: "#4d2b12", notch: "#ffe7a3" },
  ];

  function drawStrobeGear(ctx, x, y, radius, teeth, angle, palette, frozen, aligned) {
    const outerR = radius;
    const rootR = radius * 0.82;
    const innerRimR = radius * 0.62;
    const hubR = radius * 0.24;
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.18;
      const a2 = a0 + step * 0.34;
      const a3 = a0 + step * 0.66;
      const a4 = a0 + step * 0.82;

      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      } else {
        ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      }
      ctx.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      ctx.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    ctx.closePath();

    // 4 spokes cutout
    const spokeStep = (Math.PI * 2) / 4;
    const pad = 0.2;
    for (let s = 0; s < 4; s += 1) {
      const startA = s * spokeStep + pad;
      const endA = (s + 1) * spokeStep - pad;
      ctx.moveTo(Math.cos(startA) * innerRimR, Math.sin(startA) * innerRimR);
      ctx.arc(0, 0, innerRimR, startA, endA, false);
      ctx.lineTo(Math.cos(endA) * hubR * 1.25, Math.sin(endA) * hubR * 1.25);
      ctx.arc(0, 0, hubR * 1.25, endA, startA, true);
      ctx.closePath();
    }

    ctx.fillStyle = frozen ? "#6f8f9c" : palette.fill;
    ctx.fill("evenodd");
    ctx.lineWidth = Math.max(1.2, radius * 0.04);
    ctx.strokeStyle = frozen ? "#233942" : aligned ? "#ffe27a" : palette.stroke;
    ctx.stroke();

    // Alignment index notch at local angle -PI/2 (top when angle == 0)
    ctx.fillStyle = frozen ? "#b8f2ff" : palette.notch;
    ctx.beginPath();
    ctx.arc(0, -rootR * 0.85, Math.max(3, radius * 0.14), 0, Math.PI * 2);
    ctx.fill();

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = frozen ? "#27414d" : "#2e1e0f";
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  class StroboscopeSystem {
    constructor() {
      this.strobeHz = 1.2;
      this.minHz = 0.5;
      this.maxHz = 3.8;
      this.flashTimer = 0;
      this.flashIntensity = 0;
      this.level = 1;
      this.round = 1;
      this.roundClearTimer = 0;
      this.feedback = null;

      this.gears = [];
      this.initRound(1, 1);
    }

    initRound(roundNum, levelNum = this.level) {
      this.level = levelNum;
      this.round = roundNum;
      this.roundClearTimer = 0;

      const baseOffsets =
        levelNum >= 2 ? [1.3, 2.0, 2.7, 3.3] : [0.8, 1.5, 2.2];
      const bump = Math.min(0.4, (roundNum - 1) * 0.15);

      this.gears = baseOffsets.map((hz, i) => ({
        id: i,
        nodeIndex: levelNum >= 2 ? (i < 2 ? 0 : 1) : 0,
        hz: Number((hz + bump + (i === 1 && roundNum % 2 === 0 ? 0.2 : 0)).toFixed(1)),
        teeth: 12 + (i % 3) * 2,
        angle: (i * Math.PI) / 3,
        lastFlashAngle: (i * Math.PI) / 3,
        frozen: false,
        aligned: false,
        palette: GEAR_PALETTES[i % GEAR_PALETTES.length],
      }));
    }

    reset(levelNum = 1) {
      this.strobeHz = levelNum >= 2 ? 1.3 : 1.2;
      this.flashTimer = 0;
      this.flashIntensity = 0;
      this.feedback = null;
      this.initRound(1, levelNum);
    }

    adjustFrequency(deltaHz) {
      const next = Math.round((this.strobeHz + deltaHz) * 10) / 10;
      this.strobeHz = Math.max(this.minHz, Math.min(this.maxHz, next));
    }

    isGearAligned(gear) {
      if (gear.frozen) return false;
      return Math.abs(this.strobeHz - gear.hz) <= 0.21;
    }

    hasAnyAligned() {
      return this.gears.some((g) => g.aligned && !g.frozen);
    }

    tryFreezeAligned() {
      if (this.roundClearTimer > 0) return { result: "waiting", points: 0 };

      const targets = this.gears.filter((g) => g.aligned && !g.frozen);
      if (targets.length === 0) {
        this.feedback = {
          text: "ALIGN SHUTTER FIRST",
          color: "#e06c60",
          timer: 0,
          duration: 0.9,
        };
        return { result: "not_aligned", points: 0 };
      }

      let points = 0;
      for (const gear of targets) {
        gear.frozen = true;
        gear.aligned = false;
        // Snap frozen notch cleanly under shutter gate
        gear.angle = 0;
        gear.lastFlashAngle = 0;
        points += 200;
      }

      const allFrozen = this.gears.every((g) => g.frozen);
      if (allFrozen) {
        points += 500;
        this.roundClearTimer = 1.6;
        this.feedback = {
          text: `ALL GEARS FROZEN! +${points}`,
          color: "#9ef0ff",
          timer: 0,
          duration: 1.5,
        };
      } else {
        this.feedback = {
          text: `GEAR FROZEN! +${points}`,
          color: "#ffe27a",
          timer: 0,
          duration: 1.0,
        };
      }

      return { result: "frozen", points, allFrozen };
    }

    update(dt, strobePowered = true) {
      // Advance stroboscope flash clock
      const flashInterval = 1 / this.strobeHz;
      this.flashTimer += dt;
      let didFlash = false;

      if (strobePowered && this.flashTimer >= flashInterval) {
        this.flashTimer %= flashInterval;
        this.flashIntensity = 1;
        didFlash = true;
      } else {
        this.flashIntensity = Math.max(0, this.flashIntensity - dt * 6.5);
      }

      // Rotate unfrozen gears & check shutter alignment
      for (const gear of this.gears) {
        if (!gear.frozen) {
          gear.angle = (gear.angle + dt * gear.hz * Math.PI * 2) % (Math.PI * 2);
          gear.aligned = strobePowered && this.isGearAligned(gear);
          if (didFlash) {
            gear.lastFlashAngle = gear.aligned ? 0 : gear.angle;
          }
        }
      }

      if (this.feedback) {
        this.feedback.timer += dt;
        if (this.feedback.timer >= this.feedback.duration) {
          this.feedback = null;
        }
      }

      if (this.roundClearTimer > 0) {
        this.roundClearTimer -= dt;
        if (this.roundClearTimer <= 0) {
          this.initRound(this.round + 1, this.level);
        }
      }

      return didFlash;
    }

    render(ctx, width, height, isPlaying) {
      const unit = Math.min(width, height);
      const rackY = height * 0.52;
      const radius = Math.max(20, Math.min(34, unit * 0.048));

      // Stroboscope flash wash across the attic
      if (this.flashIntensity > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 244, 210, ${(this.flashIntensity * 0.14).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      ctx.save();

      const nodeConfigs =
        this.level >= 2
          ? [
              { nodeIndex: 0, centerX: width * 0.3, lampX: width * 0.26, spacing: width * 0.1 },
              { nodeIndex: 1, centerX: width * 0.62, lampX: width * 0.58, spacing: width * 0.1 },
            ]
          : [
              { nodeIndex: 0, centerX: width * 0.5, lampX: width * 0.42, spacing: width * 0.11 },
            ];

      for (const node of nodeConfigs) {
        const nodeGears = this.gears.filter((g) => g.nodeIndex === node.nodeIndex);
        if (nodeGears.length === 0) continue;

        const totalSpan = (nodeGears.length - 1) * node.spacing;
        const startX = node.centerX - totalSpan * 0.5;

        // Mounting bar for this stroboscope node
        ctx.fillStyle = "#2b1d12";
        ctx.strokeStyle = "#6e4e26";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(
          startX - radius * 1.35,
          rackY - 8,
          totalSpan + radius * 2.7,
          16,
          6
        );
        ctx.fill();
        ctx.stroke();

        // Stroboscope beam cone for this node
        const beamAlpha = 0.04 + this.flashIntensity * 0.16;
        const beamGrad = ctx.createLinearGradient(
          node.lampX,
          height * 0.64,
          node.centerX,
          rackY - radius
        );
        beamGrad.addColorStop(0, `rgba(255, 236, 175, ${beamAlpha * 1.4})`);
        beamGrad.addColorStop(1, "rgba(255, 236, 175, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(node.lampX - 10, height * 0.64);
        ctx.lineTo(startX - radius * 1.1, rackY - radius);
        ctx.lineTo(startX + totalSpan + radius * 1.1, rackY - radius);
        ctx.lineTo(node.lampX + 10, height * 0.64);
        ctx.closePath();
        ctx.fill();

        // Draw gears in this node
        nodeGears.forEach((gear, localIdx) => {
          const gx = startX + localIdx * node.spacing;
          const gy = rackY;

          // Clear golden halo when gear is aligned and ready to freeze
          if (isPlaying && gear.aligned && !gear.frozen) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(gx, gy, radius + 7, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 226, 122, 0.92)";
            ctx.lineWidth = 3;
            ctx.shadowColor = "rgba(255, 226, 122, 0.75)";
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.restore();
          }

          drawStrobeGear(
            ctx,
            gx,
            gy,
            radius,
            gear.teeth,
            gear.angle,
            gear.palette,
            gear.frozen,
            gear.aligned
          );

          if (!gear.frozen && this.flashIntensity > 0.05) {
            const ghostAngle = gear.lastFlashAngle - Math.PI * 0.5;
            const ghostR = radius * 0.7;
            ctx.save();
            ctx.globalAlpha = this.flashIntensity * 0.85;
            ctx.fillStyle = gear.aligned ? "#9ef0ff" : "#ffffff";
            ctx.beginPath();
            ctx.arc(
              gx + Math.cos(ghostAngle) * ghostR,
              gy + Math.sin(ghostAngle) * ghostR,
              Math.max(3, radius * 0.14),
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.restore();
          }

          const gateY = gy - radius - 7;
          ctx.fillStyle = gear.frozen
            ? "#7ee8ff"
            : gear.aligned
              ? "#ffe27a"
              : "rgba(184, 138, 68, 0.55)";
          ctx.beginPath();
          ctx.moveTo(gx - 5, gateY - 5);
          ctx.lineTo(gx + 5, gateY - 5);
          ctx.lineTo(gx, gateY + 3);
          ctx.closePath();
          ctx.fill();

          if (isPlaying) {
            if (gear.aligned && !gear.frozen) {
              ctx.fillStyle = "#ffe27a";
              ctx.font = "700 11px system-ui, sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "bottom";
              ctx.fillText("READY! [F]", gx, gateY - 8);
            }

            ctx.fillStyle = gear.frozen
              ? "#9ef0ff"
              : gear.aligned
                ? "#ffe27a"
                : "rgba(220, 208, 184, 0.78)";
            ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            ctx.fillText(
              gear.frozen ? "FROZEN ✓" : `${gear.hz.toFixed(1)}Hz`,
              gx,
              gy + radius + 6
            );
          }
        });
      }

      // Helpful on-screen prompt when gears remain and none are aligned yet
      if (
        isPlaying &&
        !this.feedback &&
        !this.hasAnyAligned() &&
        this.gears.some((g) => !g.frozen)
      ) {
        ctx.save();
        ctx.fillStyle = "rgba(245, 222, 179, 0.85)";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(
          "Tune Strobe [Q]/[E] to match a gear's Hz, then press [F] to freeze",
          width * 0.5,
          rackY - radius - 22
        );
        ctx.restore();
      }

      // Floating stroboscope feedback
      if (isPlaying && this.feedback) {
        const progress = this.feedback.timer / this.feedback.duration;
        const alpha = 1 - Math.pow(progress, 1.8);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = this.feedback.color;
        ctx.font = "700 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = 6;
        ctx.fillText(
          this.feedback.text,
          width * 0.5,
          rackY - radius - 18 - progress * 20
        );
        ctx.restore();
      }

      ctx.restore();
    }
  }

  CuckooGame.StroboscopeSystem = StroboscopeSystem;
})();
