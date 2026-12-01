/**
 * src/audio.js
 * Rich Cinema-Grade Audio & Sound Effects Engine powered by Tone.js (./vendor/Tone.js).
 *
 * Provides:
 * - Lush celesta & harp "Happy Birthday" music-box arrangement (with reverb & ping-pong delay)
 * - Wax seal break & parchment unfold foley (filtered NoiseSynth + harp glissando)
 * - 3D cake spiral genesis stardust cascade & crown starburst bloom
 * - Soft distant celestial firework pops & stardust crackles
 * - Wish shooting-star whoosh & twinkling bell triad
 * - Stationery letter page-turn sound
 * - Mystery Gift ribbon-untie & celebratory surprise unveiling fanfare
 * - Interactive cake-tap pentatonic celesta plucks & subtle UI micro-chimes
 */

(function (global) {
  'use strict';

  // Gentle waltz-tempo "Happy Birthday" arrangement in warm F Major
  // [beatOffset, melodyNote, durationSec, bassNoteOrNull]
  const MELODY_SEQUENCE = [
    [0.0,  'C4', 0.65, 'F2'],
    [0.75, 'C4', 0.25, null],
    [1.0,  'D4', 0.90, 'C3'],
    [2.0,  'C4', 0.90, 'F3'],
    [3.0,  'F4', 0.95, 'A2'],
    [4.0,  'E4', 1.85, 'C3'],

    [6.0,  'C4', 0.65, 'G2'],
    [6.75, 'C4', 0.25, null],
    [7.0,  'D4', 0.90, 'C3'],
    [8.0,  'C4', 0.90, 'E3'],
    [9.0,  'G4', 0.95, 'Bb2'],
    [10.0, 'F4', 1.85, 'F2'],

    [12.0,  'C4', 0.65, 'F2'],
    [12.75, 'C4', 0.25, null],
    [13.0,  'C5', 0.95, 'C3'],
    [14.0,  'A4', 0.95, 'F3'],
    [15.0,  'F4', 0.90, 'Bb2'],
    [16.0,  'E4', 0.90, 'D3'],
    [17.0,  'D4', 1.55, 'Bb2'],

    [18.8,  'Bb4', 0.65, 'Bb2'],
    [19.55, 'Bb4', 0.25, null],
    [19.8,  'A4',  0.95, 'F3'],
    [20.8,  'F4',  0.95, 'C3'],
    [21.8,  'G4',  0.95, 'G2'],
    [22.8,  'F4',  2.40, 'F2'],

    // Dreamy ethereal bridge before smooth loop
    [25.6, 'A4', 0.85, 'A2'],
    [26.5, 'C5', 0.85, null],
    [27.4, 'D5', 1.35, 'Bb2'],
    [28.9, 'C5', 1.35, 'C3'],
    [30.4, 'A4', 2.20, 'F2'],
  ];

  const BEAT_SECONDS = 0.66;
  const LOOP_DURATION_SECONDS = 33.4 * BEAT_SECONDS;

  class BirthdayAudio {
    constructor(options = {}) {
      this.customAudioUrl = (options.customAudioUrl || '').trim();
      this.muted = options.enabledByDefault === false;
      this.sfxEnabled = options.sfxEnabled !== false;
      this.musicEnabled = options.musicEnabled !== false;
      this.volume = typeof options.volume === 'number' ? options.volume : 0.72;

      this.initialized = false;
      this.started = false;
      this.customAudioEl = null;
      this.bgmLoopTimer = null;
      this.lastMonoTime = new Map();

      // Tone.js graph nodes
      this.masterGain = null;
      this.limiter = null;
      this.reverb = null;
      this.delay = null;
      this.celesta = null;
      this.harp = null;
      this.sparkleBell = null;
      this.fanfare = null;
      this.paperFilter = null;
      this.paperNoise = null;
      this.fireworkPop = null;
      this.crackleFilter = null;
      this.crackleNoise = null;
    }

    _hasTone() {
      return typeof global.Tone !== 'undefined';
    }

    /**
     * Tone.js monophonic synths (NoiseSynth, MembraneSynth) throw if triggered
     * at a timestamp <= the previous trigger time. This guarantees strictly
     * increasing schedule times even under rapid user taps.
     */
    _safeTime(key, offset = 0.01) {
      const now = global.Tone.now() + offset;
      const prev = this.lastMonoTime.get(key) || 0;
      const t = Math.max(now, prev + 0.045);
      this.lastMonoTime.set(key, t);
      return t;
    }

    _initToneGraph() {
      if (this.initialized || !this._hasTone()) return;
      const Tone = global.Tone;

      try {
        this.limiter = new Tone.Limiter(-3).toDestination();
        this.masterGain = new Tone.Gain(this.muted ? 0 : this.volume).connect(this.limiter);

        this.reverb = new Tone.Reverb({
          decay: 3.4,
          preDelay: 0.02,
          wet: 0.36,
        }).connect(this.masterGain);

        this.delay = new Tone.PingPongDelay({
          delayTime: 0.32,
          feedback: 0.24,
          wet: 0.18,
        }).connect(this.reverb);

        // 1. Warm FM Celesta / Music Box for main melody
        this.celesta = new Tone.PolySynth(Tone.FMSynth, {
          maxPolyphony: 12,
          harmonicity: 3.01,
          modulationIndex: 2.2,
          oscillator: { type: 'sine' },
          modulation: { type: 'triangle' },
          envelope: {
            attack: 0.012,
            decay: 1.15,
            sustain: 0.08,
            release: 1.5,
          },
          modulationEnvelope: {
            attack: 0.008,
            decay: 0.32,
            sustain: 0.02,
            release: 0.4,
          },
        }).connect(this.delay);
        this.celesta.volume.value = -11;

        // 2. Velvety Harp for warm accompaniment & glissandos
        this.harp = new Tone.PolySynth(Tone.Synth, {
          maxPolyphony: 12,
          oscillator: { type: 'triangle' },
          envelope: {
            attack: 0.018,
            decay: 1.4,
            sustain: 0.05,
            release: 1.8,
          },
        }).connect(this.reverb);
        this.harp.volume.value = -14;

        // 3. Crystalline High Sparkle Bell (wishes, starburst, cake taps)
        this.sparkleBell = new Tone.PolySynth(Tone.AMSynth, {
          maxPolyphony: 14,
          harmonicity: 2.5,
          oscillator: { type: 'sine' },
          modulation: { type: 'sine' },
          envelope: {
            attack: 0.006,
            decay: 0.72,
            sustain: 0.03,
            release: 1.15,
          },
        }).connect(this.delay);
        this.sparkleBell.volume.value = -13;

        // 4. Warm Celebratory Reveal Chord Synth (starburst & Mystery Gift reveal)
        this.fanfare = new Tone.PolySynth(Tone.FMSynth, {
          maxPolyphony: 10,
          harmonicity: 2,
          modulationIndex: 3.2,
          oscillator: { type: 'triangle' },
          envelope: {
            attack: 0.045,
            decay: 1.6,
            sustain: 0.22,
            release: 2.2,
          },
        }).connect(this.reverb);
        this.fanfare.volume.value = -10;

        // 5. Filtered Pink Noise for parchment paper unfold / ribbon untie / shooting-star swoosh
        this.paperFilter = new Tone.Filter({
          type: 'bandpass',
          frequency: 1600,
          Q: 1.2,
        }).connect(this.reverb);

        this.paperNoise = new Tone.NoiseSynth({
          noise: { type: 'pink' },
          envelope: {
            attack: 0.04,
            decay: 0.24,
            sustain: 0.02,
            release: 0.22,
          },
        }).connect(this.paperFilter);
        this.paperNoise.volume.value = -20;

        // 6. Soft Distant Celestial Firework Pop & Stardust Crackle
        this.fireworkPop = new Tone.MembraneSynth({
          pitchDecay: 0.08,
          octaves: 3.2,
          oscillator: { type: 'sine' },
          envelope: {
            attack: 0.004,
            decay: 0.24,
            sustain: 0,
            release: 0.28,
          },
        }).connect(this.reverb);
        this.fireworkPop.volume.value = -18;

        this.crackleFilter = new Tone.Filter({
          type: 'highpass',
          frequency: 2800,
        }).connect(this.reverb);

        this.crackleNoise = new Tone.NoiseSynth({
          noise: { type: 'white' },
          envelope: {
            attack: 0.015,
            decay: 0.35,
            sustain: 0,
            release: 0.32,
          },
        }).connect(this.crackleFilter);
        this.crackleNoise.volume.value = -24;

        this.initialized = true;
      } catch {
        this.initialized = false;
      }
    }

    async _ensureReady() {
      if (!this._hasTone()) return false;
      try {
        await global.Tone.start();
        this._initToneGraph();
        if (global.Tone.context.state === 'suspended') {
          await global.Tone.context.resume();
        }
        return this.initialized;
      } catch {
        return false;
      }
    }

    async startMusic() {
      if (this.started) return;
      this.started = true;

      const ready = await this._ensureReady();

      if (!this.musicEnabled) return;

      if (this.customAudioUrl) {
        this.customAudioEl = new Audio(this.customAudioUrl);
        this.customAudioEl.loop = true;
        this.customAudioEl.volume = this.muted ? 0 : Math.min(1, this.volume);
        if (!this.muted) {
          this.customAudioEl.play().catch(() => {
            this.customAudioEl = null;
            if (ready) this._startToneMusicLoop();
          });
        }
        return;
      }

      if (ready) {
        this._startToneMusicLoop();
      }
    }

    _scheduleOneMelodyPass() {
      if (!this.initialized || this.muted || !this.musicEnabled) return;
      const startAt = global.Tone.now() + 0.55;
      for (const [beat, note, dur, bass] of MELODY_SEQUENCE) {
        const t = startAt + beat * BEAT_SECONDS;
        this.celesta.triggerAttackRelease(note, dur, t, 0.62);
        if (bass) {
          this.harp.triggerAttackRelease(bass, dur * 1.45, t + 0.02, 0.48);
        }
      }
    }

    _startToneMusicLoop() {
      if (this.bgmLoopTimer || !this.initialized) return;
      this._scheduleOneMelodyPass();
      this.bgmLoopTimer = window.setInterval(() => {
        if (!this.muted && this.musicEnabled && !this.customAudioEl) {
          this._scheduleOneMelodyPass();
        }
      }, LOOP_DURATION_SECONDS * 1000);
    }

    _canPlaySfx() {
      return !this.muted && this.sfxEnabled && this._hasTone();
    }

    // ------------------------------------------------------------------------
    // Rich Handcrafted Tone.js Sound Effects
    // ------------------------------------------------------------------------

    /** Wax seal release + parchment fold swoosh + ascending golden Fmaj9 harp glissando */
    async playUnsealChime() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const Tone = global.Tone;
      const now = Tone.now() + 0.02;

      // Soft parchment & wax-seal release swoosh
      const paperAt = this._safeTime('paper', 0.02);
      this.paperFilter.frequency.setValueAtTime(900, paperAt);
      this.paperFilter.frequency.exponentialRampToValueAtTime(2600, paperAt + 0.28);
      this.paperNoise.triggerAttackRelease('16n', paperAt, 0.55);

      // Ascending golden harp arpeggio
      const notes = ['F4', 'A4', 'C5', 'E5', 'G5', 'A5', 'C6'];
      notes.forEach((note, idx) => {
        this.harp.triggerAttackRelease(note, 1.35, now + 0.06 + idx * 0.075, 0.52);
        if (idx >= 3) {
          this.sparkleBell.triggerAttackRelease(note, 0.9, now + 0.10 + idx * 0.075, 0.32);
        }
      });
    }

    /** Ethereal ascending stardust shimmer synced to the 3D cake spiral genesis */
    async playSpiralRise() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const now = global.Tone.now() + 0.15;
      const sparkleNotes = ['C5', 'D5', 'F5', 'G5', 'A5', 'C6', 'D6', 'F6'];
      sparkleNotes.forEach((n, idx) => {
        const t = now + idx * 0.44;
        this.sparkleBell.triggerAttackRelease(n, 0.65, t, 0.22 + idx * 0.025);
      });
    }

    /** Radiant golden chord + crystalline crown twinkle when the cake completes */
    async playStarburstBloom() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const now = global.Tone.now() + 0.02;
      this.fanfare.triggerAttackRelease(['F4', 'A4', 'C5', 'G5'], 1.85, now, 0.44);
      ['C6', 'E6', 'G6', 'C7'].forEach((n, idx) => {
        this.sparkleBell.triggerAttackRelease(n, 0.85, now + 0.08 + idx * 0.08, 0.34);
      });
    }

    /** Soft distant celestial firework burst (gentle pop + shimmering tail) */
    async playFirework(softMini = false) {
      if (!this._canPlaySfx() || !this.initialized) return;
      try {
        const popAt = this._safeTime('fwPop', 0.01);
        this.fireworkPop.triggerAttackRelease(softMini ? 'G2' : 'D2', '16n', popAt, softMini ? 0.22 : 0.36);

        const crackAt = this._safeTime('fwCrackle', 0.04);
        this.crackleNoise.triggerAttackRelease('8n', crackAt, softMini ? 0.16 : 0.28);

        if (!softMini) {
          const twinkleNotes = ['C6', 'F6', 'A6'];
          const pick = twinkleNotes[Math.floor(Math.random() * twinkleNotes.length)];
          this.sparkleBell.triggerAttackRelease(pick, 0.45, crackAt + 0.06, 0.20);
        }
      } catch {
        // Ignore non-critical firework overlap
      }
    }

    /** Shooting-star whoosh + ascending magical bell triad when hanging a wish */
    async playWishSparkle() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const now = global.Tone.now() + 0.01;
      const swooshAt = this._safeTime('paper', 0.01);
      this.paperFilter.frequency.setValueAtTime(1200, swooshAt);
      this.paperFilter.frequency.exponentialRampToValueAtTime(4200, swooshAt + 0.26);
      this.paperNoise.triggerAttackRelease('16n', swooshAt, 0.36);

      ['C5', 'E5', 'G5', 'B5', 'C6'].forEach((n, idx) => {
        this.sparkleBell.triggerAttackRelease(n, 0.9, now + idx * 0.065, 0.42);
      });
    }

    /** Delicate stationery paper page-turn & warm welcome bell for Birthday Letter */
    async playPaperOpen() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const paperAt = this._safeTime('paper', 0.01);
      this.paperFilter.frequency.setValueAtTime(1800, paperAt);
      this.paperFilter.frequency.exponentialRampToValueAtTime(950, paperAt + 0.20);
      this.paperNoise.triggerAttackRelease('16n', paperAt, 0.42);

      this.harp.triggerAttackRelease(['F4', 'C5'], 1.1, paperAt + 0.05, 0.34);
    }

    /** Anticipatory silk ribbon flutter when opening Mystery Gift modal */
    async playGiftOpen() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const now = global.Tone.now() + 0.01;
      const paperAt = this._safeTime('paper', 0.01);
      this.paperFilter.frequency.setValueAtTime(1400, paperAt);
      this.paperFilter.frequency.exponentialRampToValueAtTime(2800, paperAt + 0.22);
      this.paperNoise.triggerAttackRelease('16n', paperAt, 0.40);

      ['G4', 'B4', 'D5'].forEach((n, idx) => {
        this.sparkleBell.triggerAttackRelease(n, 0.7, now + idx * 0.07, 0.32);
      });
    }

    /** Celebratory surprise fanfare + sparkling harp glissando when unveiling the Mystery Gift! */
    async playGiftReveal() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const now = global.Tone.now() + 0.01;
      const swooshAt = this._safeTime('paper', 0.01);
      this.paperFilter.frequency.setValueAtTime(1000, swooshAt);
      this.paperFilter.frequency.exponentialRampToValueAtTime(4800, swooshAt + 0.32);
      this.paperNoise.triggerAttackRelease('8n', swooshAt, 0.50);

      // Joyful sparkling Cmaj9 -> Fmaj9 surprise flourish!
      const gliss = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'E6'];
      gliss.forEach((n, idx) => {
        this.sparkleBell.triggerAttackRelease(n, 0.85, now + idx * 0.048, 0.44);
      });
      this.fanfare.triggerAttackRelease(['F4', 'A4', 'C5', 'E5', 'G5'], 2.1, now + 0.22, 0.56);
    }

    /** Soft interactive pentatonic celesta pluck when tapping the 3D cake */
    async playTapChime() {
      if (!this._canPlaySfx()) return;
      if (!(await this._ensureReady())) return;

      const pentatonic = ['C5', 'D5', 'F5', 'G5', 'A5', 'C6', 'D6', 'F6'];
      const pick = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      this.sparkleBell.triggerAttackRelease(pick, 0.75, global.Tone.now() + 0.01, 0.38);
    }

    /** Feather-light tactile click chime for medallion & UI buttons */
    async playUiClick() {
      if (!this._canPlaySfx() || !this.initialized) return;
      try {
        this.sparkleBell.triggerAttackRelease('A5', 0.18, global.Tone.now() + 0.01, 0.18);
      } catch {
        // Ignore
      }
    }

    isMuted() {
      return this.muted;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);

      if (this.customAudioEl) {
        this.customAudioEl.volume = this.muted ? 0 : Math.min(1, this.volume);
        if (this.muted) {
          this.customAudioEl.pause();
        } else if (this.musicEnabled) {
          this.customAudioEl.play().catch(() => {});
        }
      }

      if (this.initialized && this.masterGain) {
        if (!this.muted && global.Tone.context.state === 'suspended') {
          global.Tone.context.resume().catch(() => {});
        }
        this.masterGain.gain.rampTo(this.muted ? 0 : this.volume, 0.12);
        if (!this.muted && this.started && !this.customAudioEl && !this.bgmLoopTimer && this.musicEnabled) {
          this._startToneMusicLoop();
        }
      }
      return this.muted;
    }

    toggle() {
      return this.setMuted(!this.muted);
    }
  }

  global.BirthdayAudio = BirthdayAudio;
})(window);
