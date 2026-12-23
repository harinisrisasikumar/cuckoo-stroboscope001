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
