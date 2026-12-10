/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Flak Buster '94 - Authentic 8-Bit Web Audio Synthesizer
 * Generates procedural retro chiptune arcade sound effects and dynamic background music.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private musicInterval: number | null = null;
  private isMusicPlaying: boolean = false;
  private noteIndex: number = 0;

  constructor() {
    // AudioContext will be initialized on first user interaction
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);
    } catch (e) {
      console.warn('Web Audio not supported:', e);
    }
  }

  public resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.7, this.ctx.currentTime);
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public setSfxVolume(vol: number) {
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime);
    }
  }

  public setMusicVolume(vol: number) {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime);
    }
  }

  /**
   * Player anti-air flak fire
   */
  public playShoot(tier: number = 1) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (tier === 1) {
      // Classic 8-bit flak pop / square wave punch
      osc.type = 'square';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.08);

      gain.gain.setValueAtTime(0.4, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.08);

      // Noise puff
      this.playWhiteNoise(0.04, 0.25, 800);
    } else if (tier === 2) {
      // Rapid Gatling
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.06);

      gain.gain.setValueAtTime(0.4, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.06);
    } else if (tier >= 3 && tier < 5) {
      // Dual Vulcan / Plasma Laser
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(780, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.1);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.1);
    } else {
      // Missile woosh + blast
      osc.type = 'square';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.linearRampToValueAtTime(840, t + 0.12);

      gain.gain.setValueAtTime(0.3, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.14);
    }
  }

  /**
   * Enemy bullet / strafe fire
   */
  public playEnemyShoot() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(350, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.12);
  }

  /**
   * Retro 8-bit explosion sound with lowpass filtered noise
   */
  public playExplosion(size: 'small' | 'medium' | 'large' | 'boss' = 'small') {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const duration = size === 'small' ? 0.22 : size === 'medium' ? 0.4 : size === 'large' ? 0.7 : 1.4;
    const peakGain = size === 'small' ? 0.35 : size === 'medium' ? 0.55 : size === 'large' ? 0.8 : 1.0;
    const cutoff = size === 'boss' ? 300 : size === 'large' ? 500 : 800;

    this.playWhiteNoise(duration, peakGain, cutoff);

    // Deep sub-bass drop for arcade punch
    const t = this.ctx.currentTime;
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(size === 'boss' ? 140 : 100, t);
    subOsc.frequency.exponentialRampToValueAtTime(25, t + duration);

    subGain.gain.setValueAtTime(peakGain * 0.7, t);
    subGain.gain.linearRampToValueAtTime(0.01, t + duration);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);

    subOsc.start(t);
    subOsc.stop(t + duration);
  }

  /**
   * Filtered white noise generator for explosions & flak
   */
  private playWhiteNoise(duration: number, volume: number, filterFreq: number) {
    if (!this.ctx || !this.sfxGain) return;

    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(this.ctx.currentTime);
  }

  /**
   * Tank hit / armor damage
   */
  public playHit() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(45, t + 0.15);

    gain.gain.setValueAtTime(0.6, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.15);
    this.playWhiteNoise(0.1, 0.4, 400);
  }

  /**
   * Energy shield deflection
   */
  public playShieldHit() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.linearRampToValueAtTime(300, t + 0.08);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  /**
   * Power-up pickup fanfare (classic ascending 8-bit arpeggio)
   */
  public playPowerup() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const notes = [330, 440, 554, 659, 880];
    const t = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t + idx * 0.045);

      gain.gain.setValueAtTime(0.25, t + idx * 0.045);
      gain.gain.linearRampToValueAtTime(0.01, t + idx * 0.045 + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t + idx * 0.045);
      osc.stop(t + idx * 0.045 + 0.09);
    });
  }

  /**
   * EMP / Tactical Nuke Screen Clear sound
   */
  public playNuke() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    // Siren sweep down
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.8);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.8);

    // Huge seismic rumble
    this.playWhiteNoise(1.2, 0.8, 300);
  }

  /**
   * Boss incoming alert siren
   */
  public playBossAlarm() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const startT = t + i * 0.28;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, startT);
      osc.frequency.linearRampToValueAtTime(880, startT + 0.12);
      osc.frequency.linearRampToValueAtTime(440, startT + 0.24);

      gain.gain.setValueAtTime(0.4, startT);
      gain.gain.linearRampToValueAtTime(0.01, startT + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(startT);
      osc.stop(startT + 0.26);
    }
  }

  /**
   * Game Over jingle
   */
  public playGameOver() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const notes = [392, 370, 349, 311, 261];
    const t = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.18);

      gain.gain.setValueAtTime(0.35, t + idx * 0.18);
      gain.gain.linearRampToValueAtTime(0.01, t + idx * 0.18 + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t + idx * 0.18);
      osc.stop(t + idx * 0.18 + 0.28);
    });
  }

  /**
   * 90s Arcade Driving Chiptune BGM generator (algorithmic bassline & arpeggio)
   */
  public startMusic() {
    if (this.isMusicPlaying) return;
    this.init();
    if (!this.ctx || !this.musicGain) return;

    this.isMusicPlaying = true;
    this.noteIndex = 0;

    // Fast 138 BPM arcade battle riff in D-minor
    const bpm = 138;
    const sixteenth = (60 / bpm) / 4 * 1000;

    // D minor bassline sequence
    const bassline = [
      146.83, 0, 146.83, 174.61,  // D3, _, D3, F3
      146.83, 0, 220.00, 196.00,  // D3, _, A3, G3
      130.81, 0, 130.81, 164.81,  // C3, _, C3, E3
      146.83, 0, 174.61, 220.00,  // D3, _, F3, A3
      116.54, 0, 116.54, 146.83,  // Bb2, _, Bb2, D3
      130.81, 0, 164.81, 196.00,  // C3, _, E3, G3
      146.83, 146.83, 220.00, 293.66, // D3, D3, A3, D4
      261.63, 220.00, 196.00, 174.61  // C4, A3, G3, F3
    ];

    const leadNotes = [
      293.66, 349.23, 440.00, 392.00,
      349.23, 392.00, 440.00, 523.25,
      440.00, 392.00, 349.23, 329.63,
      293.66, 261.63, 293.66, 440.00
    ];

    this.musicInterval = window.setInterval(() => {
      if (!this.isMusicPlaying || this.isMuted || !this.ctx || !this.musicGain) return;

      const t = this.ctx.currentTime;
      const bNote = bassline[this.noteIndex % bassline.length];
      const step = this.noteIndex % 16;

      // Bass note
      if (bNote > 0) {
        const bassOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();

        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(bNote, t);

        bGain.gain.setValueAtTime(0.18, t);
        bGain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

        // Lowpass filter for warm arcade FM-bass tone
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(650, t);

        bassOsc.connect(lp);
        lp.connect(bGain);
        bGain.connect(this.musicGain);

        bassOsc.start(t);
        bassOsc.stop(t + 0.13);
      }

      // Hi-hat / snare noise tick on offbeats
      if (step % 2 === 1 || step === 4 || step === 12) {
        const isSnare = step === 4 || step === 12;
        this.playDrumTick(isSnare);
      }

      // Occasional lead arpeggio chime on quarter notes
      if (step % 4 === 0) {
        const leadFreq = leadNotes[(Math.floor(this.noteIndex / 4)) % leadNotes.length];
        const leadOsc = this.ctx.createOscillator();
        const lGain = this.ctx.createGain();

        leadOsc.type = 'square';
        leadOsc.frequency.setValueAtTime(leadFreq, t);

        lGain.gain.setValueAtTime(0.09, t);
        lGain.gain.exponentialRampToValueAtTime(0.005, t + 0.2);

        leadOsc.connect(lGain);
        lGain.connect(this.musicGain);

        leadOsc.start(t);
        leadOsc.stop(t + 0.22);
      }

      this.noteIndex++;
    }, sixteenth);
  }

  private playDrumTick(isSnare: boolean) {
    if (!this.ctx || !this.musicGain) return;
    const dur = isSnare ? 0.08 : 0.03;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = isSnare ? 'bandpass' : 'highpass';
    hp.frequency.setValueAtTime(isSnare ? 1200 : 4500, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isSnare ? 0.12 : 0.05, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);

    noise.start(this.ctx.currentTime);
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  public isMusicActive(): boolean {
    return this.isMusicPlaying;
  }
}

export const sound = new SoundEngine();
