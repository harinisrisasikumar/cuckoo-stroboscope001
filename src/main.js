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
  const player = CuckooGame.Player ? new CuckooGame.Player() : null;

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
    screen: "menu",
  };

  const ui = {
    overlay: document.getElementById("ui-overlay"),
    mainMenu: document.getElementById("main-menu"),
    instructionsPanel: document.getElementById("instructions-panel"),
    exitScreen: document.getElementById("exit-screen"),
    btnPlay: document.getElementById("btn-play"),
    btnInstructions: document.getElementById("btn-instructions"),
    btnInstructionsBack: document.getElementById("btn-instructions-back"),
    btnExit: document.getElementById("btn-exit"),
    btnReturnTitle: document.getElementById("btn-return-title"),
    btnInGameMenu: document.getElementById("btn-in-game-menu"),
  };

  function setPanelVisible(el, visible) {
    if (!el) return;
    el.classList.toggle("hidden", !visible);
    el.hidden = !visible;
  }

  function setScreen(nextScreen) {
    state.screen = nextScreen;
    const showOverlay = nextScreen !== "playing";

    if (player) {
      if (nextScreen === "playing" && !player.initialized && viewport.width > 0) {
        player.spawn(viewport.width, viewport.height);
      } else if (nextScreen !== "playing") {
        player.clearInput();
      }
    }

    setPanelVisible(ui.overlay, showOverlay);
    setPanelVisible(ui.mainMenu, nextScreen === "menu");
    setPanelVisible(ui.instructionsPanel, nextScreen === "instructions");
    setPanelVisible(ui.exitScreen, nextScreen === "exited");
    setPanelVisible(ui.btnInGameMenu, nextScreen === "playing");
  }

  function wireMenuControls() {
    if (ui.btnPlay) {
      ui.btnPlay.addEventListener("click", () => {
        setScreen("playing");
      });
    }

    if (ui.btnInstructions) {
      ui.btnInstructions.addEventListener("click", () => {
        setScreen("instructions");
      });
    }

    if (ui.btnInstructionsBack) {
      ui.btnInstructionsBack.addEventListener("click", () => {
        setScreen("menu");
      });
    }

    if (ui.btnExit) {
      ui.btnExit.addEventListener("click", () => {
        setScreen("exited");
        // Browsers block window.close() unless script-opened; exit screen acts as fallback.
        window.close();
      });
    }

    if (ui.btnReturnTitle) {
      ui.btnReturnTitle.addEventListener("click", () => {
        setScreen("menu");
      });
    }

    if (ui.btnInGameMenu) {
      ui.btnInGameMenu.addEventListener("click", () => {
        setScreen("menu");
      });
    }

    window.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (state.screen === "instructions" || state.screen === "playing") {
        setScreen("menu");
      }
    });
  }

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

    const prevWidth = viewport.width;
    const prevHeight = viewport.height;

    viewport.width = width;
    viewport.height = height;
    viewport.dpr = dpr;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (player) {
      player.onResize(prevWidth, prevHeight, width, height, environment);
    }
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

    if (player && state.screen === "playing") {
      player.update(dt, viewport.width, viewport.height, environment);
    }
  }

  /**
   * Renders the current frame to the responsive canvas.
   */
  function render() {
    const { width, height, dpr } = viewport;

    ctx.clearRect(0, 0, width, height);

    if (environment) {
      environment.render(ctx, width, height, (entityCtx, w, h) => {
        if (player && state.screen === "playing") {
          player.render(entityCtx, w, h);
        }
      });
    } else if (player && state.screen === "playing") {
      player.render(ctx, width, height);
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

  wireMenuControls();
  setScreen("menu");
  resizeCanvas();
  window.requestAnimationFrame(loop);
})();
