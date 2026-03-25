/**
 * Audio Manager — centralized sound playback via Howler.js.
 *
 * Manages sound pools for rapid-fire SFX (weapon hits, pickups),
 * handles volume categories (SFX, Music, UI), and provides
 * a simple event-based API for other systems.
 *
 * For Sprint 4: uses procedurally generated Web Audio tones
 * as placeholder SFX until real audio assets are created.
 *
 * @see design/gdd/audio-manager (future)
 */

/** Sound categories with independent volume */
export enum SoundCategory {
  SFX = 'SFX',
  MUSIC = 'MUSIC',
  UI = 'UI',
}

/** Sound event types */
export enum SoundEvent {
  // Combat
  WEAPON_HIT = 'WEAPON_HIT',
  WEAPON_FIRE_PROJECTILE = 'WEAPON_FIRE_PROJECTILE',
  WEAPON_MELEE_SWING = 'WEAPON_MELEE_SWING',
  ENEMY_DEATH = 'ENEMY_DEATH',
  HERO_HIT = 'HERO_HIT',
  BOSS_SPAWN = 'BOSS_SPAWN',

  // Pickups
  PICKUP_XP = 'PICKUP_XP',
  PICKUP_COIN = 'PICKUP_COIN',
  PICKUP_FOOD = 'PICKUP_FOOD',

  // UI
  LEVEL_UP = 'LEVEL_UP',
  CHOICE_SELECT = 'CHOICE_SELECT',
  EVOLUTION = 'EVOLUTION',
  BREAKABLE_DESTROY = 'BREAKABLE_DESTROY',
  ACHIEVEMENT = 'ACHIEVEMENT',
}

/** AudioContext for procedural SFX */
let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

/** Volume levels per category — music lower by default for ambient feel */
const volumes: Record<SoundCategory, number> = {
  [SoundCategory.SFX]: 0.3,
  [SoundCategory.MUSIC]: 0.3,
  [SoundCategory.UI]: 0.4,
};

/** Whether audio has been unlocked by user interaction */
let audioUnlocked = false;

/**
 * Simple procedural tone generator for placeholder SFX.
 * Creates short synthesized sounds via Web Audio API.
 */
function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 0.15,
  pitchDecay = 0
): void {
  if (!audioUnlocked) return;

  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (pitchDecay !== 0) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, frequency + pitchDecay),
        ctx.currentTime + duration
      );
    }

    gain.gain.setValueAtTime(volume * volumes[SoundCategory.SFX], ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Silently fail if audio isn't available
  }
}

/**
 * Audio Manager — play sounds by event type.
 */
export class AudioManager {
  private _enabled = true;
  private _lastPlayTime: Map<SoundEvent, number> = new Map();

  /** Background music (HTML5 Audio for streaming) */
  private _music: HTMLAudioElement | null = null;
  private _currentMusicSrc = '';

  /** Minimum time between same sound (prevents audio spam) */
  private static readonly MIN_INTERVAL_MS = 50;

  constructor() {
    // Unlock audio on first user interaction
    const unlock = (): void => {
      if (!audioUnlocked) {
        audioUnlocked = true;
        // Resume audio context if suspended
        if (audioCtx?.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        // Start music if it was queued before unlock — with fade-in
        if (this._music && this._music.paused) {
          this._music.volume = 0;
          this._music.play().catch(() => {});
          this._fadeIn(this._music, 2.0);
        }
      }
    };
    window.addEventListener('click', unlock, { once: false });
    window.addEventListener('keydown', unlock, { once: false });
    window.addEventListener('touchstart', unlock, { once: false });
  }

  /** Enable/disable all audio */
  set enabled(value: boolean) {
    this._enabled = value;
    if (this._music) {
      if (value) {
        this._music.play().catch(() => {});
      } else {
        this._music.pause();
      }
    }
  }

  /** Set volume for a category (0-1) */
  setVolume(category: SoundCategory, volume: number): void {
    volumes[category] = Math.max(0, Math.min(1, volume));
    // Apply music volume immediately
    if (category === SoundCategory.MUSIC && this._music) {
      this._music.volume = volume;
    }
  }

  /**
   * Play background music (loops) with fade-in. Pass empty string to stop.
   */
  playMusic(src: string): void {
    if (src === this._currentMusicSrc && this._music) return;

    // Fade out current music then switch
    if (this._music) {
      const old = this._music;
      this._fadeOut(old, 0.5, () => {
        old.pause();
        old.src = '';
      });
      this._music = null;
    }

    if (!src) {
      this._currentMusicSrc = '';
      return;
    }

    this._currentMusicSrc = src;
    this._music = new Audio(src);
    this._music.loop = true;
    this._music.volume = 0; // Start silent for fade-in

    if (audioUnlocked && this._enabled) {
      this._music.play().catch(() => {});
      this._fadeIn(this._music, 2.0); // 2-second fade in
    }
  }

  /** Fade an audio element in over duration seconds */
  private _fadeIn(el: HTMLAudioElement, duration: number): void {
    const targetVol = volumes[SoundCategory.MUSIC];
    const step = 50; // ms per step
    const steps = (duration * 1000) / step;
    const increment = targetVol / steps;
    let current = 0;
    const interval = setInterval(() => {
      current += increment;
      if (current >= targetVol) {
        el.volume = targetVol;
        clearInterval(interval);
      } else {
        el.volume = current;
      }
    }, step);
  }

  /** Fade an audio element out over duration seconds */
  private _fadeOut(el: HTMLAudioElement, duration: number, onDone?: () => void): void {
    const startVol = el.volume;
    const step = 50;
    const steps = (duration * 1000) / step;
    const decrement = startVol / steps;
    let current = startVol;
    const interval = setInterval(() => {
      current -= decrement;
      if (current <= 0) {
        el.volume = 0;
        clearInterval(interval);
        onDone?.();
      } else {
        el.volume = current;
      }
    }, step);
  }

  /** Stop background music */
  stopMusic(): void {
    this.playMusic('');
  }

  /**
   * Play a sound event.
   */
  play(event: SoundEvent): void {
    if (!this._enabled || !audioUnlocked) return;

    // Throttle rapid-fire sounds
    const now = performance.now();
    const lastTime = this._lastPlayTime.get(event) ?? 0;
    if (now - lastTime < AudioManager.MIN_INTERVAL_MS) return;
    this._lastPlayTime.set(event, now);

    switch (event) {
      case SoundEvent.WEAPON_HIT:
        playTone(800, 0.05, 'square', 0.08, -400);
        break;
      case SoundEvent.WEAPON_FIRE_PROJECTILE:
        playTone(600, 0.08, 'sawtooth', 0.1, -300);
        break;
      case SoundEvent.WEAPON_MELEE_SWING:
        playTone(200, 0.12, 'sawtooth', 0.12, 400);
        break;
      case SoundEvent.ENEMY_DEATH:
        playTone(300, 0.15, 'square', 0.1, -200);
        break;
      case SoundEvent.HERO_HIT:
        playTone(150, 0.2, 'sawtooth', 0.15, -100);
        break;
      case SoundEvent.BOSS_SPAWN:
        playTone(80, 0.6, 'sawtooth', 0.2, 40);
        break;
      case SoundEvent.PICKUP_XP:
        playTone(1200, 0.06, 'sine', 0.08, 400);
        break;
      case SoundEvent.PICKUP_COIN:
        playTone(1400, 0.08, 'sine', 0.1, 200);
        break;
      case SoundEvent.PICKUP_FOOD:
        playTone(800, 0.1, 'sine', 0.1, 400);
        break;
      case SoundEvent.LEVEL_UP:
        // Two-note chime
        playTone(800, 0.15, 'sine', 0.15, 0);
        setTimeout(() => playTone(1200, 0.2, 'sine', 0.15, 0), 100);
        break;
      case SoundEvent.CHOICE_SELECT:
        playTone(1000, 0.1, 'sine', 0.12, 200);
        break;
      case SoundEvent.EVOLUTION:
        // Rising triumphant chord
        playTone(400, 0.3, 'sine', 0.12, 0);
        setTimeout(() => playTone(600, 0.3, 'sine', 0.12, 0), 80);
        setTimeout(() => playTone(800, 0.4, 'sine', 0.15, 0), 160);
        break;
      case SoundEvent.BREAKABLE_DESTROY:
        playTone(200, 0.1, 'square', 0.08, -150);
        break;
      case SoundEvent.ACHIEVEMENT:
        // Diamond ting — bright crystalline chime, satisfying and loud
        playTone(1800, 0.08, 'sine', 0.2, 0);
        setTimeout(() => playTone(2400, 0.1, 'sine', 0.2, 0), 60);
        setTimeout(() => playTone(3200, 0.15, 'sine', 0.18, 400), 120);
        setTimeout(() => playTone(2400, 0.25, 'sine', 0.12, -200), 200);
        break;
    }
  }
}
