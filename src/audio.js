(() => {
  "use strict";

  const CuckooGame = (window.CuckooGame = window.CuckooGame || {});

  class AudioSystem {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted) {
        this.playClick();
      }
      return this.muted;
    }

    playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.12, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(vol);
      vol.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone({ freq: 620, endFreq: 420, duration: 0.05, type: "triangle", gain: 0.08 });
    }

    playStrobeTick() {
      this.playTone({ freq: 1150, endFreq: 680, duration: 0.025, type: "sine", gain: 0.022 });
    }

    playPendulumStrike(result) {
      if (result === "perfect") {
        this.playTone({ freq: 660, duration: 0.16, type: "triangle", gain: 0.14 });
        this.playTone({ freq: 990, duration: 0.22, type: "sine", gain: 0.12, delay: 0.06 });
      } else if (result === "good") {
        this.playTone({ freq: 523.25, duration: 0.14, type: "triangle", gain: 0.11 });
      } else if (result === "miss") {
        this.playTone({ freq: 165, endFreq: 110, duration: 0.15, type: "sawtooth", gain: 0.08 });
      }
    }

    playFreeze() {
      this.playTone({ freq: 440, duration: 0.12, type: "triangle", gain: 0.12 });
      this.playTone({ freq: 554.37, duration: 0.14, type: "triangle", gain: 0.11, delay: 0.05 });
      this.playTone({ freq: 880, duration: 0.22, type: "sine", gain: 0.12, delay: 0.1 });
    }

    playDash() {
      this.playTone({ freq: 340, endFreq: 760, duration: 0.11, type: "sine", gain: 0.09 });
    }

    playHit() {
      this.playTone({ freq: 190, endFreq: 75, duration: 0.2, type: "sawtooth", gain: 0.14 });
    }

    playWin() {
      // Cuckoo chime + celebratory triad
      this.playTone({ freq: 659.25, duration: 0.16, type: "triangle", gain: 0.14 });
      this.playTone({ freq: 523.25, duration: 0.22, type: "triangle", gain: 0.14, delay: 0.18 });
      this.playTone({ freq: 783.99, duration: 0.26, type: "sine", gain: 0.12, delay: 0.38 });
      this.playTone({ freq: 1046.5, duration: 0.34, type: "sine", gain: 0.13, delay: 0.52 });
    }

    playLose() {
      this.playTone({ freq: 330, endFreq: 220, duration: 0.22, type: "sawtooth", gain: 0.1 });
      this.playTone({ freq: 220, endFreq: 110, duration: 0.34, type: "sawtooth", gain: 0.1, delay: 0.2 });
    }
  }

  CuckooGame.AudioSystem = AudioSystem;
})();
