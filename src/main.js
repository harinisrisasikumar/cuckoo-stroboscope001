(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not acquire 2D rendering context.");
  }

  const CuckooGame = window.CuckooGame || {};
  const environment = CuckooGame.AtticEnvironment
    ? new CuckooGame.AtticEnvironment()
    : null;

  const viewport = {
    width: 0,
    height: 0,
    dpr: 1,
  };

  const state = {
    elapsed: 0,
    lastTimestamp: 0,
    fps: 0,
    frameCount: 0,
    fpsTimer: 0,
  };

  /**
   * Synchronizes the backing store resolution with the CSS display size
   * and devicePixelRatio for sharp rendering on HiDPI displays.
   */
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    if (
      viewport.width === width &&
      viewport.height === height &&
      viewport.dpr === dpr
    ) {
      return;
    }

    viewport.width = width;
    viewport.height = height;
    viewport.dpr = dpr;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Advances simulation state by delta time (seconds).
   */
  function update(dt) {
    state.elapsed += dt;
    state.frameCount += 1;
    state.fpsTimer += dt;

    if (state.fpsTimer >= 0.5) {
      state.fps = Math.round(state.frameCount / state.fpsTimer);
      state.frameCount = 0;
      state.fpsTimer = 0;
    }

    if (environment) {
      environment.update(dt);
    }
  }

  /**
   * Renders the current frame to the responsive canvas.
   */
  function render() {
    const { width, height, dpr } = viewport;

    ctx.clearRect(0, 0, width, height);

    if (environment) {
      environment.render(ctx, width, height);
    }

    // Subtle viewport diagnostics in bottom-left
    ctx.fillStyle = "rgba(215, 200, 175, 0.55)";
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      `${width}x${height} | DPR ${dpr.toFixed(2)} | ${state.fps} FPS`,
      16,
      height - 14
    );
  }

  function loop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }

    // Clamp dt to avoid huge jumps when switching tabs
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
    state.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(loop);
  }

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
  }
  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      state.lastTimestamp = 0;
    }
  });

  resizeCanvas();
  window.requestAnimationFrame(loop);
})();
