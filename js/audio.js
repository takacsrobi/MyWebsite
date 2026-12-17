/* =========================================================
   PROCEDURAL WEB AUDIO ENGINE — V8 TURBO, DRIFT SCREECH,
   BLOW-OFF VALVE, MATERIAL IMPACTS & SPEED CAMERA SHUTTER
   ========================================================= */
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.initialized = false;
        this.engineOsc = null;
        this.engineSub = null;
        this.turboOsc = null;
        this.engineGain = null;
        this.turboGain = null;
        this.screechGain = null;
        this.screechFilter = null;
        this.noiseBuffer = null;
        this.wasBoosting = false;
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

            // Shared white noise buffer for tire drift screech & turbo blow-off valve
            const len = this.ctx.sampleRate * 1.5;
            this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = this.noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

            // 1) Twin-Turbo 5.0L V8 Engine Core
            this.engineGain = this.ctx.createGain();
            this.engineGain.gain.value = 0.0;

            const filter = this.ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 340;
            this.engineFilter = filter;

            this.engineOsc = this.ctx.createOscillator();
            this.engineOsc.type = "sawtooth";
            this.engineOsc.frequency.value = 50;

            this.engineSub = this.ctx.createOscillator();
            this.engineSub.type = "triangle";
            this.engineSub.frequency.value = 100;

            this.engineOsc.connect(filter);
            this.engineSub.connect(filter);
            filter.connect(this.engineGain);
            this.engineGain.connect(this.ctx.destination);

            // 2) Subtle High-Pitch Turbocharger Spool Whine
            this.turboGain = this.ctx.createGain();
            this.turboGain.gain.value = 0.0;
            this.turboOsc = this.ctx.createOscillator();
            this.turboOsc.type = "sine";
            this.turboOsc.frequency.value = 1200;
            this.turboOsc.connect(this.turboGain);
            this.turboGain.connect(this.ctx.destination);

            // 3) Tire Drift Screech Noise Layer
            const screechSrc = this.ctx.createBufferSource();
            screechSrc.buffer = this.noiseBuffer;
            screechSrc.loop = true;
            this.screechFilter = this.ctx.createBiquadFilter();
            this.screechFilter.type = "bandpass";
            this.screechFilter.frequency.value = 1650;
            this.screechFilter.Q.value = 4.2;
            this.screechGain = this.ctx.createGain();
            this.screechGain.gain.value = 0.0;
            screechSrc.connect(this.screechFilter);
            this.screechFilter.connect(this.screechGain);
            this.screechGain.connect(this.ctx.destination);

            this.engineOsc.start();
            this.engineSub.start();
            this.turboOsc.start();
            screechSrc.start();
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
        } else {
            this.silenceEngine();
        }
    }

    silenceEngine() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.04);
        if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, now, 0.04);
        if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, now, 0.04);
        this.wasBoosting = false;
    }

    playBlowOffValve() {
        if (!this.initialized || !this.enabled || !this.ctx || !this.noiseBuffer) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(3200, now);
        bp.frequency.exponentialRampToValueAtTime(950, now + 0.16);
        bp.Q.value = 2.4;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
        src.connect(bp); bp.connect(g); g.connect(this.ctx.destination);
        src.start(now); src.stop(now + 0.18);
    }

    updateEngine(speedRatio, isBoosting, driftIntensity = 0) {
        if (!this.initialized || !this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        const absSpeed = Math.min(1.6, Math.abs(speedRatio));

        if (this.wasBoosting && !isBoosting && absSpeed > 0.45) {
            this.playBlowOffValve();
        }
        this.wasBoosting = isBoosting;

        const baseFreq = 44 + absSpeed * 96 + (isBoosting ? 46 : 0);
        this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.045);
        this.engineSub.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.045);
        if (this.engineFilter) {
            this.engineFilter.frequency.setTargetAtTime(240 + absSpeed * 460 + (isBoosting ? 340 : 0), now, 0.05);
        }
        const vol = absSpeed > 0.03 ? (0.015 + absSpeed * 0.024 + (isBoosting ? 0.014 : 0)) : 0.0042;
        this.engineGain.gain.setTargetAtTime(vol, now, 0.06);

        if (this.turboOsc && this.turboGain) {
            this.turboOsc.frequency.setTargetAtTime(1100 + absSpeed * 1200 + (isBoosting ? 850 : 0), now, 0.08);
            this.turboGain.gain.setTargetAtTime(isBoosting ? 0.009 : (absSpeed > 0.6 ? 0.003 : 0), now, 0.08);
        }
        if (this.screechGain && this.screechFilter) {
            const sc = Math.max(0, Math.min(1, driftIntensity));
            this.screechGain.gain.setTargetAtTime(sc * 0.028, now, 0.04);
            this.screechFilter.frequency.setTargetAtTime(1450 + sc * 520, now, 0.05);
        }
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
                lp.frequency.value = 1250;
                o.connect(lp); lp.connect(g);
                o.start(start); o.stop(start + dur + 0.02);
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
        o.frequency.exponentialRampToValueAtTime(430, now + 0.14);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(now); o.stop(now + 0.18);
    }

    playShutter() {
        this.init();
        if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = "highpass"; hp.frequency.value = 1800;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        src.connect(hp); hp.connect(g); g.connect(this.ctx.destination);
        src.start(now); src.stop(now + 0.07);
    }

    playKnock(intensity = 0.6, kind = "default") {
        if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        if (now - this.lastHitTime < 0.048) return;
        this.lastHitTime = now;

        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        let startF = 140 + Math.random() * 130, endF = 46, dur = 0.10;
        o.type = "triangle";

        if (kind === "pin") {
            o.type = "sine";
            startF = 580 + Math.random() * 240; endF = 240; dur = 0.12;
        } else if (kind === "brick" || kind === "crate") {
            o.type = "square";
            startF = 115 + Math.random() * 65; endF = 38; dur = 0.085;
        } else if (kind === "soccer" || kind === "ball") {
            o.type = "sine";
            startF = 190 + Math.random() * 60; endF = 85; dur = 0.13;
        }

        o.frequency.setValueAtTime(startF, now);
        o.frequency.exponentialRampToValueAtTime(endF, now + dur);
        const vol = Math.min(0.11, 0.028 + intensity * 0.072);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.01);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(now); o.stop(now + dur + 0.02);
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
            o.connect(g); g.connect(this.ctx.destination);
            o.start(t); o.stop(t + 0.36);
        });
    }

    playOpen() { this.playChime([440, 587.33]); }
    playCelebrate() { this.playChime([523.25, 659.25, 783.99, 1046.5]); }
}

window.SoundEngine = SoundEngine;
