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
  const audio = CuckooGame.AudioSystem ? new CuckooGame.AudioSystem() : null;
  const environment = CuckooGame.AtticEnvironment
    ? new CuckooGame.AtticEnvironment()
    : null;
  const stroboscope = CuckooGame.StroboscopeSystem
    ? new CuckooGame.StroboscopeSystem()
    : null;
  const batteries = CuckooGame.BatterySystem
    ? new CuckooGame.BatterySystem()
    : null;
  const pendulum = CuckooGame.Pendulum ? new CuckooGame.Pendulum() : null;
  const level1 = CuckooGame.Level1 ? new CuckooGame.Level1() : null;
  const level2 = CuckooGame.Level2 ? new CuckooGame.Level2() : null;
  const player = CuckooGame.Player ? new CuckooGame.Player() : null;

  function getActiveLevel() {
    return state.currentLevel === 2 && level2 ? level2 : level1;
  }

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
    currentLevel: 1,
  };

  const ui = {
    overlay: document.getElementById("ui-overlay"),
    mainMenu: document.getElementById("main-menu"),
    instructionsPanel: document.getElementById("instructions-panel"),
    exitScreen: document.getElementById("exit-screen"),
    victoryScreen: document.getElementById("victory-screen"),
    pauseScreen: document.getElementById("pause-screen"),
    loseScreen: document.getElementById("lose-screen"),
    btnPlay: document.getElementById("btn-play"),
    btnPlayLevel2: document.getElementById("btn-play-level2"),
    btnInstructions: document.getElementById("btn-instructions"),
    btnInstructionsBack: document.getElementById("btn-instructions-back"),
    btnExit: document.getElementById("btn-exit"),
    btnReturnTitle: document.getElementById("btn-return-title"),
    btnInGameMenu: document.getElementById("btn-in-game-menu"),
    hudControls: document.getElementById("hud-controls"),
    btnHudMute: document.getElementById("btn-hud-mute"),
    btnHudRestart: document.getElementById("btn-hud-restart"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseRestart: document.getElementById("btn-pause-restart"),
    btnPauseMute: document.getElementById("btn-pause-mute"),
    btnPauseMenu: document.getElementById("btn-pause-menu"),
    btnLoseRetry: document.getElementById("btn-lose-retry"),
    btnLoseMenu: document.getElementById("btn-lose-menu"),
    loseLevel: document.getElementById("lose-level"),
    loseScore: document.getElementById("lose-score"),
    loseTime: document.getElementById("lose-time"),
    btnNextLevel: document.getElementById("btn-next-level"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    btnVictoryMenu: document.getElementById("btn-victory-menu"),
    gameHud: document.getElementById("game-hud"),
    hudLevel: document.getElementById("hud-level"),
    hudLives: document.getElementById("hud-lives"),
    objectivesHud: document.getElementById("objectives-hud"),
    objectivesTitle: document.getElementById("objectives-title"),
    objGears: document.getElementById("obj-gears"),
    objPendulum: document.getElementById("obj-pendulum"),
    objGoal: document.getElementById("obj-goal"),
    victoryTitle: document.getElementById("victory-title"),
    victorySubtitle: document.getElementById("victory-subtitle"),
    victoryScore: document.getElementById("victory-score"),
    victoryStreak: document.getElementById("victory-streak"),
    victoryTime: document.getElementById("victory-time"),
    hudScore: document.getElementById("hud-score"),
    hudStreak: document.getElementById("hud-streak"),
    hudStrobe: document.getElementById("hud-strobe"),
    btnStrobeDown: document.getElementById("btn-strobe-down"),
    btnStrobeUp: document.getElementById("btn-strobe-up"),
    btnFreezeGear: document.getElementById("btn-freeze-gear"),
    barStrobe: document.getElementById("bar-strobe"),
    barDash: document.getElementById("bar-dash"),
  };

  function syncHud() {
    if (pendulum) {
      if (ui.hudScore) ui.hudScore.textContent = String(pendulum.score);
      if (ui.hudStreak) ui.hudStreak.textContent = String(pendulum.streak);
    }
    if (stroboscope) {
      if (ui.hudStrobe) {
        ui.hudStrobe.textContent = `${stroboscope.strobeHz.toFixed(1)} Hz`;
      }
      if (ui.btnFreezeGear) {
        ui.btnFreezeGear.classList.toggle("is-aligned", stroboscope.hasAnyAligned());
      }
    }
    if (batteries) {
      if (ui.barStrobe) {
        ui.barStrobe.style.width = `${Math.round(batteries.strobeCharge)}%`;
        ui.barStrobe.classList.toggle("is-low", batteries.strobeLocked || batteries.strobeCharge < 20);
      }
      if (ui.barDash) {
        ui.barDash.style.width = `${Math.round(batteries.dashCharge)}%`;
      }
    }
    const activeLevel = getActiveLevel();
    if (ui.hudLevel) {
      ui.hudLevel.textContent = `L${state.currentLevel}`;
    }
    if (ui.hudLives && activeLevel) {
      const filled = "♥".repeat(Math.max(0, activeLevel.lives));
      const empty = "♡".repeat(Math.max(0, activeLevel.maxLives - activeLevel.lives));
      ui.hudLives.textContent = `${filled}${empty}`;
    }
    if (audio) {
      const label = audio.muted ? "Sound: Off" : "Sound: On";
      if (ui.btnHudMute) ui.btnHudMute.textContent = label;
      if (ui.btnPauseMute) ui.btnPauseMute.textContent = label;
    }
    if (activeLevel) {
      const frozen = activeLevel.getFrozenCount(stroboscope);
      const gearsDone = frozen >= activeLevel.requiredFrozenGears;
      const pendDone = activeLevel.pendulumHits >= activeLevel.requiredPendulumHits;

      if (ui.objectivesTitle) {
        ui.objectivesTitle.textContent = `Level ${state.currentLevel} Objectives`;
      }
      if (ui.objGears) {
        ui.objGears.textContent = `Freeze Gears: ${Math.min(frozen, activeLevel.requiredFrozenGears)} / ${activeLevel.requiredFrozenGears}`;
        ui.objGears.classList.toggle("is-done", gearsDone);
      }
      if (ui.objPendulum) {
        ui.objPendulum.textContent = `Strike Pendulum: ${activeLevel.pendulumHits} / ${activeLevel.requiredPendulumHits}`;
        ui.objPendulum.classList.toggle("is-done", pendDone);
      }
      if (ui.objGoal) {
        ui.objGoal.classList.toggle("is-done", activeLevel.completed);
      }
    }
  }

  function startLevel(levelNum) {
    state.currentLevel = levelNum;
    if (batteries) batteries.reset();
    if (stroboscope) stroboscope.reset(levelNum);
    if (pendulum) pendulum.reset();
    const activeLevel = getActiveLevel();
    if (activeLevel) activeLevel.reset();
    if (player && viewport.width > 0) {
      player.spawn(viewport.width, viewport.height);
    }
    syncHud();
    setScreen("playing");
  }

  function triggerPendulumStrike() {
    if (!pendulum) return;
    const outcome = pendulum.attemptStrike(player, viewport.width, viewport.height);
    if (audio && outcome && outcome.result !== "out_of_range") {
      audio.playPendulumStrike(outcome.result);
    }
    const activeLevel = getActiveLevel();
    if (outcome && (outcome.result === "perfect" || outcome.result === "good")) {
      if (activeLevel) activeLevel.recordPendulumHit();
      if (batteries) batteries.rechargeFromPendulum(outcome.result === "perfect" ? 28 : 16);
    }
    syncHud();
  }

  function triggerFreezeGear() {
    if (!stroboscope) return;
    if (batteries && !batteries.canUseStrobe()) {
      stroboscope.feedback = {
        text: "STROBE BATTERY DEPLETED!",
        color: "#e06c60",
        timer: 0,
        duration: 0.9,
      };
      return;
    }
    const outcome = stroboscope.tryFreezeAligned();
    if (outcome && outcome.points > 0) {
      if (audio) audio.playFreeze();
      if (pendulum) pendulum.score += outcome.points;
      if (batteries) batteries.consumeFreeze(18);
    } else if (audio && outcome && outcome.result === "not_aligned") {
      audio.playPendulumStrike("miss");
    }
    syncHud();
  }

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
    setPanelVisible(ui.victoryScreen, nextScreen === "victory");
    setPanelVisible(ui.pauseScreen, nextScreen === "paused");
    setPanelVisible(ui.loseScreen, nextScreen === "lose");
    setPanelVisible(ui.hudControls, nextScreen === "playing");
    setPanelVisible(ui.gameHud, nextScreen === "playing");
    setPanelVisible(ui.objectivesHud, nextScreen === "playing");
    if (nextScreen === "playing" || nextScreen === "paused") {
      syncHud();
    }
  }

  function wireMenuControls() {
    if (ui.btnPlay) {
      ui.btnPlay.addEventListener("click", () => {
        startLevel(1);
      });
    }

    if (ui.btnPlayLevel2) {
      ui.btnPlayLevel2.addEventListener("click", () => {
        startLevel(2);
      });
    }

    if (ui.btnNextLevel) {
      ui.btnNextLevel.addEventListener("click", () => {
        startLevel(2);
      });
    }

    if (ui.btnPlayAgain) {
      ui.btnPlayAgain.addEventListener("click", () => {
        startLevel(state.currentLevel);
      });
    }

    if (ui.btnVictoryMenu) {
      ui.btnVictoryMenu.addEventListener("click", () => {
        setScreen("menu");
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
        if (audio) audio.playClick();
        setScreen("paused");
      });
    }

    if (ui.btnHudRestart) {
      ui.btnHudRestart.addEventListener("click", () => {
        if (audio) audio.playClick();
        startLevel(state.currentLevel);
      });
    }

    if (ui.btnHudMute) {
      ui.btnHudMute.addEventListener("click", () => {
        if (audio) audio.toggleMute();
        syncHud();
      });
    }

    if (ui.btnResume) {
      ui.btnResume.addEventListener("click", () => {
        if (audio) audio.playClick();
        setScreen("playing");
      });
    }

    if (ui.btnPauseRestart) {
      ui.btnPauseRestart.addEventListener("click", () => {
        if (audio) audio.playClick();
        startLevel(state.currentLevel);
      });
    }

    if (ui.btnPauseMute) {
      ui.btnPauseMute.addEventListener("click", () => {
        if (audio) audio.toggleMute();
        syncHud();
      });
    }

    if (ui.btnPauseMenu) {
      ui.btnPauseMenu.addEventListener("click", () => {
        if (audio) audio.playClick();
        setScreen("menu");
      });
    }

    if (ui.btnLoseRetry) {
      ui.btnLoseRetry.addEventListener("click", () => {
        if (audio) audio.playClick();
        startLevel(state.currentLevel);
      });
    }

    if (ui.btnLoseMenu) {
      ui.btnLoseMenu.addEventListener("click", () => {
        if (audio) audio.playClick();
        setScreen("menu");
      });
    }

    if (ui.btnStrobeDown) {
      ui.btnStrobeDown.addEventListener("click", () => {
        if (!stroboscope) return;
        stroboscope.adjustFrequency(-0.1);
        syncHud();
      });
    }

    if (ui.btnStrobeUp) {
      ui.btnStrobeUp.addEventListener("click", () => {
        if (!stroboscope) return;
        stroboscope.adjustFrequency(0.1);
        syncHud();
      });
    }

    if (ui.btnFreezeGear) {
      ui.btnFreezeGear.addEventListener("click", () => {
        triggerFreezeGear();
      });
    }

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (state.screen === "instructions") {
          setScreen("menu");
        } else if (state.screen === "playing") {
          setScreen("paused");
        } else if (state.screen === "paused") {
          setScreen("playing");
        }
        return;
      }

      if (event.code === "KeyP" && !event.repeat) {
        if (state.screen === "playing") {
          setScreen("paused");
          return;
        }
        if (state.screen === "paused") {
          setScreen("playing");
          return;
        }
      }

      if (state.screen !== "playing") return;

      if (event.code === "Space" && !event.repeat && pendulum) {
        event.preventDefault();
        triggerPendulumStrike();
      } else if (event.code === "KeyQ" && stroboscope) {
        stroboscope.adjustFrequency(-0.1);
        syncHud();
      } else if (event.code === "KeyE" && stroboscope) {
        stroboscope.adjustFrequency(0.1);
        syncHud();
      } else if (event.code === "KeyF" && !event.repeat && stroboscope) {
        triggerFreezeGear();
      } else if (event.code === "KeyR" && !event.repeat) {
        startLevel(state.currentLevel);
      } else if (
        (event.code === "ShiftLeft" || event.code === "ShiftRight") &&
        !event.repeat &&
        player
      ) {
        if (player.tryDash(batteries) && audio) {
          audio.playDash();
        }
        syncHud();
      }
    });

    canvas.addEventListener(
      "wheel",
      (event) => {
        if (state.screen !== "playing" || !stroboscope) return;
        event.preventDefault();
        stroboscope.adjustFrequency(event.deltaY < 0 ? 0.1 : -0.1);
        syncHud();
      },
      { passive: false }
    );

    canvas.addEventListener("pointerdown", () => {
      if (state.screen === "playing" && pendulum) {