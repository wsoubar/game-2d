export type SoundKind = 'hit' | 'hurt' | 'swing' | 'special' | 'pickup' | 'win' | 'lose' | 'gate' | 'boss';

interface Tone {
  frequency: number;
  endFrequency?: number;
  duration: number;
  delay?: number;
  volume?: number;
  type?: OscillatorType;
}

/** Original synthesized effects. Audio starts only after an explicit user gesture. */
export class AudioSystem {
  public muted: boolean;
  private context?: AudioContext;
  private master?: GainNode;
  private voices = new Set<OscillatorNode>();
  private destroyed = false;

  constructor(muted = false) { this.muted = muted; }

  async unlock(): Promise<void> {
    if (this.destroyed) return;
    try {
      if (!this.context) {
        if (typeof AudioContext === 'undefined') return;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : 0.22;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') await this.context.resume();
    } catch {
      // Browsers without audio permission can still run the complete game.
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(muted ? 0 : 0.22, now, 0.015);
  }

  play(kind: SoundKind): void {
    if (this.destroyed || this.muted || this.context?.state !== 'running') return;
    const sounds: Record<SoundKind, Tone[]> = {
      swing: [{ frequency: 360, endFrequency: 95, duration: 0.075, volume: 0.13, type: 'triangle' }],
      hit: [{ frequency: 145, endFrequency: 42, duration: 0.10, volume: 0.32, type: 'square' }, { frequency: 660, endFrequency: 120, duration: 0.045, volume: 0.12 }],
      hurt: [{ frequency: 190, endFrequency: 58, duration: 0.19, volume: 0.28, type: 'sawtooth' }],
      special: [{ frequency: 95, endFrequency: 620, duration: 0.24, volume: 0.24, type: 'triangle' }, { frequency: 880, endFrequency: 110, delay: 0.10, duration: 0.28, volume: 0.19 }],
      pickup: [{ frequency: 660, duration: 0.09, volume: 0.27 }, { frequency: 990, delay: 0.07, duration: 0.15, volume: 0.24 }],
      gate: [{ frequency: 440, duration: 0.11 }, { frequency: 660, delay: 0.10, duration: 0.18 }],
      win: [{ frequency: 440, duration: 0.17 }, { frequency: 554, delay: 0.14, duration: 0.17 }, { frequency: 659, delay: 0.28, duration: 0.17 }, { frequency: 880, delay: 0.42, duration: 0.32 }],
      lose: [{ frequency: 330, duration: 0.20, type: 'triangle' }, { frequency: 247, delay: 0.18, duration: 0.20, type: 'triangle' }, { frequency: 165, delay: 0.36, duration: 0.35, type: 'triangle' }],
      boss: [{ frequency: 90, endFrequency: 55, duration: 0.38, type: 'sawtooth', volume: 0.25 }, { frequency: 110, endFrequency: 55, delay: 0.32, duration: 0.42, type: 'triangle', volume: 0.3 }],
    };
    for (const tone of sounds[kind]) this.tone(tone);
  }

  private tone(tone: Tone): void {
    const context = this.context;
    if (!context || !this.master || this.voices.size >= 16) return;
    try {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const start = context.currentTime + (tone.delay ?? 0);
      const end = start + tone.duration;
      oscillator.type = tone.type ?? 'sine';
      oscillator.frequency.setValueAtTime(tone.frequency, start);
      if (tone.endFrequency) oscillator.frequency.exponentialRampToValueAtTime(tone.endFrequency, end);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(tone.volume ?? 0.22, start + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      this.voices.add(oscillator);
      oscillator.onended = () => { this.voices.delete(oscillator); oscillator.disconnect(); envelope.disconnect(); };
      oscillator.start(start);
      oscillator.stop(end + 0.01);
    } catch {
      // Audio resources can disappear when a mobile browser suspends the page.
    }
  }

  destroy(): void {
    this.destroyed = true;
    for (const oscillator of this.voices) { try { oscillator.stop(); } catch { /* Already stopped. */ } }
    this.voices.clear();
    this.master?.disconnect();
    void this.context?.close().catch(() => {});
    this.context = undefined;
    this.master = undefined;
  }
}
