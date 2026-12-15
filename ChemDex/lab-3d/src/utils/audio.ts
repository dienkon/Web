// Web Audio API Procedural Sound Synthesizer for Virtual Chemistry Lab
// 100% self-contained, no external audio files required
import { bubbleNaturalFrequencyHz, canRenderBubbleFrequency, type BubbleAcousticMedium } from '../science/bubbleAcoustics';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  private lastPlayedMs: Record<string, number> = {};
  private cachedPinkNoise: AudioBuffer | null = null;

  private canTrigger(channel: string, cooldownMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayedMs[channel] ?? -Infinity;
    if (now - prev < cooldownMs) return false;
    this.lastPlayedMs[channel] = now;
    return true;
  }

  private getPinkNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.cachedPinkNoise && this.cachedPinkNoise.sampleRate === this.ctx.sampleRate) {
      return this.cachedPinkNoise;
    }
    const durationSec = 2.0;
    const bufferSize = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
    }
    this.cachedPinkNoise = buffer;
    return buffer;
  }

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /** Pre-warm AudioContext & procedural noise buffer on first user gesture to eliminate audio stutter during pours/drops. */
  public warmup() {
    if (!this.enabled || this.cachedPinkNoise) return;
    try {
      this.initCtx();
      if (this.ctx) this.getPinkNoiseBuffer();
    } catch {
      // Ignore if blocked before gesture
    }
  }

  // Liquid pouring / water stream sound (zero-allocation cached buffer + smooth anti-spam cooldown)
  public playLiquidPour(durationSec: number = 1.2) {
    if (!this.enabled || !this.canTrigger('pour', 650)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const buffer = this.getPinkNoiseBuffer();
      if (!buffer) return;
      const clampedDuration = Math.max(0.25, Math.min(2.0, durationSec));
      const now = this.ctx.currentTime;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      // Resonant bandpass filter sweeping upward smoothly like a glass vessel filling
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(860, now);
      filter.frequency.exponentialRampToValueAtTime(1480, now + clampedDuration);
      filter.Q.value = 3.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.008, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.12);
      gain.gain.linearRampToValueAtTime(0.11, now + Math.max(0.16, clampedDuration - 0.18));
      gain.gain.linearRampToValueAtTime(0.001, now + clampedDuration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(now);
      noise.stop(now + clampedDuration + 0.02);
    } catch {
      // Ignore audio failure
    }
  }

  // Solid powder / crystal drop (gentle muffled taps)
  public playSolidDrop() {
    if (!this.enabled || !this.canTrigger('solid_drop', 140)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      for (let j = 0; j < 4; j++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime + j * 0.08 + Math.random() * 0.03;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320 + Math.random() * 120, t);
        osc.frequency.exponentialRampToValueAtTime(110, t + 0.06);

        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.07);
      }
    } catch {}
  }

  // Effervescent bubbling / fizzing reaction sound
  public playFizzBubble(durationSec: number = 2.0) {
    if (!this.enabled || !this.canTrigger('fizz', 520)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      // Burst of tiny randomized high-frequency pops
      const now = this.ctx.currentTime;
      const popCount = Math.min(36, Math.floor(durationSec * 18));

      for (let i = 0; i < popCount; i++) {
        const t = now + (i / popCount) * durationSec + (Math.random() * 0.05);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        const startFreq = 1400 + Math.random() * 1600;
        osc.frequency.setValueAtTime(startFreq, t);
        osc.frequency.exponentialRampToValueAtTime(startFreq + 500, t + 0.025);

        gain.gain.setValueAtTime(0.036, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.03);
      }
    } catch {}
  }

  // Glass clink / tap sound
  public playGlassClink() {
    if (!this.enabled || !this.canTrigger('clink', 95)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400, t);
      osc.frequency.exponentialRampToValueAtTime(1800, t + 0.35);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.36);
    } catch {}
  }

  // Stirring vortex sound
  public playStir() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.linearRampToValueAtTime(420, t + 0.4);
      osc.frequency.linearRampToValueAtTime(260, t + 0.8);

      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.86);
    } catch {}
  }

  // Critical hazard warning alarm
  public playWarningAlarm() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      [0, 0.25, 0.5].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, t + offset);
        osc.frequency.linearRampToValueAtTime(660, t + offset + 0.15);

        gain.gain.setValueAtTime(0.15, t + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t + offset);
        osc.stop(t + offset + 0.2);
      });
    } catch {}
  }

  // Droplet detachment & water plop sound
  public playDroplet() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(1200, t + 0.08);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.1);
    } catch {}
  }

  // Alcohol burner / Bunsen burner ignition click & warm ethanol whoosh
  public playBurnerIgnite() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      // 1. Flint striker click snap
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1450, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.045);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);

      // 2. Soft ethanol vapor ignition whoosh
      const dur = 0.28;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const p = i / bufSize;
        const env = Math.sin(Math.pow(p, 0.55) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, t + 0.02);
      bp.frequency.exponentialRampToValueAtTime(760, t + 0.14);
      bp.frequency.exponentialRampToValueAtTime(240, t + dur);
      bp.Q.value = 1.4;
      const wGain = this.ctx.createGain();
      wGain.gain.setValueAtTime(0.01, t + 0.02);
      wGain.gain.linearRampToValueAtTime(0.16, t + 0.08);
      wGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(bp);
      bp.connect(wGain);
      wGain.connect(this.ctx.destination);
      noise.start(t + 0.02);
      noise.stop(t + dur + 0.02);
    } catch {}
  }

  // Snuffer cap ceramic clack & soft flame extinguish puff
  public playBurnerSnuff() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      // Ceramic/glass cap clack
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.06);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.08);

      // Gentle extinguish puff
      const dur = 0.18;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.055)) * 0.25;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(650, t + 0.02);
      lp.frequency.exponentialRampToValueAtTime(180, t + dur);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.12, t + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(t + 0.02);
      noise.stop(t + dur + 0.02);
    } catch {}
  }

  // Roaring flame flare / fireball whoosh (flammable solvents, Mg flare, O2 boost)
  public playFlameFlare(intensity: number = 1.0) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const dur = Math.min(1.4, 0.55 + intensity * 0.32);
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.06 * white) / 1.06;
        const p = i / bufSize;
        const env = Math.sin(Math.pow(p, 0.45) * Math.PI);
        data[i] = lastOut * env * 2.4;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(220, t);
      bp.frequency.exponentialRampToValueAtTime(520 + intensity * 180, t + dur * 0.25);
      bp.frequency.exponentialRampToValueAtTime(160, t + dur);
      bp.Q.value = 1.2;

      const gain = this.ctx.createGain();
      const peak = Math.min(0.32, 0.14 + intensity * 0.09);
      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);
      noise.stop(t + dur);
    } catch {}
  }

  // Crisp pyrotechnic sparkler crackle (Fe filings, Mg ribbon, KMnO4, Al, Na/K)
  public playSparkCrackle(durationSec: number = 1.6, intensity: number = 1.0) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const count = Math.max(8, Math.min(48, Math.floor(durationSec * (14 + intensity * 10))));
      for (let i = 0; i < count; i++) {
        const t = now + Math.pow(Math.random(), 1.2) * durationSec;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i % 3 === 0 ? 'sawtooth' : 'triangle';
        const freq = 1800 + Math.random() * 3400;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.28, t + 0.018);

        const amp = Math.min(0.11, (0.035 + Math.random() * 0.05) * intensity);
        gain.gain.setValueAtTime(amp, t);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.022);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.025);
      }
    } catch {}
  }

  // Sharp steam sizzle when water or aqueous salt solutions strike the flame
  public playFlameSizzle(durationSec: number = 0.75) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const bufSize = Math.floor(this.ctx.sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * durationSec * 0.42)) * 0.35;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3200, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);
      noise.stop(t + durationSec);
    } catch {}
  }

  // Reduced spherical gas resonance with an illustrative burst envelope.
  public playMinnaertBubble(radius_mm: number = 2.5, isBurst: boolean = true, volume: number = 0.16,
    medium: BubbleAcousticMedium = {}) {
    const f0 = bubbleNaturalFrequencyHz(radius_mm * 0.001, medium);
    if (!this.enabled || !Number.isFinite(f0) || !Number.isFinite(volume) || volume <= 0) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      if (!canRenderBubbleFrequency(f0, this.ctx.sampleRate)) return;
      volume = Math.min(1, volume);

      // 1. Film rupture high-frequency micro-click (0 - 1.5ms)
      if (isBurst && canRenderBubbleFrequency(f0 * 3.5, this.ctx.sampleRate)) {
        const clickOsc = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(f0 * 2.2, t);
        clickOsc.frequency.exponentialRampToValueAtTime(f0 * 3.5, t + 0.003);

        clickGain.gain.setValueAtTime(volume * 0.7, t);
        clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.004);

        clickOsc.connect(clickGain);
        clickGain.connect(this.ctx.destination);
        clickOsc.start(t);
        clickOsc.stop(t + 0.005);
      }

      // Constant linear natural frequency. An arbitrary chirp would imply
      // radius evolution which this acoustic envelope does not resolve.
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t);

      // Illustrative envelope; this is not a computed physical damping/Q.
      const durationSec = Math.max(0.02, Math.min(0.09, 14.0 / f0));
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + durationSec + 0.005);
    } catch {}
  }

  // Crisp crackling micro-explosion / spark snap ("nổ xẹt xẹt") for stoichiometric H2 + O2 pockets
  public playHydrogenCracklingPop(intensity: number = 0.85) {
    if (!this.enabled || !this.canTrigger('h2_crackle', 120)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const level = Math.max(0.15, Math.min(1.2, intensity));

      // 1. Sharp miniature "pop" pressure snap (2H2 + O2 micro-detonation)
      const popOsc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();
      popOsc.type = 'triangle';
      popOsc.frequency.setValueAtTime(240 + Math.random() * 140, t);
      popOsc.frequency.exponentialRampToValueAtTime(52, t + 0.055);
      popGain.gain.setValueAtTime(0.26 * level, t);
      popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      popOsc.connect(popGain);
      popGain.connect(this.ctx.destination);
      popOsc.start(t);
      popOsc.stop(t + 0.07);

      // 2. Crisp electric-like spark crackle ("xẹt xẹt") — 2 to 3 rapid high-passed transients
      const crackles = 2 + (Math.random() > 0.45 ? 1 : 0);
      for (let c = 0; c < crackles; c++) {
        const offset = t + c * (0.018 + Math.random() * 0.022);
        const dur = 0.028 + Math.random() * 0.018;
        const size = Math.max(128, Math.floor(this.ctx.sampleRate * dur));
        const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < size; i++) {
          const env = Math.pow(1 - i / size, 2.2);
          data[i] = (Math.random() * 2 - 1) * env * 0.7;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2600 + Math.random() * 2200, offset);
        bp.Q.setValueAtTime(2.2, offset);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.28 * level, offset);
        g.gain.exponentialRampToValueAtTime(0.001, offset + dur);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.ctx.destination);
        src.start(offset);
      }
    } catch {
      // Audio context not permitted yet
    }
  }

  // Realistic skittering sodium metal sizzling hiss with random hydrogen pops
  public playSodiumSizzlePop(durationSec: number = 0.4, popProbability: number = 0.65) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      // High-frequency turbulent hiss
      const bufferSize = Math.floor(this.ctx.sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3400 + Math.random() * 800, t);
      filter.Q.value = 2.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(t);
      noise.stop(t + durationSec);

      // Stochastic hydrogen bubble pop
      if (Math.random() < popProbability) {
        this.playMinnaertBubble(1.2 + Math.random() * 1.6, true, 0.14);
      }
    } catch {}
  }

  // Explosive pop or miniature chemical detonation
  public playPop() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      // Sharp impulse thump
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.15);
    } catch {}
  }

  // Success chime for experiment completion
  public playSuccess() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + idx * 0.1);
        gain.gain.setValueAtTime(0.12, t + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.1 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(t + idx * 0.1);
        osc.stop(t + idx * 0.1 + 0.36);
      });
    } catch {}
  }

  // Convective nucleate boiling sound (low-frequency thermal rumble + stochastic vapor bubble bursts)
  public playBoil(durationSec: number = 2.0, intensity: number = 1.0) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      // 1. Low rumbling convection noise (140-280Hz)
      const bufferSize = Math.floor(this.ctx.sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.3;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(180 + intensity * 120, t);
      filter.Q.value = 1.8;

      const gain = this.ctx.createGain();
      const vol = Math.min(0.2, 0.08 * intensity);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);
      noise.stop(t + durationSec);

      // 2. Intermittent hollow steam bubble bursts ("bóp bóp như thiệt")
      const burstCount = Math.floor(durationSec * (5 + intensity * 8));
      for (let i = 0; i < burstCount; i++) {
        const popTime = t + (i / burstCount) * durationSec + (Math.random() * 0.08 - 0.04);
        if (popTime < t || popTime >= t + durationSec) continue;
        const radiusMm = 2.0 + Math.random() * 5.0 * intensity;
        this.playMinnaertBubble(radiusMm, true, Math.min(0.22, 0.06 + intensity * 0.08));
      }
    } catch {}
  }

  // Glass vessel shatter / explosion crash
  public playGlassShatter() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // 1. Initial explosive crack
      const noiseBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.6), this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.08));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const hpFilter = this.ctx.createBiquadFilter();
      hpFilter.type = 'highpass';
      hpFilter.frequency.setValueAtTime(1200, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      noise.connect(hpFilter);
      hpFilter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);

      // 2. High-frequency glass shard tinkles
      const freqs = [2800, 3400, 4200, 5100, 6300];
      freqs.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const oscGain = this.ctx!.createGain();
        const startTime = t + 0.02 + idx * 0.035 + Math.random() * 0.02;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + (Math.random() * 200 - 100), startTime);
        oscGain.gain.setValueAtTime(0.12 / (idx + 1), startTime);
        oscGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);
        osc.connect(oscGain);
        oscGain.connect(this.ctx!.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.36);
      });
    } catch {}
  }

  // Pestle grinding rough friction in porcelain mortar
  public playPestleGrind(durationSec: number = 0.5) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin((i / bufferSize) * Math.PI * 6));
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(650, t);
      bp.frequency.linearRampToValueAtTime(1100, t + durationSec);
      bp.Q.value = 2.5;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + durationSec);
      source.connect(bp);
      bp.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(t);
    } catch {}
  }

  // Boiling bumping surge: sudden explosive vapor expansion & splashing
  public playBumpingSurge() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // Heavy low frequency thump
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.25);
      oscGain.gain.setValueAtTime(0.28, t);
      oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);

      // Splash droplet spray
      this.playLiquidPour(0.35);
      this.playMinnaertBubble(7.5, true, 0.25);
    } catch {}
  }

  // Violent chemical or glassware explosion
  public playExplosion() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // 1. Deep sub-bass concussive blast
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.45);
      oscGain.gain.setValueAtTime(0.45, t);
      oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);

      // 2. High-energy explosive noise burst
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.12));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3800, t);
      lp.frequency.exponentialRampToValueAtTime(250, t + 0.55);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.4, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);

      noise.connect(lp);
      lp.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(t);
    } catch {}
  }

  // Lab bench sponge / towel wipe sound (frictional squeak & swipe)
  public playSpongeWipe() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const duration = 0.28;

      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const progress = i / bufferSize;
        const env = Math.sin(progress * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.25;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1200, t);
      bp.frequency.exponentialRampToValueAtTime(2200, t + duration * 0.5);
      bp.frequency.exponentialRampToValueAtTime(800, t + duration);
      bp.Q.value = 3.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.08);
      gain.gain.linearRampToValueAtTime(0.001, t + duration);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(t);
    } catch {}
  }

  // Gentle acoustic feedback for micro-spill / small drip (~0.1 - 2.0 mL)
  public playMinorDropletDrip() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(750, t);
      osc.frequency.exponentialRampToValueAtTime(1450, t + 0.05);

      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.06);
    } catch {}
  }

  // Steady cascading fluid trickle for moderate overflow (~2.0 - 12.0 mL)
  public playModerateOverflow() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const durationSec = 0.55;
      const buffer = this.getPinkNoiseBuffer();
      if (!buffer) return;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(1350, this.ctx.currentTime + durationSec);
      filter.Q.value = 3.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.09, this.ctx.currentTime + 0.06);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + durationSec);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start();
      noise.stop(this.ctx.currentTime + durationSec);

      // Delicate bubble detachment pop
      this.playMinnaertBubble(2.2, true, 0.08);
    } catch {}
  }

  // Energetic rushing fluid surge & splatter for massive overflow (> 12.0 - 50+ mL)
  public playSurgeRushSplatter(volume_ml: number = 25) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const t = this.ctx.currentTime;
      const durationSec = Math.min(1.4, 0.6 + Math.min(1.0, (volume_ml - 12) / 38) * 0.6);

      // 1. Turbulent rushing waterfall roar (reuses cached pink noise buffer)
      const buffer = this.getPinkNoiseBuffer();
      if (!buffer) return;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2600, t);
      lp.frequency.linearRampToValueAtTime(1200, t + durationSec);
      lp.Q.value = 1.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.02, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);

      noise.connect(lp);
      lp.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(t);
      noise.stop(t + durationSec);

      // 2. Heavy fluid impact thud
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      oscGain.gain.setValueAtTime(0.18, t);
      oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);

      // 3. Energetic droplet splatter satellites
      this.playMinnaertBubble(5.5, true, 0.16);
    } catch {}
  }

  // Realistic overflow sound dispatcher based on volume
  public playOverflow(volume_ml: number = 5) {
    if (volume_ml <= 2.0) {
      this.playMinorDropletDrip();
    } else if (volume_ml <= 12.0) {
      this.playModerateOverflow();
    } else {
      this.playSurgeRushSplatter(volume_ml);
    }
  }

  // Crisp water-surface plunge when a solid chunk or drop enters liquid
  public playLiquidPlunge(intensity: number = 0.5) {
    if (!this.enabled || !this.canTrigger('plunge', 85)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const amp = Math.max(0.03, Math.min(0.16, 0.05 + intensity * 0.08));

      // Upward cavity collapse chirp (Minnaert splash plop)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f0 = 320 + Math.random() * 140;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f0 * 2.25, t + 0.065);
      gain.gain.setValueAtTime(amp, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    } catch {}
  }

  // Distinct per-substance effervescence texture (fine H2, fierce Mg hiss, frothy CO2, hot O2, acid hiss, SO2 simmer, fierce C2H2/Cl2, gentle fermentation)
  public playEffervescence(
    style:
      | 'fine_h2'
      | 'vigorous_mg'
      | 'co2_foam'
      | 'o2_catalytic'
      | 'acid_dilution_hiss'
      | 'so2_simmer'
      | 'acetylene_fierce'
      | 'fermentation_gentle',
    durationSec: number = 1.6,
  ) {
    if (!this.enabled || !this.canTrigger(`eff_${style}`, 620)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = Math.max(0.4, Math.min(2.0, durationSec));
      const buffer = this.getPinkNoiseBuffer();

      const hasHiss =
        style === 'vigorous_mg' ||
        style === 'o2_catalytic' ||
        style === 'acid_dilution_hiss' ||
        style === 'so2_simmer' ||
        style === 'acetylene_fierce';

      if (buffer && hasHiss) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        const startHz =
          style === 'acid_dilution_hiss'
            ? 3200
            : style === 'acetylene_fierce'
              ? 2800
              : style === 'vigorous_mg'
                ? 2400
                : style === 'so2_simmer'
                  ? 980
                  : 1550;
        const endHz =
          style === 'acid_dilution_hiss'
            ? 1900
            : style === 'so2_simmer'
              ? 680
              : 1100;
        filter.frequency.setValueAtTime(startHz, now);
        filter.frequency.exponentialRampToValueAtTime(endHz, now + dur);
        filter.Q.value = style === 'acid_dilution_hiss' ? 2.2 : style === 'so2_simmer' ? 2.6 : 1.6;

        const gain = this.ctx.createGain();
        const peak =
          style === 'acetylene_fierce'
            ? 0.17
            : style === 'o2_catalytic'
              ? 0.16
              : style === 'vigorous_mg'
                ? 0.14
                : style === 'so2_simmer'
                  ? 0.09
                  : 0.12;
        gain.gain.setValueAtTime(0.005, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + dur + 0.02);
      }

      // Micro-bubble sparkle layer calibrated per gas density & bubble radius
      const count =
        style === 'acetylene_fierce'
          ? 30
          : style === 'vigorous_mg'
            ? 28
            : style === 'co2_foam'
              ? 24
              : style === 'fine_h2'
                ? 20
                : style === 'fermentation_gentle'
                  ? 10
                  : style === 'so2_simmer'
                    ? 14
                    : 16;
      const freqBase =
        style === 'fermentation_gentle'
          ? 2600
          : style === 'fine_h2'
            ? 2100
            : style === 'so2_simmer'
              ? 760
              : style === 'co2_foam'
                ? 980
                : style === 'o2_catalytic'
                  ? 1300
                  : 1750;
      const freqSpan =
        style === 'fermentation_gentle'
          ? 1200
          : style === 'fine_h2'
            ? 1700
            : style === 'so2_simmer'
              ? 520
              : style === 'co2_foam'
                ? 850
                : 1200;
      for (let i = 0; i < count; i++) {
        const t = now + (i / count) * dur + Math.random() * 0.04;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const f = freqBase + Math.random() * freqSpan;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.32, t + 0.022);
        const popGain = style === 'fermentation_gentle' ? 0.018 : style === 'co2_foam' ? 0.042 : 0.03;
        gain.gain.setValueAtTime(popGain, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.024);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.028);
      }
    } catch {}
  }

  // Delicate crystalline vitreous shimmer for crystal rain, silver tree & Tollens mirror
  public playCrystallineChime() {
    if (!this.enabled || !this.canTrigger('crystal_chime', 580)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [1568, 2349, 3136];
      for (let i = 0; i < freqs.length; i++) {
        const t = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i] * (0.98 + Math.random() * 0.04), t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.022 / (i + 1), t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0004, t + 0.36);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      }
    } catch {}
  }

  // Subtle silky fluid shimmer when precipitate cloud or coordination complex blooms
  public playPrecipitateBloom(isComplex: boolean = false) {
    if (!this.enabled || !this.canTrigger('precip_bloom', 450)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isComplex ? 520 : 420, t);
      osc.frequency.exponentialRampToValueAtTime(isComplex ? 780 : 320, t + 0.22);
      gain.gain.setValueAtTime(0.003, t);
      gain.gain.linearRampToValueAtTime(0.035, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    } catch {}
  }

  // Soft waxy shear + ceramic tile touch when slicing soft alkali/lead metals with a scalpel
  public playScalpelCut() {
    if (!this.enabled || !this.canTrigger('scalpel_cut', 160)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // 1. Filtered shear noise (soft metallic/wax slice)
      const dur = 0.14;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const p = i / bufSize;
        data[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * 0.4;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, t);
      bp.frequency.exponentialRampToValueAtTime(650, t + dur);
      bp.Q.value = 2.4;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.14, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(t);
      noise.stop(t + dur);

      // 2. Subtle crisp ceramic tile click as blade completes slice
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2100, t + 0.085);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.13);
      gain.gain.setValueAtTime(0.065, t + 0.085);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + 0.085);
      osc.stop(t + 0.15);
    } catch {}
  }

  // Ductile metallic flex & subtle spring twang when bending Cu/Mg/Fe/Al/Zn wire or ribbon
  public playMetalBend() {
    if (!this.enabled || !this.canTrigger('metal_bend', 150)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(410, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.16);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    } catch {}
  }

  // Crisp brittle crystal fracture snap (S, I2, CaCO3, hydrate crystals)
  public playCrystalCleave() {
    if (!this.enabled || !this.canTrigger('crystal_cleave', 160)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2800, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.045);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    } catch {}
  }

  // Brass valve click + brief pressurized gas hiss when opening/closing a 3D gas tube valve
  public playGasValveToggle(open: boolean = true) {
    if (!this.enabled || !this.canTrigger('gas_valve', 140)) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(open ? 680 : 540, t);
      osc.frequency.exponentialRampToValueAtTime(open ? 1120 : 340, t + 0.055);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.07);

      if (open) {
        const dur = 0.22;
        const bufSize = Math.floor(this.ctx.sampleRate * dur);
        const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.09)) * 0.35;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2400, t + 0.02);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.09, t + 0.02);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        noise.connect(hp);
        hp.connect(nGain);
        nGain.connect(this.ctx.destination);
        noise.start(t + 0.02);
        noise.stop(t + dur + 0.02);
      }
    } catch {}
  }

  // Convenient aliases
  public playPour(durationSec: number = 1.2) { this.playLiquidPour(durationSec); }
  public playPowder() { this.playSolidDrop(); }
  public playFizz(durationSec: number = 2.0) { this.playFizzBubble(durationSec); }
  public playAlarm() { this.playWarningAlarm(); }
  public playTap() { this.playGlassClink(); }
  public playDrop() { this.playDroplet(); }
  public playIgnite() { this.playBurnerIgnite(); }
  public playBoilBubble() { this.playMinnaertBubble(3.5, true, 0.15); }
  public playShatter() { this.playGlassShatter(); }
  public playGrind() { this.playPestleGrind(); }
  public playBumping() { this.playBumpingSurge(); }
  public playWipe() { this.playSpongeWipe(); }
}

export const labSound = new SoundEngine();

