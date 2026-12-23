(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  /**
   * Draws a mechanical gear with trapezoidal teeth, spokes, and center hub.
   */
  function drawGear(ctx, opts) {
    const {
      x,
      y,
      radius,
      teeth = 12,
      angle = 0,
      spokes = 4,
      fill = "#b88a44",
      stroke = "#5c3d16",
      hubColor = "#3a2710",
    } = opts;

    const outerR = radius;
    const rootR = radius * 0.82;
    const innerRimR = radius * 0.64;
    const hubR = radius * 0.24;
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Outer toothed silhouette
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

    // Cut out spokes using evenodd fill rule
    if (spokes > 0 && innerRimR > hubR * 1.35) {
      const spokeStep = (Math.PI * 2) / spokes;
      const pad = 0.16;
      for (let s = 0; s < spokes; s += 1) {
        const startA = s * spokeStep + pad;
        const endA = (s + 1) * spokeStep - pad;
        ctx.moveTo(Math.cos(startA) * innerRimR, Math.sin(startA) * innerRimR);
        ctx.arc(0, 0, innerRimR, startA, endA, false);
        ctx.lineTo(Math.cos(endA) * hubR * 1.25, Math.sin(endA) * hubR * 1.25);
        ctx.arc(0, 0, hubR * 1.25, endA, startA, true);
        ctx.closePath();
      }
    }

    ctx.fillStyle = fill;
    ctx.fill("evenodd");
    ctx.lineWidth = Math.max(1, radius * 0.03);
    ctx.strokeStyle = stroke;
    ctx.stroke();

    // Center axle pin
    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = hubColor;
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draws an analog clock dial with tick marks and animated hands.
   */
  function drawClockFace(ctx, x, y, radius, timeSeconds, opts = {}) {
    const {
      faceColor = "#efe3c8",
      rimColor = "#9e7535",
      handColor = "#1f1812",
      secondHandColor = "#8c2f23",
    } = opts;

    ctx.save();
    ctx.translate(x, y);

    // Brass bezel
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = faceColor;
    ctx.fill();
    ctx.lineWidth = Math.max(2, radius * 0.12);
    ctx.strokeStyle = rimColor;
    ctx.stroke();

    // Hour tick marks
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const r1 = radius * (i % 3 === 0 ? 0.72 : 0.78);
      const r2 = radius * 0.88;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.lineWidth = Math.max(1, radius * (i % 3 === 0 ? 0.07 : 0.04));
      ctx.strokeStyle = handColor;
      ctx.stroke();
    }

    // Hour hand
    const hourAngle = ((timeSeconds / 3600) % 12) * (Math.PI * 2 / 12) - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(hourAngle) * radius * 0.5, Math.sin(hourAngle) * radius * 0.5);
    ctx.lineWidth = Math.max(1.5, radius * 0.08);
    ctx.lineCap = "round";
    ctx.strokeStyle = handColor;
    ctx.stroke();

    // Minute hand
    const minAngle = ((timeSeconds / 60) % 60) * (Math.PI * 2 / 60) - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(minAngle) * radius * 0.72, Math.sin(minAngle) * radius * 0.72);
    ctx.lineWidth = Math.max(1.2, radius * 0.055);
    ctx.strokeStyle = handColor;
    ctx.stroke();

    // Second hand
    const secAngle = (timeSeconds % 60) * (Math.PI * 2 / 60) - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(secAngle) * radius * 0.8, Math.sin(secAngle) * radius * 0.8);
    ctx.lineWidth = Math.max(1, radius * 0.03);
    ctx.strokeStyle = secondHandColor;
    ctx.stroke();

    // Center cap
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, radius * 0.07), 0, Math.PI * 2);
    ctx.fillStyle = rimColor;
    ctx.fill();

    ctx.restore();
  }

  class AtticEnvironment {
    constructor() {
      this.time = 0;
      this.dustMotes = Array.from({ length: 36 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 85) / 100,
        r: 0.8 + (i % 4) * 0.45,
        speedY: 0.008 + (i % 5) * 0.003,
        driftPhase: i * 0.7,
        alpha: 0.15 + (i % 4) * 0.08,
      }));
    }

    update(dt) {
      this.time += dt;
      for (const mote of this.dustMotes) {
        mote.y -= mote.speedY * dt;
        if (mote.y < 0.05) {
          mote.y = 0.82;
        }
      }
    }

    getLayout(width, height) {
      const floorY = height * 0.76;
      const clockW = Math.min(width * 0.11, 92);
      const clockH = Math.min(height * 0.48, 340);
      const clockX = width * 0.14;

      const benchW = Math.min(width * 0.34, 340);
      const benchH = Math.min(height * 0.14, 110);
      const benchX = width * 0.5 - benchW * 0.5;

      return {
        floorY,
        clockW,
        clockH,
        clockX,
        benchW,
        benchH,
        benchX,
      };
    }

    getFloorBounds(width, height) {
      const { floorY } = this.getLayout(width, height);
      return {
        minX: 16,
        maxX: Math.max(16, width - 16),
        minY: floorY,
        maxY: Math.max(floorY, height - 10),
      };
    }

    getColliders(width, height) {
      const { floorY, clockW, clockX, benchW, benchX } = this.getLayout(width, height);
      const plinthW = clockW * 1.16;

      return [
        // Grandfather clock base footprint
        {
          id: "grandfather-clock",
          x: clockX - plinthW * 0.5,
          y: floorY - 6,
          width: plinthW,
          height: 24,
        },
        // Workbench footprint
        {
          id: "workbench",
          x: benchX,
          y: floorY - 6,
          width: benchW,
          height: 20,
        },
      ];
    }

    render(ctx, width, height, drawEntities) {
      const { floorY } = this.getLayout(width, height);
      const roofPeakY = height * 0.06;
      const eavesY = height * 0.34;
      const wallInset = width * 0.14;

      this.drawWallsAndRoof(ctx, width, height, floorY, roofPeakY, eavesY, wallInset);
      this.drawAtticWindow(ctx, width, height, floorY);
      this.drawWallGears(ctx, width, height, floorY);
      this.drawWoodenFloor(ctx, width, height, floorY);
      this.drawWorkbench(ctx, width, height, floorY);
      this.drawGrandfatherClock(ctx, width, height, floorY);
      this.drawCuckooClock(ctx, width, height, floorY);
      this.drawRegulatorClock(ctx, width, height);

      if (typeof drawEntities === "function") {
        drawEntities(ctx, width, height);
      }

      this.drawAtmosphere(ctx, width, height, floorY);
    }

    drawWallsAndRoof(ctx, width, height, floorY, roofPeakY, eavesY, wallInset) {
      // Back attic wall
      const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
      wallGrad.addColorStop(0, "#171210");
      wallGrad.addColorStop(0.55, "#261d17");
      wallGrad.addColorStop(1, "#1e1611");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width, floorY);

      // Subtle vertical wallpaper / timber paneling lines
      ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
      ctx.lineWidth = 1;
      const panelW = Math.max(44, width / 18);
      ctx.beginPath();
      for (let x = 0; x < width; x += panelW) {
        ctx.moveTo(x, eavesY * 0.5);
        ctx.lineTo(x, floorY);
      }
      ctx.stroke();

      // Sloped attic ceiling shadows (left & right gables)
      ctx.fillStyle = "#100c0a";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width * 0.5, roofPeakY);
      ctx.lineTo(wallInset, eavesY);
      ctx.lineTo(0, eavesY);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(width, 0);
      ctx.lineTo(width * 0.5, roofPeakY);
      ctx.lineTo(width - wallInset, eavesY);
      ctx.lineTo(width, eavesY);
      ctx.closePath();
      ctx.fill();

      // Heavy timber rafters
      ctx.strokeStyle = "#3a2719";
      ctx.lineWidth = Math.max(10, Math.min(width, height) * 0.022);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, eavesY + 8);
      ctx.lineTo(width * 0.5, roofPeakY);
      ctx.lineTo(width, eavesY + 8);
      ctx.stroke();

      // Horizontal collar beam
      const beamY = roofPeakY + (eavesY - roofPeakY) * 0.55;
      ctx.lineWidth = Math.max(8, Math.min(width, height) * 0.018);
      ctx.beginPath();
      ctx.moveTo(width * 0.24, beamY);
      ctx.lineTo(width * 0.76, beamY);
      ctx.stroke();

      // Baseboard trim
      ctx.fillStyle = "#2b1c12";
      ctx.fillRect(0, floorY - 12, width, 12);
      ctx.fillStyle = "#462f1f";
      ctx.fillRect(0, floorY - 14, width, 3);
    }

    drawAtticWindow(ctx, width, height, floorY) {
      const wx = width * 0.5;
      const wy = height * 0.34;
      const ww = Math.min(width * 0.14, 150);
      const wh = Math.min(height * 0.22, 175);

      // Soft moonlight / twilight glow
      const glow = ctx.createRadialGradient(wx, wy, ww * 0.1, wx, wy, ww * 2.2);
      glow.addColorStop(0, "rgba(165, 195, 235, 0.22)");
      glow.addColorStop(1, "rgba(165, 195, 235, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(wx - ww * 2.2, wy - wh, ww * 4.4, wh * 3);

      // Arched window frame
      ctx.save();
      ctx.beginPath();
      ctx.arc(wx, wy - wh * 0.15, ww * 0.5, Math.PI, 0, false);
      ctx.lineTo(wx + ww * 0.5, wy + wh * 0.45);
      ctx.lineTo(wx - ww * 0.5, wy + wh * 0.45);
      ctx.closePath();

      const skyGrad = ctx.createLinearGradient(0, wy - wh * 0.65, 0, wy + wh * 0.45);
      skyGrad.addColorStop(0, "#1c2b45");
      skyGrad.addColorStop(1, "#354b6e");
      ctx.fillStyle = skyGrad;
      ctx.fill();

      ctx.lineWidth = 6;
      ctx.strokeStyle = "#362417";
      ctx.stroke();

      // Mullion crossbars
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx, wy - wh * 0.65);
      ctx.lineTo(wx, wy + wh * 0.45);
      ctx.moveTo(wx - ww * 0.5, wy + wh * 0.05);
      ctx.lineTo(wx + ww * 0.5, wy + wh * 0.05);
      ctx.stroke();
      ctx.restore();

      // Diagonal light shaft onto floor
      ctx.save();
      const shaftGrad = ctx.createLinearGradient(wx, wy, wx + ww * 1.4, floorY + 40);
      shaftGrad.addColorStop(0, "rgba(180, 205, 240, 0.09)");
      shaftGrad.addColorStop(1, "rgba(180, 205, 240, 0)");
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.moveTo(wx - ww * 0.45, wy + wh * 0.45);
      ctx.lineTo(wx + ww * 0.45, wy + wh * 0.45);
      ctx.lineTo(wx + ww * 1.9, floorY + 40);
      ctx.lineTo(wx - ww * 0.1, floorY + 40);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawWallGears(ctx, width, height) {
      const unit = Math.min(width, height);
      const t = this.time;

      // Left interlocking gear cluster behind workbench
      const g1x = width * 0.31;
      const g1y = height * 0.44;
      const g1r = unit * 0.085;
      drawGear(ctx, {
        x: g1x,
        y: g1y,
        radius: g1r,
        teeth: 16,
        spokes: 5,
        angle: t * 0.35,
        fill: "#8f6730",
        stroke: "#422b10",
      });

      const g2r = unit * 0.055;
      const dist12 = g1r * 0.91 + g2r * 0.91;
      drawGear(ctx, {
        x: g1x + dist12 * 0.85,
        y: g1y - dist12 * 0.52,
        radius: g2r,
        teeth: 10,
        spokes: 4,
        angle: -t * (0.35 * (16 / 10)) + 0.18,
        fill: "#b88a44",
        stroke: "#4d3314",
      });

      // Right upper gear cluster near cuckoo clock
      const g3x = width * 0.67;
      const g3y = height * 0.38;
      const g3r = unit * 0.07;
      drawGear(ctx, {
        x: g3x,
        y: g3y,
        radius: g3r,
        teeth: 14,
        spokes: 4,
        angle: -t * 0.42,
        fill: "#6f5940",
        stroke: "#2d2115",
      });

      const g4r = unit * 0.045;
      const dist34 = g3r * 0.91 + g4r * 0.91;
      drawGear(ctx, {
        x: g3x + dist34 * 0.78,
        y: g3y + dist34 * 0.62,
        radius: g4r,
        teeth: 9,
        spokes: 3,
        angle: t * (0.42 * (14 / 9)) + 0.12,
        fill: "#c5984f",
        stroke: "#543815",
      });
    }

    drawWoodenFloor(ctx, width, height, floorY) {
      const floorH = height - floorY;

      // Base wood gradient
      const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
      floorGrad.addColorStop(0, "#3b2416");
      floorGrad.addColorStop(0.35, "#4d301d");
      floorGrad.addColorStop(1, "#29180e");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY, width, floorH);

      // Horizontal plank rows
      const rows = 5;
      const rowH = floorH / rows;
      ctx.strokeStyle = "rgba(18, 9, 4, 0.65)";
      ctx.lineWidth = 1.5;

      for (let r = 0; r < rows; r += 1) {
        const y = floorY + r * rowH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();

        // Staggered vertical plank joints
        const plankW = Math.max(90, width / 7);
        const offset = (r % 2) * (plankW * 0.5);
        for (let x = offset; x < width; x += plankW) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rowH);
          ctx.stroke();

          // Tiny nail heads near plank joints
          ctx.fillStyle = "rgba(25, 15, 9, 0.7)";
          ctx.fillRect(x + 5, y + rowH * 0.25, 2.5, 2.5);
          ctx.fillRect(x + 5, y + rowH * 0.72, 2.5, 2.5);
        }
      }
    }

    drawWorkbench(ctx, width, height, floorY) {
      const benchW = Math.min(width * 0.34, 340);
      const benchH = Math.min(height * 0.14, 110);
      const bx = width * 0.5 - benchW * 0.5;
      const by = floorY - benchH;

      // Legs
      ctx.fillStyle = "#2b1b11";
      ctx.fillRect(bx + 16, by + 12, 14, benchH - 12);
      ctx.fillRect(bx + benchW - 30, by + 12, 14, benchH - 12);

      // Tabletop
      ctx.fillStyle = "#593822";
      ctx.fillRect(bx, by, benchW, 14);
      ctx.strokeStyle = "#26160c";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, benchW, 14);

      // Loose brass gear & lantern on workbench
      drawGear(ctx, {
        x: bx + benchW * 0.24,
        y: by - 8,
        radius: 14,
        teeth: 10,
        spokes: 3,
        angle: 0.4,
        fill: "#c5984f",
      });

      // Warm bench lantern glow
      const lx = bx + benchW * 0.78;
      const ly = by - 16;
      const lanternGlow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 95);
      lanternGlow.addColorStop(0, "rgba(255, 196, 95, 0.45)");
      lanternGlow.addColorStop(0.4, "rgba(255, 160, 60, 0.14)");
      lanternGlow.addColorStop(1, "rgba(255, 160, 60, 0)");
      ctx.fillStyle = lanternGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, 95, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      ctx.fillStyle = "#2b211a";
      ctx.fillRect(lx - 8, ly - 12, 16, 24);
      ctx.fillStyle = "#ffcf70";
      ctx.fillRect(lx - 5, ly - 7, 10, 14);
      ctx.fillStyle = "#2b211a";
      ctx.fillRect(lx - 10, ly + 12, 20, 4);
    }

    drawGrandfatherClock(ctx, width, height, floorY) {
      const clockW = Math.min(width * 0.11, 92);
      const clockH = Math.min(height * 0.48, 340);
      const cx = width * 0.14;
      const topY = floorY - clockH;

      // Wooden case
      ctx.fillStyle = "#3f2616";
      ctx.fillRect(cx - clockW * 0.5, topY + clockW * 0.4, clockW, clockH - clockW * 0.4);
      ctx.strokeStyle = "#211209";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - clockW * 0.5, topY + clockW * 0.4, clockW, clockH - clockW * 0.4);

      // Crown / pediment
      ctx.beginPath();
      ctx.arc(cx, topY + clockW * 0.45, clockW * 0.54, Math.PI, 0, false);
      ctx.fillStyle = "#4d2f1c";
      ctx.fill();
      ctx.stroke();

      // Base plinth
      ctx.fillStyle = "#301c0f";
      ctx.fillRect(cx - clockW * 0.58, floorY - 22, clockW * 1.16, 22);

      // Pendulum window
      const winW = clockW * 0.54;
      const winH = clockH * 0.42;
      const winY = topY + clockW * 0.95;
      ctx.fillStyle = "#140e0a";
      ctx.fillRect(cx - winW * 0.5, winY, winW, winH);
      ctx.strokeStyle = "#7a582b";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - winW * 0.5, winY, winW, winH);

      // Swinging pendulum
      const swing = Math.sin(this.time * 2.4) * 0.18;
      ctx.save();
      ctx.translate(cx, winY + 6);
      ctx.rotate(swing);
      ctx.strokeStyle = "#c89d54";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, winH * 0.78);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, winH * 0.78, Math.max(6, clockW * 0.12), 0, Math.PI * 2);
      ctx.fillStyle = "#d9ad5b";
      ctx.fill();
      ctx.restore();

      // Clock dial
      drawClockFace(ctx, cx, topY + clockW * 0.46, clockW * 0.34, this.time + 3690);
    }

    drawCuckooClock(ctx, width, height) {
      const cx = width * 0.82;
      const cy = height * 0.36;
      const bodyW = Math.min(width * 0.11, 88);
      const bodyH = bodyW * 1.15;

      // Hanging pine-cone weights & pendulum
      const swing = Math.sin(this.time * 3.1 + 1.2) * 0.22;
      ctx.strokeStyle = "#7a6648";
      ctx.lineWidth = 1.5;

      // Left & right weight chains
      ctx.beginPath();
      ctx.moveTo(cx - bodyW * 0.22, cy + bodyH * 0.5);
      ctx.lineTo(cx - bodyW * 0.22, cy + bodyH * 1.15);
      ctx.moveTo(cx + bodyW * 0.22, cy + bodyH * 0.5);
      ctx.lineTo(cx + bodyW * 0.22, cy + bodyH * 1.02);
      ctx.stroke();

      ctx.fillStyle = "#5c3b1e";
      ctx.beginPath();
      ctx.ellipse(cx - bodyW * 0.22, cy + bodyH * 1.2, 5, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + bodyW * 0.22, cy + bodyH * 1.07, 5, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pendulum
      ctx.save();
      ctx.translate(cx, cy + bodyH * 0.5);
      ctx.rotate(swing);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, bodyH * 0.55);
      ctx.strokeStyle = "#b88a44";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, bodyH * 0.55, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#d9ad5b";
      ctx.fill();
      ctx.restore();

      // Chalet body
      ctx.fillStyle = "#4d2f1a";
      ctx.fillRect(cx - bodyW * 0.5, cy - bodyH * 0.4, bodyW, bodyH * 0.9);
      ctx.strokeStyle = "#24140a";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - bodyW * 0.5, cy - bodyH * 0.4, bodyW, bodyH * 0.9);

      // Pitched roof
      ctx.beginPath();
      ctx.moveTo(cx - bodyW * 0.65, cy - bodyH * 0.36);
      ctx.lineTo(cx, cy - bodyH * 0.78);
      ctx.lineTo(cx + bodyW * 0.65, cy - bodyH * 0.36);
      ctx.closePath();
      ctx.fillStyle = "#663e22";
      ctx.fill();
      ctx.stroke();

      // Little cuckoo door above dial
      ctx.fillStyle = "#1c110a";
      ctx.fillRect(cx - bodyW * 0.11, cy - bodyH * 0.32, bodyW * 0.22, bodyH * 0.18);

      // Dial
      drawClockFace(ctx, cx, cy + bodyH * 0.12, bodyW * 0.28, this.time * 1.2 + 720, {
        faceColor: "#21160f",
        rimColor: "#c5984f",
        handColor: "#efe3c8",
      });
    }

    drawRegulatorClock(ctx, width, height) {
      const cx = width * 0.27;
      const cy = height * 0.29;
      const r = Math.min(width, height) * 0.055;
      drawClockFace(ctx, cx, cy, r, this.time + 1845);
    }

    drawAtmosphere(ctx, width, height, floorY) {
      // Drifting dust motes
      for (const mote of this.dustMotes) {
        const x =
          mote.x * width + Math.sin(this.time * 0.8 + mote.driftPhase) * 10;
        const y = mote.y * floorY;
        ctx.beginPath();
        ctx.arc(x, y, mote.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 232, 185, ${mote.alpha})`;
        ctx.fill();
      }

      // Soft edge vignette for cozy attic depth
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(4, 5, 10, 0.58)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    }
  }

  CuckooGame.AtticEnvironment = AtticEnvironment;
})();
