/**
 * Zero-asset Web Audio synthesizer for dark ominous background ambience,
 * radio cues, ECG pulse beeps, and medical equipment interaction feedback.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private heliOsc: OscillatorNode | null = null;
  private heliGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private lfoOscs: OscillatorNode[] = [];
  private rumbleTimer: number | null = null;
  private ambienceActive = false;
  private enabled = true;
  private volume = 0.55;
  private lastEcgTime = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSettings(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.06
      );
    }
    if (this.enabled && this.ambienceActive && !this.windNode) {
      this.startAmbience();
    }
  }

  public startAmbience(): void {
    this.ambienceActive = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (!this.ambienceGain) {
      this.ambienceGain = ctx.createGain();
      this.ambienceGain.gain.value = 0.85;
      this.ambienceGain.connect(this.masterGain);
    }

    // 1. Eerie swirling low wind bed
    if (!this.windNode) {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.018 * white) / 1.018;
        lastOut = data[i];
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 220;
      windFilter.Q.value = 1.6;

      // Slow gust filter modulation
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.08;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 85;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);
      windLfo.start();
      this.lfoOscs.push(windLfo);

      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0.14;

      noise.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.ambienceGain);
      noise.start();
      this.windNode = noise;
    }

    // 2. Dark ominous sub-bass dread drone + tritone/minor-2nd tension cluster
    if (this.droneOscs.length === 0) {
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 135;
      droneFilter.Q.value = 2.2;

      const filterSweepLfo = ctx.createOscillator();
      filterSweepLfo.type = 'sine';
      filterSweepLfo.frequency.value = 0.055;
      const filterSweepGain = ctx.createGain();
      filterSweepGain.gain.value = 55;
      filterSweepLfo.connect(filterSweepGain);
      filterSweepGain.connect(droneFilter.frequency);
      filterSweepLfo.start();
      this.lfoOscs.push(filterSweepLfo);

      const droneBus = ctx.createGain();
      droneBus.gain.value = 0.19;
      droneFilter.connect(droneBus);
      droneBus.connect(this.ambienceGain);

      // Sub F1, slow beating F1, ominous tritone B1, eerie C2
      const voices: Array<{ type: OscillatorType; freq: number; gain: number }> = [
        { type: 'sine', freq: 43.65, gain: 0.42 },
        { type: 'triangle', freq: 44.08, gain: 0.28 },
        { type: 'sawtooth', freq: 61.74, gain: 0.16 }, // Tritone tension
        { type: 'sine', freq: 65.41, gain: 0.15 },     // Minor second rub against B1
      ];

      voices.forEach((v) => {
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.value = v.freq;
        const g = ctx.createGain();
        g.gain.value = v.gain;
        osc.connect(g);
        g.connect(droneFilter);
        osc.start();
        this.droneOscs.push(osc);
      });

      // Haunting high-dark tension pad (C3 + C#3 ghostly minor second shimmer)
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'bandpass';
      padFilter.frequency.value = 260;
      padFilter.Q.value = 1.4;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.045;

      const padBreathLfo = ctx.createOscillator();
      padBreathLfo.frequency.value = 0.09;
      const padBreathGain = ctx.createGain();
      padBreathGain.gain.value = 0.03;
      padBreathLfo.connect(padBreathGain);
      padBreathGain.connect(padGain.gain);
      padBreathLfo.start();
      this.lfoOscs.push(padBreathLfo);

      padFilter.connect(padGain);
      padGain.connect(this.ambienceGain);

      [130.81, 138.59, 185.0].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = 0.32;
        osc.connect(g);
        g.connect(padFilter);
        osc.start();
        this.droneOscs.push(osc);
      });
    }

    // 3. Distant helicopter / extraction rotor thrum
    if (!this.heliOsc) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 26;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 85;

      this.heliGain = ctx.createGain();
      this.heliGain.gain.value = 0.014;

      osc.connect(filter);
      filter.connect(this.heliGain);
      this.heliGain.connect(this.masterGain);
      osc.start();
      this.heliOsc = osc;
    }

    // 4. Periodic ominous deep sub-pulse swell every ~4.4s
    if (this.rumbleTimer === null && typeof window !== 'undefined') {
      this.rumbleTimer = window.setInterval(() => {
        this.playOminousSwell();
      }, 4400);
    }
  }

  private playOminousSwell(): void {
    if (!this.enabled || !this.ctx || !this.ambienceGain) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 1.6);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 1.95);
  }

  public updateHelicopterProximity(distanceMeters: number, active: boolean): void {
    if (!this.ctx || !this.heliGain) return;
    const target =
      !active || !this.enabled
        ? 0
        : Math.max(0.012, Math.min(0.14, 0.14 * Math.exp(-distanceMeters / 22)));
    this.heliGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  public playRadioBeep(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.setValueAtTime(1480, now + 0.055);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playEcgTick(nowSec: number, heartRate: number, spo2: number, active: boolean): void {
    if (!active || !this.enabled) return;
    const interval = 60 / Math.max(45, heartRate);
    if (nowSec - this.lastEcgTime < interval) return;
    this.lastEcgTime = nowSec;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620 + (spo2 - 80) * 14, now);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playEquipClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playSuccessChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.06, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.26);
    });
  }

  public playWarningBuzz(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.setValueAtTime(135, now + 0.11);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public dispose(): void {
    if (this.rumbleTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.rumbleTimer);
      this.rumbleTimer = null;
    }
    try {
      this.windNode?.stop();
      this.heliOsc?.stop();
      this.droneOscs.forEach((o) => o.stop());
      this.lfoOscs.forEach((o) => o.stop());
      this.ctx?.close();
    } catch {
      // Ignore audio cleanup errors
    }
    this.windNode = null;
    this.heliOsc = null;
    this.droneOscs = [];
    this.lfoOscs = [];
    this.ambienceGain = null;
    this.ctx = null;
  }
}
