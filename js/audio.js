/* =========================================================
   PROCEDURAL WEB AUDIO ENGINE (Zero external audio files)
   ========================================================= */
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.initialized = false;
        this.engineOsc = null;
        this.engineSub = null;
        this.engineGain = null;
        this.lastHitTime = 0;
    }

    init() {
        if (this.initialized) {
            if (this.ctx && this.ctx.state === "suspended" && this.enabled) {
                this.ctx.resume().catch(() => {});
            }
            return;
        }
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();

            // Deep Twin-Turbo V8 Supercar purr & rev
            this.engineGain = this.ctx.createGain();
            this.engineGain.gain.value = 0.0;

            const filter = this.ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 340;
            this.engineFilter = filter;

            this.engineOsc = this.ctx.createOscillator();
            this.engineOsc.type = "sawtooth";
            this.engineOsc.frequency.value = 52;

            this.engineSub = this.ctx.createOscillator();
            this.engineSub.type = "triangle";
            this.engineSub.frequency.value = 104;

            this.engineOsc.connect(filter);
            this.engineSub.connect(filter);
            filter.connect(this.engineGain);
            this.engineGain.connect(this.ctx.destination);

            this.engineOsc.start();
            this.engineSub.start();
            this.initialized = true;
        } catch (e) {
            this.enabled = false;
        }
    }

    setEnabled(flag) {
        this.enabled = flag;
        if (!this.ctx) return;
        if (flag) {
            this.ctx.resume().catch(() => {});
        } else if (this.engineGain) {
            this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
        }
    }

    updateEngine(speedRatio, isBoosting) {
        if (!this.initialized || !this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        const absSpeed = Math.min(1.6, Math.abs(speedRatio));
        const baseFreq = 46 + absSpeed * 92 + (isBoosting ? 42 : 0);
        this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
        this.engineSub.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.05);
        if (this.engineFilter) {
            this.engineFilter.frequency.setTargetAtTime(240 + absSpeed * 420 + (isBoosting ? 280 : 0), now, 0.06);
        }
        const vol = absSpeed > 0.03 ? (0.015 + absSpeed * 0.024 + (isBoosting ? 0.012 : 0)) : 0.0045;
        this.engineGain.gain.setTargetAtTime(vol, now, 0.07);
    }

    playHorn() {
        this.init();
        if (!this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const beep = (start, dur, freq1, freq2) => {
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.001, start);
            g.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, start + dur);
            g.connect(this.ctx.destination);

            [freq1, freq2].forEach(f => {
                const o = this.ctx.createOscillator();
                o.type = "sawtooth";
                o.frequency.setValueAtTime(f, start);
                const lp = this.ctx.createBiquadFilter();
                lp.type = "lowpass";
                lp.frequency.value = 1200;
                o.connect(lp);
                lp.connect(g);
                o.start(start);
                o.stop(start + dur + 0.02);
            });
        };
        beep(now, 0.12, 415, 523);
        beep(now + 0.15, 0.18, 440, 554);
    }

    playHop() {
        this.init();
        if (!this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(160, now);
        o.frequency.exponentialRampToValueAtTime(420, now + 0.14);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(now);
        o.stop(now + 0.18);
    }

    playKnock(intensity = 0.6) {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        if (now - this.lastHitTime < 0.055) return;
        this.lastHitTime = now;

        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = "triangle";
        const pitch = 130 + Math.random() * 140;
        o.frequency.setValueAtTime(pitch, now);
        o.frequency.exponentialRampToValueAtTime(45, now + 0.09);
        const vol = Math.min(0.11, 0.03 + intensity * 0.07);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(now);
        o.stop(now + 0.11);
    }

    playChime(notes = [523.25, 659.25, 783.99]) {
        this.init();
        if (!this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        notes.forEach((freq, idx) => {
            const t = now + idx * 0.075;
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = "sine";
            o.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.001, t);
            g.gain.exponentialRampToValueAtTime(0.065, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
            o.connect(g);
            g.connect(this.ctx.destination);
            o.start(t);
            o.stop(t + 0.36);
        });
    }

    playOpen() {
        this.playChime([440, 587.33]);
    }

    playCelebrate() {
        this.playChime([523.25, 659.25, 783.99, 1046.5]);
    }
}

window.SoundEngine = SoundEngine;
