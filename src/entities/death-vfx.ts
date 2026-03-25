/**
 * Death VFX — burst of particles when an enemy dies.
 *
 * Poolable. Small colored particles expand outward and fade.
 * Color matches the enemy type.
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen } from '../core/isometric-renderer.js';
import type { IPoolable } from '../core/object-pool.js';
import { TWO_PI } from '../utils/math.js';

/** VFX duration in seconds */
const VFX_DURATION = 0.4;

/** Number of particles per burst */
const PARTICLE_COUNT = 8;

/** Burst speed in pixels per second */
const BURST_SPEED = 60;

/**
 * Death VFX — expanding particle burst.
 */
export class DeathVFX implements IPoolable {
  active = false;

  private _container: Container;
  private _particles: Graphics[] = [];
  private _velocities: Array<{ vx: number; vy: number }> = [];
  private _timer = 0;
  private _color = 0xcc4444;

  constructor() {
    this._container = new Container();
    this._container.label = 'death-vfx';

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = new Graphics();
      p.circle(0, 0, 2.5);
      p.fill({ color: 0xcc4444 });
      this._container.addChild(p);
      this._particles.push(p);
      this._velocities.push({ vx: 0, vy: 0 });
    }
  }

  /** PixiJS container */
  get displayContainer(): Container {
    return this._container;
  }

  /** Whether this VFX has expired */
  get expired(): boolean {
    return this._timer >= VFX_DURATION;
  }

  // --- IPoolable ---

  onSpawn(): void {
    this._container.visible = true;
    this._container.alpha = 1;
    this._timer = 0;
  }

  onDespawn(): void {
    this._container.visible = false;
  }

  reset(): void {
    this._timer = 0;
    for (const p of this._particles) {
      p.position.set(0, 0);
      p.alpha = 1;
    }
  }

  /**
   * Configure the burst at a world position.
   */
  configure(worldX: number, worldY: number, color: number): void {
    const screen = worldToScreen(worldX, worldY);
    this._container.position.set(screen.x, screen.y - 10);
    this._color = color;

    // Assign random burst directions
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * TWO_PI + (Math.random() - 0.5) * 0.5;
      const speed = BURST_SPEED * (0.6 + Math.random() * 0.4);
      this._velocities[i] = {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.5, // squash Y for iso feel
      };
      this._particles[i]!.position.set(0, 0);
      this._particles[i]!.clear();
      this._particles[i]!.circle(0, 0, 1.5 + Math.random() * 2);
      this._particles[i]!.fill({ color });
    }
  }

  /**
   * Update — expand particles outward and fade.
   * @returns true if expired
   */
  update(dt: number): boolean {
    this._timer += dt;
    const t = this._timer / VFX_DURATION;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this._particles[i]!;
      const v = this._velocities[i]!;

      // Move outward with deceleration
      const decay = 1 - t;
      p.position.x += v.vx * dt * decay;
      p.position.y += v.vy * dt * decay;

      // Fade out
      p.alpha = 1 - t;

      // Shrink
      const scale = 1 - t * 0.5;
      p.scale.set(scale);
    }

    return this._timer >= VFX_DURATION;
  }
}
