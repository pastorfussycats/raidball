/**
 * Wandering Cop — indestructible NPC that roams the level.
 *
 * Behavior:
 * - Patrols randomly around the map
 * - If hero gets too close (agro range), chases the hero
 * - If hero escapes beyond deagro range, returns to patrol
 * - Deals heavy contact damage but CANNOT be killed
 * - Different levels have different numbers of cops
 * - Announcer comments when cop notices you
 *
 * Design: Creates tension and no-go zones that shift during gameplay.
 * The cop is a large blue unit clearly visible from a distance.
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen } from '../core/isometric-renderer.js';
import { CharacterSprite, AnimState, angleToFacing } from '../core/sprite-animator.js';
import { randomRange, TWO_PI } from '../utils/math.js';

/** Cop AI state */
export enum CopState {
  PATROL = 'PATROL',
  CHASE = 'CHASE',
  RETURN = 'RETURN',
}

/** Cop configuration */
export interface ICopConfig {
  /** Range at which cop notices the hero and starts chasing */
  readonly agroRange: number;
  /** Range at which cop gives up the chase */
  readonly deagroRange: number;
  /** Patrol movement speed */
  readonly patrolSpeed: number;
  /** Chase movement speed */
  readonly chaseSpeed: number;
  /** Contact damage */
  readonly contactDamage: number;
}

const DEFAULT_COP_CONFIG: ICopConfig = {
  agroRange: 7.0,
  deagroRange: 14.0,
  patrolSpeed: 0.8,    // Slow patrol — not threatening from far
  chaseSpeed: 4.5,     // Very fast chase — hard to outrun
  contactDamage: 40,   // Deadly — 1/3 of hero's HP per hit
};

/**
 * Wandering Cop entity.
 */
export class WanderingCop {
  worldX: number;
  worldY: number;

  private _config: ICopConfig;
  private _state: CopState = CopState.PATROL;
  private _container: Container;
  private _charSprite: CharacterSprite;

  // Patrol state
  private _patrolTargetX: number;
  private _patrolTargetY: number;
  private _patrolTimer = 0;
  private _mapWidth: number;
  private _mapHeight: number;

  // Agro tracking
  private _wasChasing = false;

  /** Contact damage radius — large, boss-sized */
  readonly collisionRadius = 1.0;

  /** Donut immunity — cop ignores hero for this many seconds */
  private _passiveTimer = 0;
  private _isPassive = false;

  /** Siren animation timer */
  private _sirenTimer = 0;
  private _sirenGraphic: Graphics;

  constructor(startX: number, startY: number, mapWidth: number, mapHeight: number, config?: ICopConfig) {
    this.worldX = startX;
    this.worldY = startY;
    this._mapWidth = mapWidth;
    this._mapHeight = mapHeight;
    this._config = config ?? DEFAULT_COP_CONFIG;
    this._patrolTargetX = startX;
    this._patrolTargetY = startY;

    this._container = new Container();
    this._container.label = 'cop';

    // MASSIVE blue character — bigger than boss, unmistakable
    this._charSprite = new CharacterSprite({
      bodyColor: 0x1a3388,
      headColor: 0xeebb88,
      bodyWidth: 28,
      bodyHeight: 36,
      headRadius: 15,
      style: 'default',
      accentColor: 0x3355aa,
    });
    this._container.addChild(this._charSprite.container);

    // Animated siren light on top — flashes red/blue
    this._sirenGraphic = new Graphics();
    this._container.addChild(this._sirenGraphic);

    // "POLICE" bar indicator on body
    const label = new Graphics();
    label.rect(-14, -42, 28, 6);
    label.fill({ color: 0x1a3388 });
    label.rect(-12, -41, 24, 4);
    label.fill({ color: 0xffffff, alpha: 0.4 });
    this._container.addChild(label);
  }

  /** PixiJS display container */
  get displayContainer(): Container {
    return this._container;
  }

  /** Current AI state */
  get state(): CopState {
    return this._state;
  }

  /** Whether the cop just started chasing (for announcer trigger) */
  get justStartedChasing(): boolean {
    return this._state === CopState.CHASE && !this._wasChasing;
  }

  /** Whether the cop is in passive/donut mode */
  get isPassive(): boolean {
    return this._isPassive;
  }

  /**
   * Trigger donut immunity — cop goes passive for duration.
   * The cop immediately breaks agro and wanders off.
   */
  triggerDonutImmunity(duration = 20, heroX = 0, heroY = 0): void {
    this._isPassive = true;
    this._passiveTimer = duration;
    this._state = CopState.RETURN;

    // Flee AWAY from hero — pick a point in the opposite direction
    const dx = this.worldX - heroX;
    const dy = this.worldY - heroY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 0.1) {
      // Run away 20 units in opposite direction
      this._patrolTargetX = Math.max(5, Math.min(this._mapWidth - 5, this.worldX + (dx / dist) * 20));
      this._patrolTargetY = Math.max(5, Math.min(this._mapHeight - 5, this.worldY + (dy / dist) * 20));
    } else {
      this._pickNewPatrolTarget();
    }
  }

  /**
   * Update cop AI.
   */
  update(dt: number, heroX: number, heroY: number): void {
    this._wasChasing = this._state === CopState.CHASE;

    // Passive timer (donut immunity)
    if (this._isPassive) {
      this._passiveTimer -= dt;
      if (this._passiveTimer <= 0) {
        this._isPassive = false;
      }
    }

    const dx = heroX - this.worldX;
    const dy = heroY - this.worldY;
    const distToHero = Math.sqrt(dx * dx + dy * dy);

    // State transitions
    switch (this._state) {
      case CopState.PATROL:
        if (distToHero < this._config.agroRange && !this._isPassive) {
          this._state = CopState.CHASE;
        }
        break;
      case CopState.CHASE:
        // If passive (donut eaten), immediately stop chasing
        if (this._isPassive) {
          this._state = CopState.RETURN;
          this._pickNewPatrolTarget();
          break;
        }
        if (distToHero > this._config.deagroRange) {
          this._state = CopState.RETURN;
          this._pickNewPatrolTarget();
        }
        break;
      case CopState.RETURN:
        // Return to patrol area, then resume patrol
        const distToTarget = Math.sqrt(
          (this._patrolTargetX - this.worldX) ** 2 + (this._patrolTargetY - this.worldY) ** 2
        );
        if (distToTarget < 2) {
          this._state = CopState.PATROL;
        }
        // Re-agro if hero gets close while returning (but NOT if passive/donut)
        if (distToHero < this._config.agroRange * 0.8 && !this._isPassive) {
          this._state = CopState.CHASE;
        }
        break;
    }

    // Movement
    switch (this._state) {
      case CopState.PATROL:
        this._patrol(dt);
        break;
      case CopState.CHASE:
        this._chase(dt, heroX, heroY);
        break;
      case CopState.RETURN:
        this._moveToward(this._patrolTargetX, this._patrolTargetY, this._config.patrolSpeed, dt);
        break;
    }

    // Clamp to map
    this.worldX = Math.max(2, Math.min(this._mapWidth - 2, this.worldX));
    this.worldY = Math.max(2, Math.min(this._mapHeight - 2, this.worldY));

    // Update visual
    this._charSprite.update(dt);
  }

  /** Update visual position + siren animation */
  updateVisual(dt = 0.016): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);

    // Animate siren — flashes red/blue, faster when chasing
    this._sirenTimer += dt * (this._state === CopState.CHASE ? 12 : 4);
    const flash = Math.sin(this._sirenTimer) > 0;
    const isChasing = this._state === CopState.CHASE;

    this._sirenGraphic.clear();
    // Main siren light
    this._sirenGraphic.circle(0, -68, isChasing ? 5 : 3.5);
    this._sirenGraphic.fill({ color: flash ? 0x4488ff : 0xff2222, alpha: isChasing ? 0.9 : 0.6 });

    // Glow ring (larger when chasing)
    if (isChasing) {
      this._sirenGraphic.circle(0, -68, 8);
      this._sirenGraphic.stroke({ color: flash ? 0x4488ff : 0xff2222, width: 2, alpha: 0.3 });
      // Danger indicator ring around cop
      this._sirenGraphic.circle(0, 0, 20);
      this._sirenGraphic.stroke({ color: 0xff2222, width: 1, alpha: 0.15 + Math.sin(this._sirenTimer * 2) * 0.1 });
    }

    // Passive indicator (green glow when donut-calmed)
    if (this._isPassive) {
      this._sirenGraphic.circle(0, -68, 4);
      this._sirenGraphic.fill({ color: 0x44ff44, alpha: 0.6 });
    }
  }

  /** Check if hero is in contact range */
  isHeroInContact(heroX: number, heroY: number, heroRadius: number): boolean {
    const dx = heroX - this.worldX;
    const dy = heroY - this.worldY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    return dist < this.collisionRadius + heroRadius;
  }

  /** Get contact damage */
  get contactDamage(): number {
    return this._config.contactDamage;
  }

  private _patrol(dt: number): void {
    this._patrolTimer -= dt;
    if (this._patrolTimer <= 0) {
      this._pickNewPatrolTarget();
      this._patrolTimer = 3 + Math.random() * 5;
    }

    this._moveToward(this._patrolTargetX, this._patrolTargetY, this._config.patrolSpeed, dt);
    this._charSprite.state = AnimState.WALK;
  }

  private _chase(dt: number, heroX: number, heroY: number): void {
    // Burst-slow-burst pattern — surges then decelerates, creating a lunge feel
    // Uses a sine wave to oscillate between fast and slow
    const burstPhase = Math.sin(this._sirenTimer * 2);
    const speed = burstPhase > 0
      ? this._config.chaseSpeed * 1.3  // Fast burst
      : this._config.chaseSpeed * 0.4; // Slow recovery

    this._moveToward(heroX, heroY, speed, dt);
    this._charSprite.state = AnimState.WALK;
  }

  private _moveToward(targetX: number, targetY: number, speed: number, dt: number): void {
    const dx = targetX - this.worldX;
    const dy = targetY - this.worldY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 0.3) {
      this.worldX += (dx / dist) * speed * dt;
      this.worldY += (dy / dist) * speed * dt;
      const angle = Math.atan2(dy, dx);
      this._charSprite.facing = angleToFacing(angle);
    } else {
      this._charSprite.state = AnimState.IDLE;
    }
  }

  private _pickNewPatrolTarget(): void {
    this._patrolTargetX = randomRange(10, this._mapWidth - 10);
    this._patrolTargetY = randomRange(10, this._mapHeight - 10);
  }
}
