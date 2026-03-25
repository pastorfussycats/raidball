/**
 * Enemy Entity — poolable enemy with chase AI, HP tracking, and debuff state.
 *
 * All 6 mob types share this entity class. Behavior differences come
 * from stat values loaded from config.
 *
 * @see design/gdd/enemy-ai-system.md
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen } from '../core/isometric-renderer.js';
import { CharacterSprite, AnimState, angleToFacing } from '../core/sprite-animator.js';
import { HPBar } from '../ui/hp-bar.js';
import {
  CollisionLayer,
  ShapeType,
  generateEntityId,
  type ISpatialEntity,
  type CollisionShape,
} from '../core/spatial-hash.js';
import type { IPoolable } from '../core/object-pool.js';
import { SquashAnimation } from '../utils/animations.js';

/** Mob type identifier */
export enum MobType {
  BASIC = 'BASIC',
  FAST = 'FAST',
  MEATY = 'MEATY',
  RANGED = 'RANGED',
  MINIBOSS = 'MINIBOSS',
  BOSS = 'BOSS',
}

/** Mob config (loaded from mobs.json) */
export interface IMobConfig {
  readonly hp: number;
  readonly speed: number;
  readonly damage: number;
  readonly xpValue: number;
  readonly cashValue: number;
  readonly collisionRadius: number;
}

/** Color per mob type for placeholder sprites */
const MOB_COLORS: Record<MobType, number> = {
  [MobType.BASIC]: 0xcc4444,
  [MobType.FAST]: 0xcccc44,
  [MobType.MEATY]: 0x884422,
  [MobType.RANGED]: 0x8844cc,
  [MobType.MINIBOSS]: 0xff6600,
  [MobType.BOSS]: 0xff0000,
};

/** Size per mob type */
const MOB_SIZES: Record<MobType, number> = {
  [MobType.BASIC]: 8,
  [MobType.FAST]: 7,
  [MobType.MEATY]: 12,
  [MobType.RANGED]: 8,
  [MobType.MINIBOSS]: 16,
  [MobType.BOSS]: 24,
};

/**
 * Enemy entity — poolable, depth-sorted, with chase AI.
 */
export class EnemyEntity implements IPoolable, ISpatialEntity {
  active = false;

  // Identity
  mobType: MobType = MobType.BASIC;

  // Position
  worldX = 0;
  worldY = 0;

  // Stats
  currentHP = 10;
  maxHP = 10;
  moveSpeed = 1.5;
  contactDamage = 5;
  xpValue = 1;
  cashValue = 1;

  // Debuff state
  stunTimer = 0;
  slowMultiplier = 1;
  slowTimer = 0;
  knockbackVX = 0;
  knockbackVY = 0;
  knockbackTimer = 0;

  // Ranged attack state
  attackCooldown = 0;
  /** Set to true on the frame the ranged enemy wants to fire */
  wantsToFire = false;
  /** Range at which ranged enemies stop and shoot */
  attackRange = 5.0;
  /** Cooldown between ranged attacks */
  attackCooldownMax = 1.5;

  // Boss attack state machine
  /** Current boss phase: 'chase' | 'telegraph' | 'charge' | 'spread' */
  bossPhase: string = 'chase';
  bossPhaseTimer = 0;
  /** Set to true on the frame the boss fires a spread shot */
  bossWantsSpreadShot = false;
  /** Stored charge target position */
  bossChargeTargetX = 0;
  bossChargeTargetY = 0;

  // Spatial hash
  collisionShape: CollisionShape = {
    type: ShapeType.CIRCLE,
    offsetX: 0,
    offsetY: 0,
    radius: 0.3,
  };
  collisionLayer = CollisionLayer.ENEMY;
  entityId: number;

  // Visuals
  private _container: Container;
  private _charSprite: CharacterSprite;
  private _hpBar: HPBar;
  private _squash: SquashAnimation = new SquashAnimation();

  constructor() {
    this.entityId = generateEntityId();

    this._container = new Container();
    this._container.label = 'enemy';

    // Default sprite — will be reconfigured per mob type
    this._charSprite = new CharacterSprite({
      bodyColor: 0xcc4444,
      headColor: 0xaa3333,
      bodyWidth: 10,
      bodyHeight: 12,
      headRadius: 6,
    });
    this._container.addChild(this._charSprite.container);

    // HP bar (default regular — replaced on configure for bosses)
    this._hpBar = new HPBar('regular', false);
    this._hpBar.container.position.y = -28;
    this._container.addChild(this._hpBar.container);
  }

  /** PixiJS display container */
  get displayContainer(): Container {
    return this._container;
  }

  /** Squash animation reference */
  get squashAnimation(): SquashAnimation {
    return this._squash;
  }

  /** Whether the enemy is alive */
  get alive(): boolean {
    return this.active && this.currentHP > 0;
  }

  // --- IPoolable ---

  onSpawn(): void {
    this._container.visible = true;
    this._container.alpha = 1;
  }

  onDespawn(): void {
    this._container.visible = false;
    this._squash.cancel();
  }

  reset(): void {
    this.worldX = 0;
    this.worldY = 0;
    this.currentHP = 10;
    this.maxHP = 10;
    this.moveSpeed = 1.5;
    this.contactDamage = 5;
    this.xpValue = 1;
    this.cashValue = 1;
    this.stunTimer = 0;
    this.slowMultiplier = 1;
    this.slowTimer = 0;
    this.knockbackVX = 0;
    this.knockbackVY = 0;
    this.knockbackTimer = 0;
    this.mobType = MobType.BASIC;
    this.attackCooldown = 0;
    this.wantsToFire = false;
    this.bossPhase = 'chase';
    this.bossPhaseTimer = 3 + Math.random() * 2;
    this.bossWantsSpreadShot = false;
    this._hpBar.reset();
  }

  /**
   * Configure this enemy for a specific mob type with scaled stats.
   */
  configure(
    mobType: MobType,
    config: IMobConfig,
    spawnX: number,
    spawnY: number,
    scaleMult = 1.0
  ): void {
    this.mobType = mobType;
    this.worldX = spawnX;
    this.worldY = spawnY;
    this.maxHP = Math.floor(config.hp * scaleMult);
    this.currentHP = this.maxHP;
    this.moveSpeed = config.speed;
    this.contactDamage = Math.floor(config.damage * scaleMult);
    this.xpValue = config.xpValue;
    this.cashValue = config.cashValue;
    this.collisionShape = {
      type: ShapeType.CIRCLE,
      offsetX: 0,
      offsetY: 0,
      radius: config.collisionRadius,
    };

    // Update visual with mob-type-specific colors and sizes
    this._rebuildVisual(mobType);

    // Rebuild HP bar for boss/miniboss (always visible, larger)
    this._container.removeChild(this._hpBar.container);
    const isBoss = mobType === MobType.BOSS;
    const isMiniboss = mobType === MobType.MINIBOSS;
    const barSize = isBoss ? 'boss' : isMiniboss ? 'miniboss' : 'regular';
    this._hpBar = new HPBar(barSize, isBoss || isMiniboss);
    const headSize = MOB_SIZES[mobType];
    this._hpBar.container.position.y = -(headSize * 2 + 12);
    this._container.addChild(this._hpBar.container);

    // Start squash-on-land animation
    this._squash.start(this._charSprite.container);
  }

  /**
   * Update enemy AI — chase hero with obstacle avoidance.
   */
  updateAI(heroX: number, heroY: number, dt: number): void {
    if (!this.active) return;

    // Decrement debuff timers
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return; // Stunned — do nothing
    }

    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) {
        this.slowMultiplier = 1;
      }
    }

    // Knockback
    if (this.knockbackTimer > 0) {
      this.knockbackTimer -= dt;
      this.worldX += this.knockbackVX * dt;
      this.worldY += this.knockbackVY * dt;
      return;
    }

    // Clear fire flag each frame
    this.wantsToFire = false;

    const dx = heroX - this.worldX;
    const dy = heroY - this.worldY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angle = dist > 0.01 ? Math.atan2(dy, dx) : 0;

    // Tick attack cooldown
    if (this.attackCooldown > 0) {
      this.attackCooldown -= dt;
    }

    // Boss AI — state machine with attack patterns
    if (this.mobType === MobType.BOSS || this.mobType === MobType.MINIBOSS) {
      this.bossWantsSpreadShot = false;
      this.bossPhaseTimer -= dt;
      this._charSprite.facing = angleToFacing(angle);

      switch (this.bossPhase) {
        case 'chase': {
          // Chase hero for 3-5 seconds, then pick an attack
          if (dist > 0.5) {
            const nx = dx / dist;
            const ny = dy / dist;
            this.worldX += nx * this.moveSpeed * 1.5 * this.slowMultiplier * dt;
            this.worldY += ny * this.moveSpeed * 1.5 * this.slowMultiplier * dt;
            this._charSprite.state = AnimState.WALK;
          }
          if (this.bossPhaseTimer <= 0) {
            // Pick attack: charge or spread shot
            this.bossPhase = Math.random() < 0.5 ? 'telegraph-charge' : 'telegraph-spread';
            this.bossPhaseTimer = 0.6; // Telegraph duration
            this._charSprite.state = AnimState.IDLE;
          }
          break;
        }
        case 'telegraph-charge': {
          // Flash/pulse to warn player, then charge
          this._charSprite.state = AnimState.HIT; // Visual telegraph — flashing
          if (this.bossPhaseTimer <= 0) {
            this.bossPhase = 'charge';
            this.bossPhaseTimer = 0.8; // Charge duration
            this.bossChargeTargetX = heroX;
            this.bossChargeTargetY = heroY;
          }
          break;
        }
        case 'charge': {
          // Rush toward stored target position at high speed
          const cdx = this.bossChargeTargetX - this.worldX;
          const cdy = this.bossChargeTargetY - this.worldY;
          const cdist = Math.sqrt(cdx * cdx + cdy * cdy);
          if (cdist > 0.3) {
            const speed = this.moveSpeed * 5; // Very fast charge
            this.worldX += (cdx / cdist) * speed * dt;
            this.worldY += (cdy / cdist) * speed * dt;
            this._charSprite.state = AnimState.WALK;
          }
          if (this.bossPhaseTimer <= 0 || cdist <= 0.3) {
            this.bossPhase = 'chase';
            this.bossPhaseTimer = 3 + Math.random() * 2; // Chase again
          }
          break;
        }
        case 'telegraph-spread': {
          // Flash to warn, then fire spread shot
          this._charSprite.state = AnimState.HIT;
          if (this.bossPhaseTimer <= 0) {
            this.bossWantsSpreadShot = true;
            this.bossPhase = 'chase';
            this.bossPhaseTimer = 3 + Math.random() * 2;
          }
          break;
        }
      }
      this._charSprite.update(dt);
      return; // Skip normal AI
    }

    // Ranged enemies: stop at range and shoot
    if (this.mobType === MobType.RANGED && dist < this.attackRange && dist > 1.0) {
      // In range — face hero and try to fire
      this._charSprite.facing = angleToFacing(angle);
      this._charSprite.state = AnimState.IDLE;

      if (this.attackCooldown <= 0) {
        this.wantsToFire = true;
        this.attackCooldown = this.attackCooldownMax;
      }
    } else if (dist > 0.1) {
      // Chase toward hero
      const nx = dx / dist;
      const ny = dy / dist;
      this.worldX += nx * this.moveSpeed * this.slowMultiplier * dt;
      this.worldY += ny * this.moveSpeed * this.slowMultiplier * dt;

      this._charSprite.facing = angleToFacing(angle);
      this._charSprite.state = AnimState.WALK;
    } else {
      this._charSprite.state = AnimState.IDLE;
    }

    this._charSprite.update(dt);
  }

  /**
   * Take damage. Returns true if killed.
   */
  takeDamage(amount: number): boolean {
    if (!this.alive) return false;

    this.currentHP -= amount;

    // Flash hit state + show HP bar
    this._charSprite.state = AnimState.HIT;
    this._hpBar.onDamage();

    return this.currentHP <= 0;
  }

  /**
   * Apply knockback force.
   */
  applyKnockback(vx: number, vy: number, duration: number): void {
    this.knockbackVX = vx;
    this.knockbackVY = vy;
    this.knockbackTimer = duration;
  }

  /**
   * Update visual position from world coordinates.
   */
  updateVisual(dt = 0.016): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);
    this._squash.update(dt);
    this._hpBar.update(this.maxHP > 0 ? this.currentHP / this.maxHP : 0, dt);
  }

  /** Rebuild the visual for a mob type using CharacterSprite */
  /** Map mob type to character style */
  private static readonly MOB_STYLES: Record<MobType, string> = {
    [MobType.BASIC]: 'default',
    [MobType.FAST]: 'enemy-fast',
    [MobType.MEATY]: 'enemy-meaty',
    [MobType.RANGED]: 'enemy-ranged',
    [MobType.MINIBOSS]: 'enemy-boss',
    [MobType.BOSS]: 'enemy-boss',
  };

  private _rebuildVisual(mobType: MobType): void {
    this._container.removeChild(this._charSprite.container);

    const color = MOB_COLORS[mobType];
    const size = MOB_SIZES[mobType];
    const headColor = this._lighten(color, 1.2);
    const style = EnemyEntity.MOB_STYLES[mobType] ?? 'default';

    this._charSprite = new CharacterSprite({
      bodyColor: color,
      headColor,
      bodyWidth: size,
      bodyHeight: Math.floor(size * 1.3),
      headRadius: Math.floor(size * 0.7),
      style,
      accentColor: this._lighten(color, 1.4),
    });

    this._container.addChild(this._charSprite.container);
  }

  /** Lighten a hex color by a factor */
  private _lighten(color: number, factor: number): number {
    const r = Math.min(255, Math.floor(((color >> 16) & 0xff) * factor));
    const g = Math.min(255, Math.floor(((color >> 8) & 0xff) * factor));
    const b = Math.min(255, Math.floor((color & 0xff) * factor));
    return (r << 16) | (g << 8) | b;
  }
}
