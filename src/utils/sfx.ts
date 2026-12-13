class SoundEngine {
  public enabled = true;
  private ctx: AudioContext | null = null;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    delay = 0,
    volume = 0.14
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

      gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration + 0.02);
    } catch {
      // Ignore browser audio restrictions
    }
  }

  public tap(): void {
    this.playTone(520, 'sine', 0.06, 0, 0.08);
  }

  public correct(): void {
    this.playTone(587.33, 'triangle', 0.14, 0, 0.16);
    this.playTone(880, 'triangle', 0.22, 0.08, 0.16);
  }

  public wrong(): void {
    this.playTone(190, 'sawtooth', 0.16, 0, 0.11);
    this.playTone(155, 'sawtooth', 0.2, 0.09, 0.11);
  }

  public fanfare(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
      this.playTone(n, 'triangle', 0.24, idx * 0.1, 0.16);
    });
  }
}

export const sfx = new SoundEngine();
