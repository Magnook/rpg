class TacticalAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, cutoffHz: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  public unlock(): void {
    this.ensureContext();
  }

  public strike(): void {
    this.playNoiseBurst(0.11, 1400, 0.08);
    this.playTone(210, 75, 0.14, 'triangle', 0.09);
    this.playTone(540, 290, 0.12, 'sine', 0.045, 0.02);
  }

  public taunt(): void {
    this.playTone(130, 175, 0.28, 'sawtooth', 0.055);
    this.playTone(260, 220, 0.34, 'triangle', 0.055, 0.05);
  }

  public chains(): void {
    this.playTone(720, 380, 0.12, 'square', 0.03);
    this.playTone(960, 520, 0.14, 'square', 0.025, 0.06);
    this.playTone(190, 110, 0.2, 'sawtooth', 0.035, 0.04);
  }

  public aegis(): void {
    this.playTone(260, 520, 0.24, 'sine', 0.07);
    this.playTone(390, 780, 0.28, 'triangle', 0.045, 0.04);
  }

  public seismic(): void {
    this.playNoiseBurst(0.32, 420, 0.18);
    this.playTone(140, 38, 0.42, 'sawtooth', 0.12);
    this.playTone(340, 110, 0.28, 'triangle', 0.06, 0.03);
  }

  public vow(): void {
    this.playTone(330, 495, 0.24, 'sine', 0.065);
    this.playTone(495, 660, 0.3, 'triangle', 0.045, 0.08);
  }

  public thorns(): void {
    this.playTone(185, 420, 0.16, 'sawtooth', 0.05);
    this.playTone(580, 240, 0.26, 'triangle', 0.05, 0.06);
  }

  public reflect(): void {
    this.playTone(480, 210, 0.11, 'sawtooth', 0.04);
  }

  public heal(): void {
    this.playTone(523.25, 659.25, 0.22, 'sine', 0.045);
    this.playTone(659.25, 783.99, 0.25, 'sine', 0.035, 0.06);
  }

  public bossMelee(): void {
    this.playNoiseBurst(0.14, 650, 0.11);
    this.playTone(105, 48, 0.18, 'square', 0.055);
  }

  public telegraphStart(): void {
    this.playTone(220, 180, 0.2, 'triangle', 0.045);
    this.playTone(330, 260, 0.18, 'sine', 0.03, 0.18);
  }

  public telegraphBoom(): void {
    this.playNoiseBurst(0.38, 360, 0.2);
    this.playTone(115, 32, 0.45, 'sawtooth', 0.13);
  }

  public denied(): void {
    this.playTone(165, 130, 0.09, 'square', 0.035);
    this.playTone(130, 105, 0.11, 'square', 0.03, 0.07);
  }

  public interrupt(): void {
    this.playTone(440, 880, 0.12, 'triangle', 0.07);
    this.playTone(660, 990, 0.16, 'sine', 0.05, 0.05);
  }

  public buildSwitch(): void {
    this.playTone(320, 480, 0.12, 'sine', 0.05);
  }

  public victory(): void {
    this.playTone(261.63, 261.63, 0.25, 'triangle', 0.06, 0);
    this.playTone(329.63, 329.63, 0.25, 'triangle', 0.06, 0.12);
    this.playTone(392.0, 392.0, 0.35, 'triangle', 0.07, 0.24);
    this.playTone(523.25, 523.25, 0.55, 'sine', 0.07, 0.38);
  }

  public defeat(): void {
    this.playTone(220, 196, 0.3, 'sawtooth', 0.05, 0);
    this.playTone(185, 146, 0.35, 'sawtooth', 0.05, 0.2);
    this.playTone(130, 92, 0.55, 'triangle', 0.07, 0.42);
  }

  public smoke(): void {
    this.playNoiseBurst(0.32, 900, 0.11);
    this.playTone(280, 120, 0.28, 'sine', 0.04);
  }

  public poison(): void {
    this.playTone(420, 680, 0.12, 'triangle', 0.045);
    this.playTone(620, 310, 0.16, 'sine', 0.035, 0.07);
  }

  public vanish(): void {
    this.playNoiseBurst(0.2, 1800, 0.05);
    this.playTone(540, 190, 0.25, 'sine', 0.05);
  }

  public shadowStep(): void {
    this.playNoiseBurst(0.14, 1500, 0.07);
    this.playTone(260, 740, 0.12, 'triangle', 0.06);
  }

  public execute(): void {
    this.playNoiseBurst(0.18, 1200, 0.13);
    this.playTone(180, 52, 0.28, 'sawtooth', 0.09);
    this.playTone(680, 140, 0.2, 'square', 0.035, 0.02);
  }

  public orb(): void {
    this.playTone(320, 620, 0.12, 'sine', 0.05);
    this.playTone(240, 480, 0.14, 'triangle', 0.035, 0.02);
  }

  public drain(): void {
    this.playTone(280, 460, 0.22, 'sawtooth', 0.035);
    this.playTone(520, 340, 0.24, 'sine', 0.045, 0.05);
  }

  public singularity(): void {
    this.playTone(420, 64, 0.45, 'sawtooth', 0.08);
    this.playTone(210, 48, 0.5, 'sine', 0.09, 0.05);
  }

  public ruinLink(): void {
    this.playTone(380, 290, 0.16, 'square', 0.03);
    this.playTone(510, 390, 0.2, 'triangle', 0.045, 0.06);
  }

  public pact(): void {
    this.playTone(190, 320, 0.18, 'sawtooth', 0.05);
    this.playTone(380, 660, 0.26, 'sine', 0.06, 0.08);
  }

  public curse(): void {
    this.playTone(210, 105, 0.34, 'sawtooth', 0.055);
    this.playTone(315, 145, 0.32, 'triangle', 0.045, 0.04);
  }
}

export const sfx = new TacticalAudio();
