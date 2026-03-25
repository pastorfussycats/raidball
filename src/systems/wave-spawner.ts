/**
 * Wave Spawner — drives the 15-minute difficulty curve.
 *
 * Controls what enemies spawn, when, where, and how many.
 * Reads elapsed time from game loop, respects concurrent entity cap.
 *
 * @see design/gdd/wave-spawner.md
 */
import { MobType, type IMobConfig } from '../entities/enemy-entity.js';
import { randomRange, TWO_PI, randomInCircle, weightedRandom } from '../utils/math.js';

/** Maximum concurrent enemies on screen */
const MAX_CONCURRENT_ENEMIES = 120;

/** Viewport radius for spawn distance calculation */
const VIEWPORT_RADIUS = 12;

/** Spawn rate table: enemies per second per minute */
const SPAWN_RATES: number[] = [
  0,    // minute 0 (not used)
  3.0,  // minute 1 — aggressive early, screen should feel populated
  3.5,  // minute 2
  4.0,  // minute 3
  4.5,  // minute 4
  4.5,  // minute 5
  5.0,  // minute 6
  5.5,  // minute 7
  6.0,  // minute 8
  6.5,  // minute 9
  7.0,  // minute 10
  8.0,  // minute 11
  9.0,  // minute 12 — ramping up
  10.0, // minute 13
  11.0, // minute 14 — peak chaos
  5.0,  // minute 15 (reduced for boss)
];

/** Composition weights per minute: [Basic, Fast, Meaty, Ranged] */
const COMPOSITIONS: number[][] = [
  [100, 0, 0, 0],       // minute 0
  [85, 15, 0, 0],       // minute 1 — sprinkle in fast enemies early
  [65, 30, 5, 0],       // minute 2 — introduce meaty sooner
  [55, 30, 15, 0],      // minute 3
  [45, 30, 20, 5],      // minute 4 — ranged appear sooner
  [40, 25, 20, 10],     // minute 5
  [35, 25, 20, 20],     // minute 6
  [35, 25, 20, 20],     // minute 7
  [30, 25, 25, 20],     // minute 8
  [30, 25, 25, 20],     // minute 9
  [30, 20, 25, 20],     // minute 10
  [30, 20, 25, 25],     // minute 11
  [25, 20, 30, 25],     // minute 12
  [25, 20, 30, 25],     // minute 13
  [25, 20, 30, 25],     // minute 14
  [25, 15, 35, 25],     // minute 15
];

const MOB_TYPES_ORDERED: MobType[] = [
  MobType.BASIC,
  MobType.FAST,
  MobType.MEATY,
  MobType.RANGED,
];

/** Stat scaling per minute (multiplicative) */
function scalingMultiplier(minute: number): number {
  // Exponential-ish scaling: 1.0 at minute 1, ~3.5 at minute 15
  // Gentle early, steep late — forces build investment
  return 1.0 + (minute - 1) * 0.12 + Math.pow(Math.max(0, minute - 8), 1.3) * 0.05;
}

/** Spawn request produced by the wave spawner */
export interface ISpawnRequest {
  readonly mobType: MobType;
  readonly worldX: number;
  readonly worldY: number;
  readonly scaleMult: number;
}

/** Flock spawn request */
export interface IFlockRequest {
  readonly count: number;
  readonly originX: number;
  readonly originY: number;
  readonly dirX: number;
  readonly dirY: number;
  readonly speed: number;
}

/**
 * Wave Spawner — produces spawn requests each frame based on
 * elapsed time and current enemy count.
 */
export class WaveSpawner {
  private _accumulator = 0;
  private _spawnCount = 0;
  private _minibossSpawnedMinutes: Set<number> = new Set();
  private _bossSpawned = false;
  private _flockTimer = 0;
  private _flockRequests: IFlockRequest[] = [];

  /** Total enemies spawned this run */
  get spawnCount(): number {
    return this._spawnCount;
  }

  /**
   * Update the spawner and produce spawn requests.
   *
   * @param dt - Delta time in seconds
   * @param elapsedTime - Total gameplay seconds
   * @param currentMinute - Current game minute (1-indexed)
   * @param activeEnemyCount - Current live enemies on screen
   * @param heroX - Hero world X (for spawn position calculation)
   * @param heroY - Hero world Y
   * @returns Array of spawn requests for this frame
   */
  update(
    dt: number,
    elapsedTime: number,
    currentMinute: number,
    activeEnemyCount: number,
    heroX: number,
    heroY: number
  ): ISpawnRequest[] {
    const requests: ISpawnRequest[] = [];

    // Clamp minute to valid range
    const minute = Math.min(Math.max(currentMinute, 1), 15);

    // Miniboss spawn at minutes 5 and 10 (once per minute)
    if ((minute === 5 || minute === 10) && !this._minibossSpawnedMinutes.has(minute)) {
      this._minibossSpawnedMinutes.add(minute);
      const pos = this._edgeSpawn(heroX, heroY);
      requests.push({
        mobType: MobType.MINIBOSS,
        worldX: pos.x,
        worldY: pos.y,
        scaleMult: scalingMultiplier(minute),
      });
      console.log(`[WaveSpawner] MINIBOSS spawned at minute ${minute}!`);
    }

    // Boss spawn at minute 15 (once)
    if (minute >= 15 && !this._bossSpawned) {
      this._bossSpawned = true;
      const pos = this._edgeSpawn(heroX, heroY);
      requests.push({
        mobType: MobType.BOSS,
        worldX: pos.x,
        worldY: pos.y,
        scaleMult: scalingMultiplier(minute),
      });
      console.log(`[WaveSpawner] BOSS spawned at minute ${minute}!`);
    }

    // Flock spawning — periodic swarms that fly across the screen
    this._flockTimer -= dt;
    if (this._flockTimer <= 0) {
      // Flock frequency increases with time: every 20s early, every 8s late
      const flockInterval = Math.max(8, 25 - minute * 1.2);
      this._flockTimer = flockInterval;

      // Only spawn flocks from minute 2 onward
      if (minute >= 2) {
        const flockSize = 8 + Math.floor(minute * 0.8); // 8-20 creatures
        const angle = Math.random() * TWO_PI;
        const dist = VIEWPORT_RADIUS + 5;
        const originX = heroX + Math.cos(angle) * dist;
        const originY = heroY + Math.sin(angle) * dist;

        // Fly toward hero area (with some spread)
        const targetAngle = angle + Math.PI + (Math.random() - 0.5) * 0.5;
        const dirX = Math.cos(targetAngle);
        const dirY = Math.sin(targetAngle);

        this._flockRequests.push({
          count: flockSize,
          originX, originY,
          dirX, dirY,
          speed: 4 + Math.random() * 2,
        });
      }
    }

    const spawnRate = SPAWN_RATES[minute] ?? 1.0;
    const composition = COMPOSITIONS[minute] ?? [100, 0, 0, 0];
    const scaleMult = scalingMultiplier(minute);

    // Accumulate spawn tokens
    this._accumulator += spawnRate * dt;

    // Spawn enemies while we have tokens and are under the cap
    while (this._accumulator >= 1.0) {
      this._accumulator -= 1.0;

      if (activeEnemyCount + requests.length >= MAX_CONCURRENT_ENEMIES) {
        break; // Cap reached — accumulator retains remaining value
      }

      // Pick mob type from composition
      const mobType = weightedRandom(MOB_TYPES_ORDERED, composition);

      // Pick spawn position at viewport edge
      const pos = this._pickSpawnPosition(heroX, heroY);

      requests.push({
        mobType,
        worldX: pos.x,
        worldY: pos.y,
        scaleMult,
      });

      this._spawnCount++;
    }

    return requests;
  }

  /** Whether the boss has been spawned this run */
  get bossSpawned(): boolean {
    return this._bossSpawned;
  }

  /** Get and clear pending flock requests */
  consumeFlockRequests(): IFlockRequest[] {
    const requests = [...this._flockRequests];
    this._flockRequests = [];
    return requests;
  }

  /** Reset for a new run */
  reset(): void {
    this._accumulator = 0;
    this._spawnCount = 0;
    this._minibossSpawnedMinutes.clear();
    this._bossSpawned = false;
  }

  /** Pick a spawn position at the viewport edge around the hero */
  private _pickSpawnPosition(heroX: number, heroY: number): { x: number; y: number } {
    // 60% chance of cluster spawn
    if (Math.random() < 0.6) {
      return this._clusterSpawn(heroX, heroY);
    }
    return this._edgeSpawn(heroX, heroY);
  }

  /** Spawn at random point on viewport edge */
  private _edgeSpawn(heroX: number, heroY: number): { x: number; y: number } {
    const angle = Math.random() * TWO_PI;
    const dist = VIEWPORT_RADIUS + randomRange(1.0, 3.0);
    return {
      x: heroX + Math.cos(angle) * dist,
      y: heroY + Math.sin(angle) * dist,
    };
  }

  /** Spawn in a cluster near viewport edge */
  private _clusterSpawn(heroX: number, heroY: number): { x: number; y: number } {
    const angle = Math.random() * TWO_PI;
    const dist = VIEWPORT_RADIUS + randomRange(1.0, 3.0);
    const center = {
      x: heroX + Math.cos(angle) * dist,
      y: heroY + Math.sin(angle) * dist,
    };
    const offset = randomInCircle(2.0);
    return {
      x: center.x + offset.x,
      y: center.y + offset.y,
    };
  }
}
