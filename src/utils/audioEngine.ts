/**
 * Procedural romantic gallery soundscape + custom uploaded song playback
 * + subtle SFX + Web Speech API Audio Guide.
 */
class MuseumAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private feedbackGain: GainNode | null = null;

  private musicTimer: number | null = null;
  private chordStep = 0;
  private isMusicPlaying = false;
  private volume = 0.45;

  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.volume;

      // Soft warm stereo-feel echo bus for piano & pad notes
      this.delayNode = this.ctx.createDelay(1.2);
      this.delayNode.delayTime.value = 0.42;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1200;

      this.feedbackGain = this.ctx.createGain();
      this.feedbackGain.gain.value = 0.36;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.feedbackGain);
      this.feedbackGain.connect(this.delayNode);
      delayFilter.connect(this.musicGain);

      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setCustomSongBlob(blob: Blob | null) {
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl = null;
    }
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
      this.customAudioUrl = null;
    }

    if (blob) {
      this.customAudioUrl = URL.createObjectURL(blob);
      const audio = new Audio(this.customAudioUrl);
      audio.loop = true;
      audio.volume = this.volume;
      this.customAudioEl = audio;

      if (this.isMusicPlaying) {
        this.stopProceduralLoop();
        void audio.play().catch(() => {});
      }
    } else if (this.isMusicPlaying) {
      this.startProceduralLoop();
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.volume;
    }
  }

  public startMusic() {
    this.isMusicPlaying = true;
    this.ensureContext();
    if (this.customAudioEl) {
      this.stopProceduralLoop();
      this.customAudioEl.volume = this.volume;
      void this.customAudioEl.play().catch(() => {});
      return;
    }
    this.startProceduralLoop();
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    this.stopProceduralLoop();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  private stopProceduralLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startProceduralLoop() {
    if (this.musicTimer !== null) return;
    const playStep = () => {
      if (!this.isMusicPlaying) return;
      this.playAmbientChord(this.chordStep);
      this.chordStep = (this.chordStep + 1) % 4;
    };
    playStep();
    this.musicTimer = window.setInterval(playStep, 4600);
  }

  private playAmbientChord(step: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || !this.delayNode) return;

    // Warm romantic progression: EbMaj9 -> Cm9 -> AbMaj7 -> Bb6sus4
    const chords: number[][] = [
      [155.56, 233.08, 293.66, 349.23, 392.0], // Eb3, Bb3, D4, F4, G4
      [130.81, 196.0, 233.08, 293.66, 311.13], // C3, G3, Bb3, D4, Eb4
      [207.65, 261.63, 311.13, 392.0, 466.16], // Ab3, C4, Eb4, G4, Bb4
      [116.54, 174.61, 233.08, 261.63, 349.23], // Bb2, F3, Bb3, C4, F4
    ];

    const melodyNotes: number[][] = [
      [587.33, 622.25, 466.16], // D5, Eb5, Bb4
      [523.25, 466.16, 392.0],  // C5, Bb4, G4
      [622.25, 587.33, 523.25], // Eb5, D5, C5
      [466.16, 523.25, 587.33], // Bb4, C5, D5
    ];

    const now = ctx.currentTime;
    const chord = chords[step];

    // Warm soft pad voices
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.08 : 0.045, now + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.1);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);
      gain.connect(this.delayNode!);

      osc.start(now + idx * 0.09);
      osc.stop(now + 5.4);
    });

    // Delicate felt-piano arpeggio notes
    const arp = melodyNotes[step];
    arp.forEach((freq, idx) => {
      const start = now + 0.55 + idx * 1.18;
      const osc = ctx.createOscillator();
      const oscOver = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      oscOver.type = 'triangle';
      oscOver.frequency.setValueAtTime(freq * 2, start);

      const overGain = ctx.createGain();
      overGain.gain.value = 0.14;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, start);
      filter.frequency.exponentialRampToValueAtTime(420, start + 2.4);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.7);

      osc.connect(filter);
      oscOver.connect(overGain);
      overGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain!);
      gain.connect(this.delayNode!);

      osc.start(start);
      oscOver.start(start);
      osc.stop(start + 2.8);
      oscOver.stop(start + 2.8);
    });
  }

  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = 92 + Math.random() * 24;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.065);

    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDoorSound(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const notes = opening ? [329.63, 440.0] : [392.0, 293.66];
    notes.forEach((freq, i) => {
      const start = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  public playInspectChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public speak(text: string, onEnd?: () => void): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.94;
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en[-_]US/i.test(v.lang) && /(Natural|Google|Aria|Samantha|Jenny)/i.test(v.name)) ||
      voices.find((v) => /en/i.test(v.lang));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  }

  public stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioEngine = new MuseumAudioEngine();

