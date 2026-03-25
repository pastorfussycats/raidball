/**
 * Animation utilities — pickup bob, squash-on-land, and other
 * sprite depth cue animations.
 *
 * @see design/gdd/isometric-renderer.md (Sprite Depth Cues section)
 */
import { Container } from 'pixi.js';
import { lerp } from './math.js';

/** Pickup bob speed (oscillations per second) — gentle float */
const BOB_SPEED = 1.2;

/** Pickup bob amplitude in pixels */
const BOB_AMPLITUDE = 2.5;

/** Squash-on-land total duration in seconds */
const SQUASH_DURATION = 0.15;

/**
 * Calculate pickup bob offset for the current time.
 * Shadow stays grounded while sprite bobs.
 *
 * @param elapsedTime - Total elapsed time in seconds
 * @returns Y offset in pixels (add to sprite's visual Y)
 */
export function pickupBobOffset(elapsedTime: number): number {
  return Math.sin(elapsedTime * BOB_SPEED * Math.PI * 2) * BOB_AMPLITUDE;
}

/** Squash-on-land animation state */
export class SquashAnimation {
  private _timer = -1; // -1 = inactive
  private _target: Container | null = null;

  /** Whether the animation is currently playing */
  get active(): boolean {
    return this._timer >= 0 && this._timer < SQUASH_DURATION;
  }

  /**
   * Start the squash animation on a sprite container.
   */
  start(target: Container): void {
    this._target = target;
    this._timer = 0;
  }

  /**
   * Update the animation. Call every frame.
   * @param dt - Delta time in seconds
   */
  update(dt: number): void {
    if (!this.active || !this._target) return;

    this._timer += dt;
    const t = Math.min(this._timer / SQUASH_DURATION, 1);

    let scaleX: number;
    let scaleY: number;

    if (t < 0.33) {
      // Phase 1: Airborne → Impact (stretch → squash)
      const p = t / 0.33;
      scaleX = lerp(0.9, 1.2, p);
      scaleY = lerp(1.1, 0.8, p);
    } else if (t < 0.66) {
      // Phase 2: Impact → Settle (squash → normal)
      const p = (t - 0.33) / 0.33;
      scaleX = lerp(1.2, 1.0, p);
      scaleY = lerp(0.8, 1.0, p);
    } else {
      // Phase 3: Settled
      scaleX = 1.0;
      scaleY = 1.0;
    }

    this._target.scale.set(scaleX, scaleY);

    // Clean up when done
    if (t >= 1) {
      this._target.scale.set(1, 1);
      this._timer = -1;
      this._target = null;
    }
  }

  /** Reset without finishing */
  cancel(): void {
    if (this._target) {
      this._target.scale.set(1, 1);
    }
    this._timer = -1;
    this._target = null;
  }
}
