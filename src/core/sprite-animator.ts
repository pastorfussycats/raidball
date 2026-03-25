/**
 * Sprite Animator — programmatic directional sprites with walk cycles.
 *
 * Draws placeholder character sprites using Graphics primitives
 * with 4-direction facing and simple walk animation. This system
 * proves out the animation pipeline — when real sprite sheets arrive,
 * we swap Graphics draws for Sprite texture frames.
 *
 * Directions use isometric-friendly 4-way: down-right, down-left,
 * up-left, up-right (matching the diamond grid axes).
 */
import { Container, Graphics } from 'pixi.js';

/** Animation facing direction (isometric 4-way) */
export enum FacingDirection {
  DOWN_RIGHT = 0,  // toward camera-right (default)
  DOWN_LEFT = 1,   // toward camera-left
  UP_LEFT = 2,     // away-left
  UP_RIGHT = 3,    // away-right
}

/** Animation state */
export enum AnimState {
  IDLE = 'IDLE',
  WALK = 'WALK',
  HIT = 'HIT',
}

/** Walk cycle speed (frames per second) */
const WALK_CYCLE_FPS = 6;

/** Hit flash duration in seconds */
const HIT_FLASH_DURATION = 0.12;

/**
 * Convert a world-space angle to a 4-way isometric facing direction.
 */
export function angleToFacing(angle: number): FacingDirection {
  // Normalize to 0-2PI
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  if (a < Math.PI * 0.25 || a >= Math.PI * 1.75) return FacingDirection.DOWN_RIGHT;
  if (a < Math.PI * 0.75) return FacingDirection.DOWN_LEFT;
  if (a < Math.PI * 1.25) return FacingDirection.UP_LEFT;
  return FacingDirection.UP_RIGHT;
}

/**
 * Animated character sprite — draws a simple humanoid figure
 * with directional facing and walk bob.
 */
export class CharacterSprite {
  private _container: Container;
  private _bodyGraphic: Graphics;
  private _shadowGraphic: Graphics;

  private _facing: FacingDirection = FacingDirection.DOWN_RIGHT;
  private _state: AnimState = AnimState.IDLE;
  private _walkTimer = 0;
  private _hitTimer = -1;

  // Visual config
  private _bodyColor: number;
  private _headColor: number;
  private _bodyWidth: number;
  private _bodyHeight: number;
  private _headRadius: number;
  private _style: string;
  private _accentColor: number;

  constructor(config: {
    bodyColor: number;
    headColor: number;
    bodyWidth?: number;
    bodyHeight?: number;
    headRadius?: number;
    shadowColor?: number;
    shadowOpacity?: number;
    /** Character style: 'default' | 'earl' | 'karen' | 'chad' | 'zoe' | 'enemy-basic' | 'enemy-fast' | 'enemy-meaty' | 'enemy-ranged' | 'enemy-boss' */
    style?: string;
    accentColor?: number;
  }) {
    this._bodyColor = config.bodyColor;
    this._headColor = config.headColor;
    this._bodyWidth = config.bodyWidth ?? 12;
    this._bodyHeight = config.bodyHeight ?? 16;
    this._headRadius = config.headRadius ?? 7;
    this._style = config.style ?? 'default';
    this._accentColor = config.accentColor ?? config.bodyColor;

    this._container = new Container();

    // Shadow
    this._shadowGraphic = new Graphics();
    const sw = this._bodyWidth * 1.1;
    this._shadowGraphic.ellipse(0, 0, sw, sw * 0.5);
    this._shadowGraphic.fill({ color: config.shadowColor ?? 0x8b7355, alpha: config.shadowOpacity ?? 0.25 });
    this._container.addChild(this._shadowGraphic);

    // Body + head (redrawn each frame based on facing/anim)
    this._bodyGraphic = new Graphics();
    this._container.addChild(this._bodyGraphic);

    this._draw();
  }

  /** PixiJS display container */
  get container(): Container {
    return this._container;
  }

  /** Set facing direction */
  set facing(dir: FacingDirection) {
    if (dir !== this._facing) {
      this._facing = dir;
    }
  }

  /** Set animation state */
  set state(state: AnimState) {
    if (state !== this._state) {
      this._state = state;
      if (state === AnimState.HIT) {
        this._hitTimer = HIT_FLASH_DURATION;
      }
    }
  }

  /**
   * Update animation timers and redraw.
   */
  update(dt: number): void {
    // Walk cycle timer
    if (this._state === AnimState.WALK) {
      this._walkTimer += dt * WALK_CYCLE_FPS;
    } else {
      this._walkTimer = 0;
    }

    // Hit flash timer
    if (this._hitTimer > 0) {
      this._hitTimer -= dt;
      if (this._hitTimer <= 0) {
        this._hitTimer = -1;
      }
    }

    this._draw();
  }

  /** Set shadow style */
  setShadow(color: number, opacity: number): void {
    this._shadowGraphic.clear();
    const sw = this._bodyWidth * 1.1;
    this._shadowGraphic.ellipse(0, 0, sw, sw * 0.5);
    this._shadowGraphic.fill({ color, alpha: opacity });
  }

  /** Draw the character based on current state */
  private _draw(): void {
    const g = this._bodyGraphic;
    g.clear();

    const bw = this._bodyWidth;
    const bh = this._bodyHeight;
    const hr = this._headRadius;

    // Walk bob — slight vertical bounce
    const walkBob = this._state === AnimState.WALK
      ? Math.abs(Math.sin(this._walkTimer * Math.PI)) * 2
      : 0;

    // Walk lean — slight horizontal sway
    const walkLean = this._state === AnimState.WALK
      ? Math.sin(this._walkTimer * Math.PI) * 1.5
      : 0;

    // Hit flash — turn white briefly
    const isFlashing = this._hitTimer > 0;
    const bodyColor = isFlashing ? 0xffffff : this._bodyColor;
    const headColor = isFlashing ? 0xffffff : this._headColor;

    const baseY = -walkBob;

    // Direction-dependent drawing
    const facingRight = this._facing === FacingDirection.DOWN_RIGHT || this._facing === FacingDirection.UP_RIGHT;
    const facingDown = this._facing === FacingDirection.DOWN_RIGHT || this._facing === FacingDirection.DOWN_LEFT;

    // Body (rounded rectangle shape)
    const bx = walkLean;
    g.roundRect(bx - bw / 2, baseY - bh - hr, bw, bh, 3);
    g.fill({ color: bodyColor });

    // Darken one side for 3D depth
    const sideColor = this._darken(bodyColor, 0.7);
    if (facingRight) {
      g.rect(bx - bw / 2, baseY - bh - hr, bw * 0.35, bh);
      g.fill({ color: sideColor, alpha: 0.4 });
    } else {
      g.rect(bx + bw * 0.15, baseY - bh - hr, bw * 0.35, bh);
      g.fill({ color: sideColor, alpha: 0.4 });
    }

    // Head (circle, offset based on facing)
    const headOffsetX = facingRight ? 1 : -1;
    const headOffsetY = facingDown ? 0 : -2;
    g.circle(bx + headOffsetX, baseY - bh - hr - hr * 0.5 + headOffsetY, hr);
    g.fill({ color: headColor });

    // Eyes (tiny dots showing facing direction)
    if (!isFlashing) {
      const eyeOffX = facingRight ? 2 : -2;
      const eyeY = baseY - bh - hr - hr * 0.5 + headOffsetY - 1;
      g.circle(bx + headOffsetX + eyeOffX - 1.5, eyeY, 1.2);
      g.fill({ color: 0x111111 });
      g.circle(bx + headOffsetX + eyeOffX + 1.5, eyeY, 1.2);
      g.fill({ color: 0x111111 });

      // Facing indicator — small line showing look direction
      if (facingDown) {
        g.circle(bx + headOffsetX + eyeOffX, eyeY + 3, 0.8);
        g.fill({ color: this._darken(headColor, 0.6) });
      }
    }

    // Legs (simple lines showing walk cycle)
    if (this._state === AnimState.WALK) {
      const legPhase = Math.sin(this._walkTimer * Math.PI);
      const leg1X = bx + legPhase * 2;
      const leg2X = bx - legPhase * 2;
      g.moveTo(leg1X - 2, baseY - hr);
      g.lineTo(leg1X - 3, baseY);
      g.stroke({ color: this._darken(bodyColor, 0.6), width: 2 });
      g.moveTo(leg2X + 2, baseY - hr);
      g.lineTo(leg2X + 3, baseY);
      g.stroke({ color: this._darken(bodyColor, 0.6), width: 2 });
    }

    // Character-specific details (drawn on top)
    if (!isFlashing) {
      this._drawCharacterDetails(g, bx, baseY, bw, bh, hr, headOffsetX, headOffsetY, facingRight, facingDown);
    }
  }

  /** Draw character-specific accessories and details */
  private _drawCharacterDetails(
    g: Graphics, bx: number, baseY: number,
    bw: number, bh: number, hr: number,
    headOffX: number, headOffY: number,
    facingRight: boolean, facingDown: boolean
  ): void {
    const headCX = bx + headOffX;
    const headCY = baseY - bh - hr - hr * 0.5 + headOffY;

    switch (this._style) {
      case 'earl': {
        // Earl (Boomer): baseball cap + polo collar
        // Cap
        const capDir = facingRight ? 1 : -1;
        g.roundRect(headCX - hr + 1, headCY - hr - 1, hr * 2 - 2, 4, 2);
        g.fill({ color: 0x224488 });
        // Cap brim
        g.rect(headCX + capDir * 2, headCY - hr + 2, capDir * (hr - 1), 2);
        g.fill({ color: 0x1a3366 });
        // Collar line
        g.moveTo(bx - bw * 0.3, baseY - bh - hr + 2);
        g.lineTo(bx + bw * 0.3, baseY - bh - hr + 2);
        g.stroke({ color: 0xffffff, width: 1, alpha: 0.5 });
        break;
      }
      case 'karen': {
        // Karen (Gen X): short bob hair + earrings
        // Hair (bob cut)
        g.ellipse(headCX, headCY - 1, hr + 2, hr + 1);
        g.fill({ color: 0x553322, alpha: 0.7 });
        // Hair bang
        g.rect(headCX - hr, headCY - hr - 2, hr * 2, 3);
        g.fill({ color: 0x553322 });
        // Earring (small dot)
        g.circle(headCX + (facingRight ? hr : -hr), headCY + 2, 1.2);
        g.fill({ color: 0xffcc00 });
        break;
      }
      case 'chad': {
        // Chad (Millennial): beanie + beard stubble
        // Beanie
        g.roundRect(headCX - hr, headCY - hr - 3, hr * 2, hr + 2, hr);
        g.fill({ color: 0x446644 });
        // Beanie fold
        g.rect(headCX - hr + 1, headCY - 2, hr * 2 - 2, 2);
        g.fill({ color: 0x335533 });
        // Stubble dots
        for (let sx = -2; sx <= 2; sx += 2) {
          g.circle(headCX + sx, headCY + hr * 0.3, 0.5);
          g.fill({ color: 0x444444, alpha: 0.4 });
        }
        break;
      }
      case 'zoe': {
        // Zoe (Gen Z): dyed hair streak + headphones
        // Colored hair streak
        g.rect(headCX - hr + 1, headCY - hr - 1, 4, hr + 2);
        g.fill({ color: 0xee44ff, alpha: 0.6 });
        // Headphone band
        g.arc(headCX, headCY - hr, hr + 2, Math.PI, 0);
        g.stroke({ color: 0x333333, width: 2 });
        // Headphone ear pieces
        g.circle(headCX - hr - 1, headCY, 2);
        g.fill({ color: 0x444444 });
        g.circle(headCX + hr + 1, headCY, 2);
        g.fill({ color: 0x444444 });
        break;
      }
      case 'enemy-fast': {
        // Fast enemy: small horns/spikes
        g.moveTo(headCX - 3, headCY - hr);
        g.lineTo(headCX - 4, headCY - hr - 4);
        g.stroke({ color: this._accentColor, width: 1.5 });
        g.moveTo(headCX + 3, headCY - hr);
        g.lineTo(headCX + 4, headCY - hr - 4);
        g.stroke({ color: this._accentColor, width: 1.5 });
        break;
      }
      case 'enemy-meaty': {
        // Meaty enemy: thick arms/fists
        const armY = baseY - bh - hr + 4;
        g.circle(bx - bw / 2 - 3, armY, 3);
        g.fill({ color: this._darken(this._bodyColor, 0.8) });
        g.circle(bx + bw / 2 + 3, armY, 3);
        g.fill({ color: this._darken(this._bodyColor, 0.8) });
        break;
      }
      case 'enemy-ranged': {
        // Ranged enemy: visible projectile/staff
        const staffDir = facingRight ? 1 : -1;
        g.moveTo(bx + staffDir * (bw / 2 + 1), baseY - bh);
        g.lineTo(bx + staffDir * (bw / 2 + 4), baseY - bh - hr - 4);
        g.stroke({ color: 0xdddddd, width: 1.5 });
        // Tip glow
        g.circle(bx + staffDir * (bw / 2 + 4), baseY - bh - hr - 5, 2);
        g.fill({ color: 0xff44ff, alpha: 0.6 });
        break;
      }
      case 'enemy-boss': {
        // Boss: crown
        g.poly([
          { x: headCX - hr, y: headCY - hr - 1 },
          { x: headCX - hr + 2, y: headCY - hr - 5 },
          { x: headCX - hr / 2, y: headCY - hr - 2 },
          { x: headCX, y: headCY - hr - 6 },
          { x: headCX + hr / 2, y: headCY - hr - 2 },
          { x: headCX + hr - 2, y: headCY - hr - 5 },
          { x: headCX + hr, y: headCY - hr - 1 },
        ]);
        g.fill({ color: 0xffcc00 });
        break;
      }
    }
  }

  /** Darken a hex color */
  private _darken(color: number, factor: number): number {
    const r = Math.floor(((color >> 16) & 0xff) * factor);
    const gc = Math.floor(((color >> 8) & 0xff) * factor);
    const b = Math.floor((color & 0xff) * factor);
    return (r << 16) | (gc << 8) | b;
  }
}
