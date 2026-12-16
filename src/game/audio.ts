import { RADIO_STATIONS, ShiftConfig } from './types';

// MIDI note -> Hz converter for crisp multi-bar musical arrangements
function midiHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Note MIDI helpers (full chromatic range octaves 2..5)
const R = 0; // rest
const C2 = 36, Cs2 = 37, D2 = 38, Eb2 = 39, Ds2 = 39, E2 = 40, F2 = 41, Fs2 = 42, G2 = 43, Ab2 = 44, Gs2 = 44, A2 = 45, Bb2 = 46, B2 = 47;
const C3 = 48, Cs3 = 49, D3 = 50, Eb3 = 51, Ds3 = 51, E3 = 52, F3 = 53, Fs3 = 54, G3 = 55, Ab3 = 56, Gs3 = 56, A3 = 57, Bb3 = 58, B3 = 59;
const C4 = 60, Cs4 = 61, D4 = 62, Eb4 = 63, Ds4 = 63, E4 = 64, F4 = 65, Fs4 = 66, G4 = 67, Ab4 = 68, Gs4 = 68, A4 = 69, Bb4 = 70, B4 = 71;
const C5 = 72, Cs5 = 73, D5 = 74, Eb5 = 75, Ds5 = 75, E5 = 76, F5 = 77, Fs5 = 78, G5 = 79, Ab5 = 80, Gs5 = 80, A5 = 81, Bb5 = 82, B5 = 83, C6 = 84;

interface SongArrangement {
  bpm: number;
  style: 'holiday' | 'acoustic' | 'synthwave' | 'rock';
  filterHz: number;
  // 64-step (4 bars of 16th notes) musical patterns
  melody: number[];
  harmony: number[];
  bass: number[];
  chords: number[][]; // 4 chords (1 per bar of 16 steps)
  kick: number[]; // 16-step bar loop
  snare: number[];
  hat: number[];
  sleigh: boolean;
}

const SONGS: Record<number, SongArrangement> = {
  // Station 0: Frostvale Noel FM — Festive Brass & Chimes Holiday Groove (C Major, 4 bars x 16 steps)
  0: {
    bpm: 120,
    style: 'holiday',
    filterHz: 3400,
    melody: [
      // Bar 1: Jingle phrase (E E E - | E E E - | E G C D | E - - -)
      E5, R, E5, R, E5, R, R, R, E5, R, E5, R, E5, R, R, R,
      // Bar 2
      E5, R, G5, R, C5, R, D5, R, E5, R, R, R, R, R, G4, R,
      // Bar 3: (F F F F | F E E E)
      F5, R, F5, R, F5, R, F5, R, F5, R, E5, R, E5, R, E5, E5,
      // Bar 4: (E D D E | D - G -)
      E5, R, D5, R, D5, R, E5, R, D5, R, R, R, G5, R, R, R,
    ],
    harmony: [
      G4, R, G4, R, G4, R, R, R, G4, R, G4, R, G4, R, R, R,
      G4, R, B4, R, E4, R, F4, R, G4, R, R, R, R, R, E4, R,
      A4, R, A4, R, A4, R, A4, R, A4, R, G4, R, G4, R, G4, R,
      G4, R, Fs4, R, Fs4, R, G4, R, G4, R, R, R, B4, R, R, R,
    ],
    bass: [
      C3, R, R, R, G2, R, R, R, C3, R, R, R, G2, R, G2, R,
      C3, R, R, R, G2, R, R, R, C3, R, E3, R, G3, R, E3, R,
      F2, R, R, R, C3, R, R, R, C3, R, R, R, G2, R, R, R,
      D3, R, R, R, A2, R, R, R, G2, R, A2, R, B2, R, G2, R,
    ],
    chords: [
      [C4, E4, G4],
      [C4, E4, G4],
      [F4, A4, C5],
      [D4, Fs4, A4],
    ],
    kick:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
    sleigh: true,
  },

  // Station 1: Alpine Acoustic — Warm Folk Guitar Fingerpicking & Mountain Accordion (G Major)
  1: {
    bpm: 108,
    style: 'acoustic',
    filterHz: 3000,
    melody: [
      // Bar 1: Folk fingerstyle arpeggio + joyful mountain motif
      B4, R, D5, R, G5, R, D5, R, B4, R, A4, G4, A4, R, R, R,
      // Bar 2
      C5, R, E5, R, G5, R, E5, R, D5, R, C5, B4, A4, R, R, R,
      // Bar 3
      A4, R, D5, R, Fs5, R, D5, R, E5, R, D5, C5, B4, R, G4, R,
      // Bar 4
      A4, R, B4, C5, D5, R, B4, R, G4, R, R, R, D5, R, R, R,
    ],
    harmony: [
      G4, B4, D4, G4, B4, D4, G4, B4, G4, B4, D4, G4, D4, Fs4, A4, D4,
      E4, G4, C5, E4, G4, C5, E4, G4, D4, G4, B4, D4, A4, D4, Fs4, A4,
      D4, Fs4, A4, D4, Fs4, A4, D4, Fs4, C4, E4, G4, C4, B4, D4, G4, B4,
      A4, C5, E4, A4, Fs4, A4, D4, Fs4, G4, B4, D4, G4, B4, D5, G4, R,
    ],
    bass: [
      G2, R, R, R, D3, R, G2, R, G2, R, R, R, D3, R, R, R,
      C3, R, R, R, G2, R, C3, R, G2, R, R, R, D3, R, R, R,
      D2, R, R, R, A2, R, D3, R, C3, R, R, R, G2, R, R, R,
      A2, R, R, R, D3, R, R, R, G2, R, B2, R, D3, R, G2, R,
    ],
    chords: [
      [G3, B3, D4],
      [C4, E4, G4],
      [D4, Fs4, A4],
      [G3, B3, D4],
    ],
    kick:  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1],
    sleigh: false,
  },

  // Station 2: Midnight Snowwave — Lush 80s Night Drive Synthwave (C Minor)
  2: {
    bpm: 118,
    style: 'synthwave',
    filterHz: 3600,
    melody: [
      // Bar 1: C Minor synth lead
      G5, R, R, Eb5, R, R, C5, R, D5, R, Eb5, R, G5, R, R, R,
      // Bar 2: Ab Major lift
      Ab4, R, C5, R, Eb5, R, R, C5, G5, R, F5, R, Eb5, R, D5, R,
      // Bar 3: F Minor moody lead
      F5, R, R, C5, R, R, Ab4, R, Bb4, R, C5, R, Eb5, R, D5, R,
      // Bar 4: G Minor -> Bb turnaround
      D5, R, Bb4, R, G4, R, R, Bb4, C5, R, D5, R, Eb5, R, F5, R,
    ],
    harmony: [
      C4, Eb4, G4, C5, G4, Eb4, C4, Eb4, C4, Eb4, G4, C5, G4, Eb4, C4, Eb4,
      Ab4, C5, Eb5, Ab4, C5, Eb5, Ab4, C5, Eb4, G4, Bb4, Eb5, Bb4, G4, Eb4, G4,
      F4, Ab4, C5, F4, Ab4, C5, F4, Ab4, F4, Ab4, C5, F4, Ab4, C5, F4, Ab4,
      G4, Bb4, D5, G4, Bb4, D5, G4, Bb4, G4, Bb4, D5, G4, F4, Ab4, D5, R,
    ],
    bass: [
      C2, C2, C3, C2, C2, C2, C3, C2, C2, C2, C3, C2, C2, C2, G2, C3,
      Ab2, Ab2, Ab3, Ab2, Ab2, Ab2, Ab3, Ab2, Eb2, Eb2, Eb3, Eb2, Eb2, Eb2, Bb2, Eb3,
      F2, F2, F3, F2, F2, F2, F3, F2, F2, F2, F3, F2, F2, F2, C3, F3,
      G2, G2, G3, G2, G2, G2, G3, G2, G2, G2, G3, G2, Bb2, Bb2, F2, G2,
    ],
    chords: [
      [C4, Eb4, G4],
      [Ab4, C5, Eb5],
      [F4, Ab4, C5],
      [G4, Bb4, D5],
    ],
    kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
    sleigh: false,
  },

  // Station 3: Diesel Haul Rock — Driving Mountain Highway Blues-Rock (E Major / E Mixolydian)
  3: {
    bpm: 126,
    style: 'rock',
    filterHz: 3500,
    melody: [
      // Bar 1: Punchy highway guitar/organ riff
      E4, R, G4, A4, B4, R, D5, R, E5, R, D5, B4, A4, G4, E4, R,
      // Bar 2
      E4, R, G4, A4, B4, R, A4, G4, E4, R, R, B3, D4, R, E4, R,
      // Bar 3: A7 turnaround
      A4, R, C5, D5, E5, R, G5, R, E5, R, D5, C5, A4, G4, E4, R,
      // Bar 4: B7 -> A7 -> E turnaround
      B4, R, D5, R, Fs5, R, D5, R, A4, R, G4, E4, G4, A4, B4, R,
    ],
    harmony: [
      B3, R, E4, R, E4, R, B3, R, E4, R, E4, R, B3, R, E4, R,
      B3, R, E4, R, E4, R, B3, R, E4, R, E4, R, B3, R, E4, R,
      E4, R, A4, R, A4, R, E4, R, A4, R, A4, R, E4, R, A4, R,
      Fs4, R, B4, R, Fs4, R, B4, R, E4, R, A4, R, B3, R, E4, R,
    ],
    bass: [
      E2, E2, G2, Gs2, B2, B2, D3, B2, E2, E2, G2, Gs2, B2, D3, E3, B2,
      E2, E2, G2, Gs2, B2, B2, D3, B2, E2, E2, G2, Gs2, B2, A2, G2, E2,
      A2, A2, C3, Cs3, E3, E3, G3, E3, A2, A2, C3, Cs3, E3, D3, C3, A2,
      B2, B2, D3, Ds3, Fs3, Fs3, D3, B2, A2, A2, C3, E3, B2, D3, E3, R,
    ],
    chords: [
      [E3, Gs4, B4],
      [E3, Gs4, B4],
      [A3, Cs4, E4],
      [B3, Ds4, Fs4],
    ],
    kick:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    sleigh: false,
  },
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicBusGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicDelay: DelayNode | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private plowGain: GainNode | null = null;
  private plowFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private volume = 0.75;
  private musicEnabled = true;
  private musicVolume = 0.65;
  private radioStationIndex = 0;
  private musicPlayingActive = true;
  private musicStep = 0;
  private nextNoteTime = 0;
  private schedulerTimerId: number | null = null;
  private initialized = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.56 * this.volume, this.ctx.currentTime, 0.05);
    }
    this.syncMusicGain();
  }

  public setVolume(vol01: number): void {
    this.volume = Math.max(0, Math.min(1, vol01));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.56 * this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public setMusicConfig(enabled: boolean, vol01: number): void {
    this.musicEnabled = enabled;
    this.musicVolume = Math.max(0, Math.min(1, vol01));
    this.syncMusicGain();
  }

  public getRadioStationIndex(): number {
    return this.radioStationIndex;
  }

  public setRadioStation(index: number): void {
    const safeIdx = ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    if (safeIdx === this.radioStationIndex && this.initialized) return;
    this.radioStationIndex = safeIdx;
    this.musicStep = 0;
    if (this.ctx && this.musicFilter) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
      const song = SONGS[safeIdx] ?? SONGS[0];
      this.musicFilter.frequency.setTargetAtTime(song.filterHz, this.ctx.currentTime, 0.15);
    }
  }

  public setMusicScene(_shift: ShiftConfig, isGameplayOrMenuActive = true): void {
    this.musicPlayingActive = isGameplayOrMenuActive;
    this.syncMusicGain();
  }

  private syncMusicGain(): void {
    if (!this.musicBusGain || !this.ctx) return;
    const target = !this.muted && this.musicEnabled && this.musicPlayingActive ? 0.38 * this.musicVolume : 0;
    this.musicBusGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.2;
      compressor.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.56 * this.volume;
      master.connect(compressor);
      this.masterGain = master;

      const sfx = ctx.createGain();
      sfx.gain.value = 1.0;
      sfx.connect(master);
      this.sfxGain = sfx;

      const song = SONGS[this.radioStationIndex] ?? SONGS[0];
      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = song.filterHz;
      musicFilter.Q.value = 0.6;

      const musicBus = ctx.createGain();
      musicBus.gain.value = !this.muted && this.musicEnabled ? 0.38 * this.musicVolume : 0;

      // Subtle stereo studio delay send for rich musical warmth
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.24;
      const delayFb = ctx.createGain();
      delayFb.gain.value = 0.24;
      const delayTone = ctx.createBiquadFilter();
      delayTone.type = 'lowpass';
      delayTone.frequency.value = 1600;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.22;

      musicFilter.connect(musicBus);
      musicFilter.connect(delay);
      delay.connect(delayTone);
      delayTone.connect(delayFb);
      delayFb.connect(delay);
      delayTone.connect(delayWet);
      delayWet.connect(musicBus);
      musicBus.connect(master);

      this.musicFilter = musicFilter;
      this.musicDelay = delay;
      this.musicBusGain = musicBus;

      // Continuous cozy diesel-purr engine loop
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 180;
      engineFilter.Q.value = 2.2;

      const engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 46;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 92;

      osc1.connect(engineFilter);
      osc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(sfx);

      osc1.start();
      osc2.start();

      this.engineOsc = osc1;
      this.engineSubOsc = osc2;
      this.engineFilter = engineFilter;
      this.engineGain = engineGain;

      // Noise buffer for snow crunch, drums, and sleigh bells
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.28) * 0.45;
      }
      this.noiseBuffer = noiseBuffer;

      // Plow snow-push crunch loop
      const plowNoise = ctx.createBufferSource();
      plowNoise.buffer = noiseBuffer;
      plowNoise.loop = true;

      const plowFilter = ctx.createBiquadFilter();
      plowFilter.type = 'bandpass';
      plowFilter.frequency.value = 620;
      plowFilter.Q.value = 0.9;

      const plowGain = ctx.createGain();
      plowGain.gain.value = 0;

      plowNoise.connect(plowFilter);
      plowFilter.connect(plowGain);
      plowGain.connect(sfx);
      plowNoise.start();

      this.plowFilter = plowFilter;
      this.plowGain = plowGain;

      // Drift snow-spray shimmer loop
      const driftNoise = ctx.createBufferSource();
      driftNoise.buffer = noiseBuffer;
      driftNoise.loop = true;

      const driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.value = 1450;
      driftFilter.Q.value = 1.6;

      const driftGain = ctx.createGain();
      driftGain.gain.value = 0;

      driftNoise.connect(driftFilter);
      driftFilter.connect(driftGain);
      driftGain.connect(sfx);
      driftNoise.start();

      this.driftFilter = driftFilter;
      this.driftGain = driftGain;

      this.initialized = true;
      this.nextNoteTime = ctx.currentTime + 0.05;
      this.startScheduler();
    } catch {
      // AudioContext unavailable
    }
  }

  private startScheduler(): void {
    if (this.schedulerTimerId !== null) {
      window.clearInterval(this.schedulerTimerId);
    }
    this.schedulerTimerId = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 55);
  }

  private scheduleMusicAhead(): void {
    if (
      !this.ctx ||
      !this.musicFilter ||
      !this.initialized ||
      this.muted ||
      !this.musicEnabled ||
      !this.musicPlayingActive ||
      this.ctx.state !== 'running'
    ) {
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.06;
      }
      return;
    }

    const song = SONGS[this.radioStationIndex] ?? SONGS[0];
    const step16Sec = 60 / song.bpm / 4;
    if (this.nextNoteTime < this.ctx.currentTime) {
      this.nextNoteTime = this.ctx.currentTime + 0.03;
    }

    while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
      this.scheduleStep(song, this.musicStep, this.nextNoteTime, step16Sec);
      this.nextNoteTime += step16Sec;
      this.musicStep = (this.musicStep + 1) % 64;
    }
  }

  private scheduleStep(song: SongArrangement, step: number, t: number, stepSec: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const barStep = step % 16;
    const barIdx = Math.floor(step / 16) % song.chords.length;

    // 1. Drums (Kick, Snare, Hi-Hat, Sleigh Bells)
    if (song.kick[barStep]) {
      this.triggerKick(t, song.style === 'synthwave' ? 0.28 : 0.24);
    }
    if (song.snare[barStep]) {
      this.triggerSnare(t, song.style === 'acoustic' ? 0.11 : 0.16);
    }
    if (song.hat[barStep]) {
      this.triggerHat(t, song.style === 'synthwave' ? 0.06 : 0.045);
    }
    if (song.sleigh && barStep % 4 === 2) {
      this.triggerSleighBell(t);
    }

    // 2. Bassline
    const bassMidi = song.bass[step];
    if (bassMidi > 0) {
      this.triggerBass(midiHz(bassMidi), t, stepSec * (song.style === 'synthwave' ? 0.85 : 2.2), song.style);
    }

    // 3. Chord Pad / Comping on bar start and half-bar
    if (barStep === 0 || (song.style !== 'synthwave' && barStep === 8)) {
      const chord = song.chords[barIdx];
      this.triggerChordPad(chord, t, stepSec * (song.style === 'synthwave' ? 15 : 7.5), song.style);
    }

    // 4. Harmony / Guitar Arpeggio Layer
    const harmMidi = song.harmony[step];
    if (harmMidi > 0) {
      this.triggerHarmony(midiHz(harmMidi), t, stepSec * 1.9, song.style);
    }

    // 5. Primary Expressive Lead Melody
    const melMidi = song.melody[step];
    if (melMidi > 0) {
      this.triggerMelody(midiHz(melMidi), t, stepSec * 2.5, song.style);
    }
  }

  private triggerMelody(freq: number, t: number, dur: number, style: SongArrangement['style']): void {
    if (!this.ctx || !this.musicFilter) return;
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const toneFilter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (style === 'holiday') {
      // Warm Brass + Sparkling Celesta Overtones
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(freq * 2, t);
      toneFilter.type = 'lowpass';
      toneFilter.frequency.setValueAtTime(freq * 3.8, t);
      toneFilter.frequency.exponentialRampToValueAtTime(freq * 1.8, t + dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    } else if (style === 'acoustic') {
      // Plucked Steel Acoustic String
      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(freq * 2, t);
      toneFilter.type = 'lowpass';
      toneFilter.frequency.setValueAtTime(freq * 4.5, t);
      toneFilter.frequency.exponentialRampToValueAtTime(freq * 1.4, t + dur * 0.9);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    } else if (style === 'synthwave') {
      // Lush Detuned 80s Poly Synth Lead
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, t);
      oscA.detune.value = -7;
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(freq, t);
      oscB.detune.value = 7;
      toneFilter.type = 'lowpass';
      toneFilter.frequency.setValueAtTime(2400, t);
      toneFilter.frequency.exponentialRampToValueAtTime(900, t + dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    } else {
      // Punchy Country-Rock Lead Guitar / Organ
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.type = 'square';
      oscB.frequency.setValueAtTime(freq * 0.5, t);
      toneFilter.type = 'bandpass';
      toneFilter.frequency.setValueAtTime(freq * 2.4, t);
      toneFilter.Q.value = 1.1;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    }

    const mixB = this.ctx.createGain();
    mixB.gain.value = style === 'synthwave' ? 0.95 : 0.35;

    oscA.connect(toneFilter);
    oscB.connect(mixB);
    mixB.connect(toneFilter);
    toneFilter.connect(gain);
    gain.connect(this.musicFilter);

    oscA.start(t);
    oscB.start(t);
    oscA.stop(t + dur + 0.03);
    oscB.stop(t + dur + 0.03);
  }

  private triggerHarmony(freq: number, t: number, dur: number, style: SongArrangement['style']): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = style === 'acoustic' ? 'triangle' : style === 'rock' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(freq, t);

    const amp = style === 'acoustic' ? 0.095 : 0.07;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private triggerBass(freq: number, t: number, dur: number, style: SongArrangement['style']): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = style === 'synthwave' || style === 'rock' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'synthwave' ? 680 : 420, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + dur);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(style === 'synthwave' ? 0.19 : 0.21, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private triggerChordPad(midiNotes: number[], t: number, dur: number, style: SongArrangement['style']): void {
    if (!this.ctx || !this.musicFilter) return;
    const peak = style === 'synthwave' ? 0.042 : 0.036;
    for (let i = 0; i < midiNotes.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = style === 'rock' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiHz(midiNotes[i]), t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.musicFilter);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }
  }

  private triggerKick(t: number, vol: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  private triggerSnare(t: number, vol: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicFilter);
    noise.start(t);
    noise.stop(t + 0.14);

    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, t);
    body.frequency.exponentialRampToValueAtTime(95, t + 0.06);
    bodyGain.gain.setValueAtTime(vol * 0.55, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    body.connect(bodyGain);
    bodyGain.connect(this.musicFilter);
    body.start(t);
    body.stop(t + 0.09);
  }

  private triggerHat(t: number, vol: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicFilter);
    noise.start(t);
    noise.stop(t + 0.065);
  }

  private triggerSleighBell(t: number): void {
    if (!this.ctx || !this.musicFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 7200;
    bp.Q.value = 6.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicFilter);
    src.start(t);
    src.stop(t + 0.15);
  }

  public updateContinuous(
    isPlaying: boolean,
    speedRatio: number,
    snowPushIntensity: number,
    isDrifting: boolean,
    isBoosting: boolean
  ): void {
    if (!this.ctx || !this.initialized) return;
    const t = this.ctx.currentTime;

    if (!isPlaying || this.muted) {
      this.engineGain?.gain.setTargetAtTime(0, t, 0.08);
      this.plowGain?.gain.setTargetAtTime(0, t, 0.06);
      this.driftGain?.gain.setTargetAtTime(0, t, 0.06);
      return;
    }

    const absSpeed = Math.min(1.4, Math.abs(speedRatio));
    const rpmBase = 42 + absSpeed * 52 + (isBoosting ? 24 : 0);
    this.engineOsc?.frequency.setTargetAtTime(rpmBase, t, 0.06);
    this.engineSubOsc?.frequency.setTargetAtTime(rpmBase * 2.02, t, 0.06);
    this.engineFilter?.frequency.setTargetAtTime(160 + absSpeed * 260 + (isBoosting ? 180 : 0), t, 0.08);
    this.engineGain?.gain.setTargetAtTime(0.065 + absSpeed * 0.085, t, 0.08);

    const plowTarget = Math.min(0.22, snowPushIntensity * 0.22);
    this.plowFilter?.frequency.setTargetAtTime(480 + absSpeed * 420, t, 0.05);
    this.plowGain?.gain.setTargetAtTime(plowTarget, t, 0.04);

    const driftTarget = isDrifting && absSpeed > 0.18 ? Math.min(0.2, 0.09 + absSpeed * 0.1) : 0;
    this.driftFilter?.frequency.setTargetAtTime(1150 + absSpeed * 750, t, 0.05);
    this.driftGain?.gain.setTargetAtTime(driftTarget, t, 0.04);
  }

  public playCoinTick(comboMultiplier = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const idx = Math.min(pentatonic.length - 1, Math.max(0, comboMultiplier - 1));
    const freq = pentatonic[idx] * (0.98 + Math.random() * 0.04);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.07);

    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playPickupChime(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  public playRefuelTick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, t);
    osc.frequency.setValueAtTime(980, t + 0.045);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playFuelCanPickup(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    [330, 440, 587.33, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.05;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.21);
    });
  }

  public playComboBanked(multiplier: number): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const root = multiplier >= 4 ? 587.33 : 523.25;
    const chord = [root, root * 1.25, root * 1.5, root * 2];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + idx * 0.04;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.37);
    });
  }

  public playHorn(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [293.66, 369.99];
    freqs.forEach((f) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.025);
      gain.gain.setValueAtTime(0.14, t + 0.19);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playBump(strength = 0.6): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const clamped = Math.min(1.2, Math.max(0.2, strength));

    // Deep chassis thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 + clamped * 35, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
    gain.gain.setValueAtTime(Math.min(0.32, 0.12 + clamped * 0.18), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.21);

    // Metallic crunch / scrape burst on moderate-to-hard crashes
    if (this.noiseBuffer && clamped > 0.35) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100 + clamped * 700, t);
      bp.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.24, clamped * 0.18), t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      noise.start(t);
      noise.stop(t + 0.17);
    }
  }

  public playPedestrianHit(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;

    // Soft impact thump
    const thump = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, t);
    thump.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    tGain.gain.setValueAtTime(0.22, t);
    tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    thump.connect(tGain);
    tGain.connect(this.sfxGain);
    thump.start(t);
    thump.stop(t + 0.15);

    // Penalty warning double-tone (descending)
    [420, 290].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, start + 0.08);
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  public playPropHit(material: 'plastic' | 'wood' | 'metal' | 'snow', strength = 0.6): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const vol = Math.min(0.26, 0.08 + strength * 0.16);

    if (material === 'metal') {
      [540, 810].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * (0.96 + Math.random() * 0.08), t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.24);
        gain.gain.setValueAtTime(vol * (idx === 0 ? 0.85 : 0.45), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } else if (material === 'wood') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(260 + Math.random() * 55, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.11);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.13);
    } else if (material === 'plastic') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 + Math.random() * 70, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
      gain.gain.setValueAtTime(vol * 0.8, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.11);
    } else if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 920;
      filter.Q.value = 1.2;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol * 1.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.19);
    }
  }

  public playUpgrade(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.05;
      osc.type = i < 2 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(i < 2 ? 0.06 : 0.13, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  public playShiftComplete(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5];
    melody.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.09;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.46);
    });
  }

  public dispose(): void {
    if (this.schedulerTimerId !== null) {
      window.clearInterval(this.schedulerTimerId);
      this.schedulerTimerId = null;
    }
    try {
      this.musicDelay?.disconnect();
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}
