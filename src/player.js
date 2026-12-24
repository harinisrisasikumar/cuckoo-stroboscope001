(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  const MOVEMENT_KEYS = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
  };

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  class Player {
    constructor() {
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1 = right, -1 = left
      this.walkCycle = 0;
      this.isMoving = false;
      this.initialized = false;

      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.dashDirX = 1;
      this.dashDirY = 0;
      this.dashTrail = [];

      this.input = {
        left: false,
        right: false,
        up: false,
        down: false,
      };

      this.bindEvents();
    }

    bindEvents() {
      window.addEventListener("keydown", (event) => {
        const dir = MOVEMENT_KEYS[event.code];
        if (!dir) return;
        this.input[dir] = true;
      });

      window.addEventListener("keyup", (event) => {
        const dir = MOVEMENT_KEYS[event.code];
        if (!dir) return;
        this.input[dir] = false;
      });

      window.addEventListener("blur", () => {
        this.clearInput();
      });
    }

    clearInput() {
      this.input.left = false;
      this.input.right = false;
      this.input.up = false;
      this.input.down = false;
      this.vx = 0;
      this.vy = 0;
      this.dashTimer = 0;
      this.isMoving = false;
    }

    isDashing() {
      return this.dashTimer > 0;
    }

    tryDash(batteries) {
      if (!this.initialized || this.dashTimer > 0 || this.dashCooldown > 0) {
        return false;
      }
      if (batteries && !batteries.consumeDash(25)) {
        return false;
      }

      let dx = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      let dy = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);
      if (dx === 0 && dy === 0) {
        dx = this.facing;
      } else {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
      }

      this.dashDirX = dx;
      this.dashDirY = dy;
      this.dashTimer = 0.18;
      this.dashCooldown = 0.32;
      return true;
    }

    spawn(width, height) {
      this.x = width * 0.08;
      this.y = height * 0.88;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.walkCycle = 0;
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.dashTrail = [];
      this.initialized = true;
    }

    onResize(oldWidth, oldHeight, newWidth, newHeight, environment) {
      if (!this.initialized) {
        this.spawn(newWidth, newHeight);
        return;
      }

      if (oldWidth > 0 && oldHeight > 0) {
        this.x = (this.x / oldWidth) * newWidth;
        this.y = (this.y / oldHeight) * newHeight;
      }

      if (environment) {
        const bounds = environment.getFloorBounds(newWidth, newHeight);
        const colliders = environment.getColliders(newWidth, newHeight);
        const size = this.getMetrics(newWidth, newHeight);
        this.clampToBounds(bounds, size);
        this.resolveAxisCollisions("x", colliders, size);
        this.resolveAxisCollisions("y", colliders, size);
      }
    }

    getMetrics(width, height) {
      const unit = Math.min(width, height);
      const scale = Math.max(0.68, Math.min(1.35, unit / 650));
      return {
        scale,
        footW: 28 * scale,
        footH: 14 * scale,
        maxSpeed: Math.max(200, unit * 0.36),
      };
    }

    getFootBox(size) {
      return {
        x: this.x - size.footW * 0.5,
        y: this.y - size.footH * 0.5,
        width: size.footW,
        height: size.footH,
      };
    }

    clampToBounds(bounds, size) {
      const halfW = size.footW * 0.5;
      const halfH = size.footH * 0.5;

      if (this.x - halfW < bounds.minX) {
        this.x = bounds.minX + halfW;
        this.vx = 0;
      } else if (this.x + halfW > bounds.maxX) {
        this.x = bounds.maxX - halfW;
        this.vx = 0;
      }

      if (this.y - halfH < bounds.minY) {
        this.y = bounds.minY + halfH;
        this.vy = 0;
      } else if (this.y + halfH > bounds.maxY) {
        this.y = bounds.maxY - halfH;
        this.vy = 0;
      }
    }

    resolveAxisCollisions(axis, colliders, size) {
      const box = this.getFootBox(size);

      for (const col of colliders) {
        if (!rectsOverlap(box, col)) continue;

        if (axis === "x") {
          if (this.vx > 0) {
            this.x = col.x - size.footW * 0.5;
          } else if (this.vx < 0) {
            this.x = col.x + col.width + size.footW * 0.5;
          } else {
            const overlapLeft = box.x + box.width - col.x;
            const overlapRight = col.x + col.width - box.x;
            this.x += overlapLeft < overlapRight ? -overlapLeft : overlapRight;
          }
          this.vx = 0;
          box.x = this.x - size.footW * 0.5;
        } else {
          if (this.vy > 0) {
            this.y = col.y - size.footH * 0.5;
          } else if (this.vy < 0) {
            this.y = col.y + col.height + size.footH * 0.5;
          } else {
            const overlapTop = box.y + box.height - col.y;
            const overlapBottom = col.y + col.height - box.y;
            this.y += overlapTop < overlapBottom ? -overlapTop : overlapBottom;
          }
          this.vy = 0;
          box.y = this.y - size.footH * 0.5;
        }
      }
    }

    update(dt, width, height, environment) {
      if (!this.initialized) {
        this.spawn(width, height);
      }

      const size = this.getMetrics(width, height);

      if (this.dashCooldown > 0) {
        this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      }

      // Fade existing dash afterimages
      for (let i = this.dashTrail.length - 1; i >= 0; i -= 1) {
        this.dashTrail[i].alpha -= dt * 4.5;
        if (this.dashTrail[i].alpha <= 0) {
          this.dashTrail.splice(i, 1);
        }
      }

      let ix = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      let iy = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);

      if (ix !== 0 && iy !== 0) {
        const invSqrt2 = Math.SQRT1_2;
        ix *= invSqrt2;
        iy *= invSqrt2;
      }

      if (ix !== 0) {
        this.facing = ix > 0 ? 1 : -1;
      }

      if (this.dashTimer > 0) {
        this.dashTimer = Math.max(0, this.dashTimer - dt);
        const dashSpeed = size.maxSpeed * 3.1;
        this.vx = this.dashDirX * dashSpeed;
        this.vy = this.dashDirY * dashSpeed * 0.85;
        this.dashTrail.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          alpha: 0.55,
        });
      } else {
        const targetVx = ix * size.maxSpeed;
        const targetVy = iy * size.maxSpeed * 0.8;

        // Exponential smoothing for responsive, silky acceleration & deceleration
        const accelRate = ix !== 0 || iy !== 0 ? 16 : 14;
        const blend = 1 - Math.exp(-accelRate * dt);
        this.vx += (targetVx - this.vx) * blend;
        this.vy += (targetVy - this.vy) * blend;

        if (Math.abs(this.vx) < 2) this.vx = 0;
        if (Math.abs(this.vy) < 2) this.vy = 0;
      }

      const speed = Math.hypot(this.vx, this.vy);
      this.isMoving = speed > 10;
      if (this.isMoving) {
        this.walkCycle += dt * (speed / size.maxSpeed) * 11;
      } else {
        this.walkCycle = 0;
      }

      const bounds = environment
        ? environment.getFloorBounds(width, height)
        : { minX: 16, maxX: width - 16, minY: height * 0.76, maxY: height - 10 };
      const colliders = environment ? environment.getColliders(width, height) : [];

      // Axis-separated movement & collision resolution for clean wall/prop sliding
      this.x += this.vx * dt;
      this.clampToBounds(bounds, size);
      this.resolveAxisCollisions("x", colliders, size);

      this.y += this.vy * dt;
      this.clampToBounds(bounds, size);
      this.resolveAxisCollisions("y", colliders, size);
    }

    render(ctx, width, height) {
      if (!this.initialized) return;

      const { scale } = this.getMetrics(width, height);

      // Draw dash afterimages behind the player
      for (const ghost of this.dashTrail) {
        ctx.save();
        ctx.translate(ghost.x, ghost.y);
        ctx.scale(scale * ghost.facing, scale);
        ctx.globalAlpha = ghost.alpha * 0.6;
        ctx.fillStyle = "#7ee8ff";
        ctx.beginPath();
        ctx.roundRect(-11, -44, 22, 28, 6);
        ctx.arc(0, -54, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const bob = this.isMoving ? Math.abs(Math.sin(this.walkCycle)) * 3.5 : 0;
      const legSwing = this.isMoving ? Math.sin(this.walkCycle) * 5.5 : 0;
      const armSwing = this.isMoving ? -Math.sin(this.walkCycle) * 4.5 : 0;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(scale, scale);

      // Grounded shadow on wooden floor
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(0, -bob);
      ctx.scale(this.facing, 1);

      // Back leg
      ctx.strokeStyle = "#1b1614";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(-4 - legSwing, -2);
      ctx.stroke();

      // Front leg
      ctx.strokeStyle = "#2b221e";
      ctx.beginPath();
      ctx.moveTo(4, -18);
      ctx.lineTo(4 + legSwing, -2);
      ctx.stroke();

      // Clockmaker coat / torso
      ctx.fillStyle = "#5a3926";
      ctx.strokeStyle = "#24150d";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-11, -44, 22, 28, 6);
      ctx.fill();
      ctx.stroke();

      // Brass vest & pocket-watch chain accent
      ctx.fillStyle = "#8c6532";
      ctx.fillRect(-5, -41, 10, 20);
      ctx.strokeStyle = "#e7be6a";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(2, -29, 3.2, 0, Math.PI * 2);
      ctx.stroke();

      // Arm
      ctx.strokeStyle = "#6c4630";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, -39);
      ctx.lineTo(armSwing + 4, -24);
      ctx.stroke();

      // Head
      ctx.fillStyle = "#e5c39e";
      ctx.strokeStyle = "#3a2518";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -54, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eye
      ctx.fillStyle = "#1f1812";
      ctx.beginPath();
      ctx.arc(4.5, -54.5, 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Clockmaker cap & brass goggles
      ctx.fillStyle = "#362519";
      ctx.beginPath();
      ctx.arc(0, -57, 11, Math.PI, 0, false);
      ctx.fill();
      ctx.fillRect(-11, -58, 24, 3.5);

      // Brass goggle lens on cap
      ctx.fillStyle = "#d9ad5b";
      ctx.strokeStyle = "#4d3314";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(4, -61, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  CuckooGame.Player = Player;
})();
