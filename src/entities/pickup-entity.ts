/**
 * Pickup Entity — collectible drops from dead enemies.
 *
 * DNA gems (XP), cash coins, and food (healing). Uses object pool,
 * bobs when idle, magnets toward hero when in pickup range.
 *
 * @see design/gdd/loot-pickup-system.md
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen } from '../core/isometric-renderer.js';
import {
  CollisionLayer,
  ShapeType,
  generateEntityId,
  type ISpatialEntity,
  type CollisionShape,
} from '../core/spatial-hash.js';
import type { IPoolable } from '../core/object-pool.js';
import { pickupBobOffset } from '../utils/animations.js';

/** Pickup type */
export enum PickupType {
  DNA_SMALL = 'DNA_SMALL',
  CASH_COIN = 'CASH_COIN',
  FOOD_SMALL = 'FOOD_SMALL',
  // Boosters
  BOOSTER_SPEED = 'BOOSTER_SPEED',     // Speed shoes — temporary speed boost
  BOOSTER_MAGNET = 'BOOSTER_MAGNET',   // Magnet — sucks up all DNA on screen
  BOOSTER_TRUFFLE = 'BOOSTER_TRUFFLE', // Truffle pig — sucks up all gold on screen
  BOOSTER_POISON = 'BOOSTER_POISON',   // Poison bomb — kills all regular enemies on screen
  DONUT = 'DONUT',                     // Cop immunity donut
}

/** Burst friction per frame (velocity decay) */
const BURST_FRICTION = 0.88;

/** Magnet base speed (world units per second) — ramps up over time */
const MAGNET_BASE_SPEED = 6;

/** Magnet speed ramp per second of magnet time */
const MAGNET_RAMP = 20;

/** Collection distance (world units) */
const COLLECT_DISTANCE = 0.3;

/** Visual config per pickup type */
const PICKUP_VISUALS: Record<PickupType, { color: number; size: number }> = {
  [PickupType.DNA_SMALL]: { color: 0x66bbff, size: 5 },   // Light blue glow orb
  [PickupType.CASH_COIN]: { color: 0x55bb55, size: 7 },   // Cash green (bigger)
  [PickupType.FOOD_SMALL]: { color: 0xff4444, size: 5 },
  [PickupType.BOOSTER_SPEED]: { color: 0x44ff44, size: 5 },
  [PickupType.BOOSTER_MAGNET]: { color: 0xff44ff, size: 5 },
  [PickupType.BOOSTER_TRUFFLE]: { color: 0xffaa88, size: 5 },
  [PickupType.BOOSTER_POISON]: { color: 0xaa44ff, size: 6 },
  [PickupType.DONUT]: { color: 0xdd8844, size: 10 },
};

/**
 * Pickup entity — poolable, bobs, magnets toward hero.
 */
export class PickupEntity implements IPoolable, ISpatialEntity {
  active = false;

  // Type and value
  pickupType: PickupType = PickupType.DNA_SMALL;
  value = 1;

  // World position
  worldX = 0;
  worldY = 0;

  // Burst velocity (from death spawn animation)
  private _velX = 0;
  private _velY = 0;

  // Magnet state
  private _magnetActive = false;

  /** Activate magnet pull toward hero */
  set magnetActive(v: boolean) { this._magnetActive = v; }
  private _magnetTime = 0;

  // Lifetime tracking for bob animation
  private _age = 0;

  // Spatial hash
  collisionShape: CollisionShape = {
    type: ShapeType.CIRCLE,
    offsetX: 0,
    offsetY: 0,
    radius: 0.25,
  };
  collisionLayer = CollisionLayer.PICKUP;
  entityId: number;

  // Visuals
  private _container: Container;
  private _spriteGraphic: Graphics;
  private _shadowGraphic: Graphics;

  constructor() {
    this.entityId = generateEntityId();

    this._container = new Container();
    this._container.label = 'pickup';

    // Shadow (stays grounded)
    this._shadowGraphic = new Graphics();
    this._shadowGraphic.ellipse(0, 0, 4, 2);
    this._shadowGraphic.fill({ color: 0x000000, alpha: 0.15 });
    this._container.addChild(this._shadowGraphic);

    // Sprite (bobs up and down)
    this._spriteGraphic = new Graphics();
    this._spriteGraphic.circle(0, -6, 4);
    this._spriteGraphic.fill({ color: 0x44aaff });
    this._container.addChild(this._spriteGraphic);
  }

  /** PixiJS display container */
  get displayContainer(): Container {
    return this._container;
  }

  // --- IPoolable ---

  onSpawn(): void {
    this._container.visible = true;
    this._container.alpha = 1;
    this._age = 0;
    this._magnetActive = false;
    this._magnetTime = 0;
  }

  onDespawn(): void {
    this._container.visible = false;
  }

  reset(): void {
    this.worldX = 0;
    this.worldY = 0;
    this._velX = 0;
    this._velY = 0;
    this._age = 0;
    this.pickupType = PickupType.DNA_SMALL;
    this.value = 1;
    this._magnetActive = false;
    this._magnetTime = 0;
  }

  /**
   * Configure this pickup after acquiring from pool.
   */
  configure(
    type: PickupType,
    value: number,
    spawnX: number,
    spawnY: number,
    burstAngle: number,
    burstSpeed: number
  ): void {
    this.pickupType = type;
    this.value = value;
    this.worldX = spawnX;
    this.worldY = spawnY;
    this._velX = Math.cos(burstAngle) * burstSpeed;
    this._velY = Math.sin(burstAngle) * burstSpeed;

    // Update visual with distinct shapes per type
    const vis = PICKUP_VISUALS[type];
    const g = this._spriteGraphic;
    g.clear();

    switch (type) {
      case PickupType.CASH_COIN: {
        // Cash stack 💵 — 3D brick of green bills with depth shading
        const isBig = value >= 50;
        const s = isBig ? vis.size + 3 : vis.size;
        const billCount = isBig ? 5 : 3;
        const stackH = billCount * 1.6;
        const baseY = -4;

        // Side face (dark green — gives 3D depth)
        g.moveTo(-s, baseY);
        g.lineTo(-s, baseY - stackH);
        g.lineTo(-s + 2, baseY - stackH - 1.5);
        g.lineTo(-s + 2, baseY - 1.5);
        g.closePath();
        g.fill({ color: 0x225522 });

        // Top face (lighter — angled top of the brick)
        g.moveTo(-s, baseY - stackH);
        g.lineTo(-s + 2, baseY - stackH - 1.5);
        g.lineTo(s + 2, baseY - stackH - 1.5);
        g.lineTo(s, baseY - stackH);
        g.closePath();
        g.fill({ color: 0x55cc55 });

        // Front face (the main visible stack)
        for (let b = 0; b < billCount; b++) {
          const yOff = baseY - b * 1.6;
          const shade = b === billCount - 1 ? 0x44bb44 : (0x2a8a2a + b * 0x081008);
          g.rect(-s, yOff - 1.6, s * 2, 1.6);
          g.fill({ color: Math.min(shade, 0x44bb44) });
          // Bill edge line
          g.moveTo(-s, yOff);
          g.lineTo(s, yOff);
          g.stroke({ color: 0x1a6a1a, width: 0.4, alpha: 0.5 });
        }

        // Front face border
        g.rect(-s, baseY - stackH, s * 2, stackH);
        g.stroke({ color: 0x338833, width: 0.8 });

        // $ symbol on front face
        const midY = baseY - stackH / 2;
        g.moveTo(0, midY - 2.5);
        g.lineTo(0, midY + 2);
        g.stroke({ color: 0xaaffaa, width: isBig ? 1.5 : 1 });
        g.moveTo(-2, midY - 1);
        g.lineTo(2, midY - 1);
        g.stroke({ color: 0x88dd88, width: 0.7 });
        g.moveTo(-2, midY + 0.5);
        g.lineTo(2, midY + 0.5);
        g.stroke({ color: 0x88dd88, width: 0.7 });

        // Glow for big stacks
        if (isBig) {
          g.circle(0, midY, s + 3);
          g.fill({ color: 0x66ff66, alpha: 0.06 });
        }
        break;
      }
      case PickupType.DNA_SMALL: {
        // Light blue glow orb — soft bouncing light, mostly glow not solid
        const s = vis.size;
        // Wide outer bloom (barely visible, large)
        g.circle(0, -7, s + 5);
        g.fill({ color: 0x3388cc, alpha: 0.04 });
        // Outer glow haze
        g.circle(0, -7, s + 3);
        g.fill({ color: 0x44aaee, alpha: 0.08 });
        // Mid glow ring
        g.circle(0, -7, s + 1.5);
        g.fill({ color: 0x55bbff, alpha: 0.14 });
        // Inner glow
        g.circle(0, -7, s);
        g.fill({ color: 0x77ccff, alpha: 0.25 });
        // Soft bright core (this is the visible "ball")
        g.circle(0, -7, s - 1.5);
        g.fill({ color: 0x99ddff, alpha: 0.5 });
        // Hot white center (tiny, gives the glow a focal point)
        g.circle(0, -7, 1.5);
        g.fill({ color: 0xddeeff, alpha: 0.75 });
        break;
      }
      case PickupType.FOOD_SMALL: {
        // Chicken leg shape
        const s = vis.size;
        // Leg bone (tan stick)
        g.roundRect(-1, -4, 2, s + 2, 1);
        g.fill({ color: 0xeedd99 });
        // Meat (brown drumstick)
        g.ellipse(0, -s - 3, s - 1, s);
        g.fill({ color: 0xcc6633 });
        // Highlight
        g.ellipse(-1, -s - 4, s - 2.5, s - 1.5);
        g.fill({ color: 0xdd8844, alpha: 0.6 });
        break;
      }
      case PickupType.BOOSTER_SPEED: {
        // Speed shoes — green boot shape
        const s = vis.size;
        g.roundRect(-s + 1, -s - 4, s * 2 - 2, s + 2, 2);
        g.fill({ color: 0x44cc44 });
        g.roundRect(-s + 2, -3, s - 1, 3, 1);
        g.fill({ color: 0x338833 });
        // Wing/speed line
        g.moveTo(s - 1, -s - 2);
        g.lineTo(s + 2, -s - 4);
        g.stroke({ color: 0xaaffaa, width: 1.5 });
        break;
      }
      case PickupType.BOOSTER_MAGNET: {
        // Magnet — U shape
        const s = vis.size;
        g.moveTo(-s + 1, -s - 4);
        g.lineTo(-s + 1, -2);
        g.arc(0, -2, s - 1, Math.PI, 0);
        g.lineTo(s - 1, -s - 4);
        g.stroke({ color: 0xff44ff, width: 2.5 });
        // Tips colored
        g.rect(-s, -s - 4, 3, 3);
        g.fill({ color: 0xff0000 });
        g.rect(s - 3, -s - 4, 3, 3);
        g.fill({ color: 0x4444ff });
        break;
      }
      case PickupType.BOOSTER_TRUFFLE: {
        // Truffle pig — round pink body with snout
        const s = vis.size;
        g.circle(0, -s - 1, s - 1);
        g.fill({ color: 0xffaa88 });
        // Snout
        g.ellipse(0, -s + 1, s * 0.5, s * 0.3);
        g.fill({ color: 0xff8866 });
        // Eyes
        g.circle(-2, -s - 2, 0.8);
        g.fill({ color: 0x222222 });
        g.circle(2, -s - 2, 0.8);
        g.fill({ color: 0x222222 });
        // Ears
        g.circle(-s + 2, -s - s + 2, 2);
        g.fill({ color: 0xffaa88 });
        g.circle(s - 2, -s - s + 2, 2);
        g.fill({ color: 0xffaa88 });
        break;
      }
      case PickupType.BOOSTER_POISON: {
        // Poison bomb — skull and crossbones vibe
        const s = vis.size;
        g.circle(0, -s - 1, s);
        g.fill({ color: 0x8833cc });
        // Skull face
        g.circle(-2, -s - 2, 1.2);
        g.fill({ color: 0xffffff });
        g.circle(2, -s - 2, 1.2);
        g.fill({ color: 0xffffff });
        g.rect(-1, -s + 1, 2, 2);
        g.fill({ color: 0xffffff });
        // Glow ring
        g.circle(0, -s - 1, s + 1);
        g.stroke({ color: 0xaa44ff, width: 1, alpha: 0.5 });
        break;
      }
      case PickupType.DONUT: {
        // Donut — brown ring with pink frosting + sprinkles
        const s = vis.size;
        // Outer ring (dough)
        g.circle(0, -s - 1, s);
        g.fill({ color: 0xdd8844 });
        // Inner hole
        g.circle(0, -s - 1, s * 0.35);
        g.fill({ color: 0xc4aa88, alpha: 0.6 }); // Shows through to ground
        // Pink frosting on top half
        g.arc(0, -s - 1, s - 0.5, Math.PI, 0);
        g.fill({ color: 0xff88aa });
        // Sprinkles
        for (let sp = 0; sp < 4; sp++) {
          const sx = (Math.random() - 0.5) * s * 1.2;
          const sy = -s - 1 + (Math.random() - 0.5) * s * 0.6;
          const sprinkleColor = [0xffff44, 0x44ff44, 0x4488ff, 0xff4444][sp]!;
          g.rect(sx - 0.5, sy - 1, 1, 2);
          g.fill({ color: sprinkleColor });
        }
        // Glow ring to make it very visible
        g.circle(0, -s - 1, s + 2);
        g.stroke({ color: 0xffcc88, width: 1.5, alpha: 0.4 });
        break;
      }
      default: {
        g.circle(0, -6, vis.size);
        g.fill({ color: vis.color });
      }
    }
  }

  /**
   * Update pickup physics — burst decay, magnet pull, bob.
   *
   * @returns true if pickup should be collected (close enough to hero)
   */
  /** Whether this pickup type is persistent (no magnet, no burst, stays in place) */
  private get _isPersistent(): boolean {
    return this.pickupType === PickupType.DONUT;
  }

  update(dt: number, heroX: number, heroY: number, pickupRange: number): boolean {
    this._age += dt;

    // Persistent pickups (donuts) don't move — just check direct contact
    if (this._isPersistent) {
      const dx = heroX - this.worldX;
      const dy = heroY - this.worldY;
      const distSq = dx * dx + dy * dy;
      return distSq < 1.0; // 1.0u collect radius for persistent pickups (donuts)
    }

    // Burst velocity decay
    if (Math.abs(this._velX) > 0.01 || Math.abs(this._velY) > 0.01) {
      this._velX *= BURST_FRICTION;
      this._velY *= BURST_FRICTION;
      this.worldX += this._velX * dt;
      this.worldY += this._velY * dt;
    }

    // Distance to hero
    const dx = heroX - this.worldX;
    const dy = heroY - this.worldY;
    const distSq = dx * dx + dy * dy;

    // Check magnet range
    if (distSq < pickupRange * pickupRange) {
      this._magnetActive = true;
    }

    // Magnet pull — direct seek toward hero, speed ramps up over time
    if (this._magnetActive) {
      this._magnetTime += dt;
      const dist = Math.sqrt(distSq);

      if (dist > 0.01) {
        // Speed increases the longer magnet is active — starts gentle, gets fast
        const speed = MAGNET_BASE_SPEED + this._magnetTime * MAGNET_RAMP;
        const moveAmount = Math.min(speed * dt, dist); // don't overshoot
        const nx = dx / dist;
        const ny = dy / dist;
        this.worldX += nx * moveAmount;
        this.worldY += ny * moveAmount;
      }

      // Collection check
      if (distSq < COLLECT_DISTANCE * COLLECT_DISTANCE) {
        return true;
      }
    }

    return false;
  }

  /**
   * Update visual position with bob animation.
   */
  updateVisual(elapsedTime: number): void {
    const screen = worldToScreen(this.worldX, this.worldY);
    this._container.position.set(screen.x, screen.y);

    // Bob the sprite, shadow stays grounded
    const bobY = pickupBobOffset(elapsedTime + this._age);
    this._spriteGraphic.position.y = bobY;
  }
}
