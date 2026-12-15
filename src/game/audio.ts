/**
 * Procedural WebAudio sound: dice clacks, weapon hits, heals, UI clicks,
 * a low cave drone. Sound starts after the first click or key press (as
 * browsers require) and the on/off choice is remembered between visits.
 * Press M or use the top-bar button to toggle.
 */

type Weapon = 'slash' | 'bolt' | 'arrow' | 'hammer' | 'club';

const MUTE_KEY = 'forsaken-cathedral-muted';

class AudioMan {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientStarted = false;
  private dripTimer: number | undefined;
  muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';

  /** Create/resume the context; call from the first user gesture. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      this.startAmbient();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
  }

  toggle(): boolean {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  private get ready(): boolean {
    return !!this.ctx && !!this.master && !this.muted;
  }

  private noiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private burst(opts: { at?: number; dur: number; freq: number; q?: number; gain: number; type?: BiquadFilterType }): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + (opts.at ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(opts.dur + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = opts.type ?? 'bandpass';
    filter.frequency.value = opts.freq;
    filter.Q.value = opts.q ?? 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.gain, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + opts.dur);
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(t);
    src.stop(t + opts.dur + 0.05);
  }

  private tone(opts: {
    at?: number;
    dur: number;
    from: number;
    to?: number;
    type?: OscillatorType;
    gain: number;
  }): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + (opts.at ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.from, t);
    if (opts.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + opts.dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.gain, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + opts.dur);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + opts.dur + 0.02);
  }

  // --- interface sounds ---------------------------------------------------

  click(): void {
    this.burst({ dur: 0.07, freq: 2200, gain: 0.12, type: 'highpass' });
    this.tone({ dur: 0.07, from: 880, to: 660, gain: 0.05 });
  }

  cardPlace(): void {
    this.burst({ dur: 0.1, freq: 1400, gain: 0.18 });
    this.tone({ at: 0.03, dur: 0.12, from: 520, to: 380, type: 'triangle', gain: 0.08 });
  }

  lock(): void {
    this.tone({ dur: 0.22, from: 196, type: 'triangle', gain: 0.16 });
    this.tone({ at: 0.02, dur: 0.3, from: 98, gain: 0.12 });
    this.burst({ dur: 0.12, freq: 900, gain: 0.1 });
  }

  roll(): void {
    for (let i = 0; i < 5; i++) this.clack(i * 0.09);
  }

  /** One stone-die clack; pitch varies so a handful of dice sounds human. */
  clack(at = 0): void {
    this.burst({ at, dur: 0.06, freq: 2600 + Math.random() * 1600, q: 6, gain: 0.22 });
    this.tone({ at, dur: 0.06, from: 2400 + Math.random() * 900, to: 1500, gain: 0.05 });
  }

  // --- combat sounds --------------------------------------------------------

  swing(weapon: Weapon): void {
    switch (weapon) {
      case 'slash':
        this.burst({ dur: 0.16, freq: 3200, q: 2, gain: 0.14, type: 'bandpass' });
        break;
      case 'bolt':
        this.tone({ dur: 0.25, from: 1400, to: 2400, type: 'sawtooth', gain: 0.05 });
        break;
      case 'arrow':
        this.burst({ dur: 0.1, freq: 4200, gain: 0.12, type: 'highpass' });
        break;
      case 'hammer':
        this.tone({ dur: 0.2, from: 300, to: 140, type: 'triangle', gain: 0.12 });
        break;
      case 'club':
        this.tone({ dur: 0.3, from: 160, to: 60, type: 'triangle', gain: 0.18 });
        this.burst({ dur: 0.2, freq: 500, gain: 0.1, type: 'lowpass' });
        break;
    }
  }

  hit(weapon: Weapon, blocked: boolean): void {
    if (blocked) {
      this.tone({ dur: 0.14, from: 740, to: 520, type: 'square', gain: 0.06 });
      this.burst({ dur: 0.1, freq: 1800, gain: 0.14 });
      return;
    }
    this.burst({ dur: 0.16, freq: 900, gain: 0.26, type: 'lowpass' });
    this.tone({ dur: 0.18, from: 180, to: 70, gain: 0.2 });
    if (weapon === 'bolt') this.tone({ dur: 0.2, from: 1200, to: 300, type: 'sawtooth', gain: 0.07 });
    if (weapon === 'hammer' || weapon === 'club') this.tone({ dur: 0.3, from: 90, to: 45, gain: 0.28 });
  }

  guard(): void {
    this.tone({ dur: 0.3, from: 392, to: 587, type: 'triangle', gain: 0.09 });
    this.burst({ dur: 0.14, freq: 2400, gain: 0.08, type: 'highpass' });
  }

  heal(): void {
    [523, 659, 784].forEach((f, i) => this.tone({ at: i * 0.09, dur: 0.35, from: f, type: 'triangle', gain: 0.07 }));
  }

  judgment(): void {
    this.tone({ dur: 0.6, from: 1318, to: 2637, type: 'triangle', gain: 0.1 });
    this.burst({ dur: 0.4, freq: 3600, gain: 0.12, type: 'highpass' });
    this.tone({ at: 0.12, dur: 0.5, from: 90, to: 50, gain: 0.22 });
  }

  victory(): void {
    [392, 523, 659, 784].forEach((f, i) => this.tone({ at: i * 0.13, dur: 0.6, from: f, type: 'triangle', gain: 0.1 }));
  }

  defeat(): void {
    [330, 262, 196, 131].forEach((f, i) => this.tone({ at: i * 0.16, dur: 0.7, from: f, type: 'triangle', gain: 0.1 }));
  }

  // --- cave ambience --------------------------------------------------------

  private startAmbient(): void {
    if (this.ambientStarted || !this.ctx || !this.master) return;
    this.ambientStarted = true;
    const ctx = this.ctx;
    // Low airy room tone: looped filtered noise, very quiet, slow swell.
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
    const drip = () => {
      this.dripTimer = window.setTimeout(() => {
        if (this.ready && Math.random() < 0.75) {
          this.tone({ dur: 0.09, from: 1900, to: 900, gain: 0.03 });
        }
        drip();
      }, 2500 + Math.random() * 5000);
    };
    drip();
    void this.dripTimer;
  }
}

export const audio = new AudioMan();
