/**
 * Camera & Viewport — smooth follow with look-ahead and bounds clamping.
 *
 * Provides viewport bounds to the renderer for culling, and transforms
 * the world container to follow the target entity smoothly.
 *
 * @see design/gdd/camera-viewport.md
 */
import { Container } from 'pixi.js';
import { worldToScreen, screenToWorld } from './isometric-renderer.js';

/** Camera follow lerp speed (0 = no follow, 1 = instant snap) */
const FOLLOW_LERP = 0.08;

/** Look-ahead distance in screen pixels */
const LOOK_AHEAD_DISTANCE = 40;

/** Look-ahead lerp speed (smooths out direction changes) */
const LOOK_AHEAD_LERP = 0.05;

/** Screen shake presets */
export enum ShakePreset {
  LIGHT = 'LIGHT',
  MEDIUM = 'MEDIUM',
  HEAVY = 'HEAVY',
}

/** Screen shake intensity per preset */
const SHAKE_INTENSITY: Record<ShakePreset, number> = {
  [ShakePreset.LIGHT]: 3,
  [ShakePreset.MEDIUM]: 6,
  [ShakePreset.HEAVY]: 12,
};

/** Screen shake duration per preset (seconds) */
const SHAKE_DURATION: Record<ShakePreset, number> = {
  [ShakePreset.LIGHT]: 0.15,
  [ShakePreset.MEDIUM]: 0.25,
  [ShakePreset.HEAVY]: 0.4,
};

/** Screen shake setting options */
export enum ShakeSetting {
  OFF = 'OFF',
  LOW = 'LOW',
  HIGH = 'HIGH',
}

/**
 * Viewport bounds in world coordinates.
 */
export interface IViewportBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Camera system — follows a target with smooth lerp, look-ahead,
 * bounds clamping, and screen shake.
 */
export class Camera {
  private _worldContainer: Container;
  private _screenWidth: number;
  private _screenHeight: number;

  /** Camera position in world coordinates */
  private _worldX = 0;
  private _worldY = 0;

  /** Look-ahead offset in screen pixels */
  private _lookAheadX = 0;
  private _lookAheadY = 0;

  /** Map bounds in world units */
  private _mapMinX = 0;
  private _mapMinY = 0;
  private _mapMaxX = 100;
  private _mapMaxY = 100;

  /** Screen shake state */
  private _shakeTime = 0;
  private _shakeDuration = 0;
  private _shakeIntensity = 0;
  private _shakeSetting: ShakeSetting = ShakeSetting.HIGH;

  constructor(worldContainer: Container, screenWidth: number, screenHeight: number) {
    this._worldContainer = worldContainer;
    this._screenWidth = screenWidth;
    this._screenHeight = screenHeight;
  }

  /** Current world position */
  get worldX(): number {
    return this._worldX;
  }

  get worldY(): number {
    return this._worldY;
  }

  /** Set screen dimensions (call on resize) */
  setScreenSize(width: number, height: number): void {
    this._screenWidth = width;
    this._screenHeight = height;
  }

  /** Set map bounds for camera clamping */
  setMapBounds(minX: number, minY: number, maxX: number, maxY: number): void {
    this._mapMinX = minX;
    this._mapMinY = minY;
    this._mapMaxX = maxX;
    this._mapMaxY = maxY;
  }

  /** Set screen shake user preference */
  setShakeSetting(setting: ShakeSetting): void {
    this._shakeSetting = setting;
  }

  /**
   * Follow a target position smoothly with look-ahead.
   *
   * @param targetWorldX - Target world X position
   * @param targetWorldY - Target world Y position
   * @param moveDirX - Normalized movement direction X (-1 to 1)
   * @param moveDirY - Normalized movement direction Y (-1 to 1)
   * @param dt - Delta time in seconds
   */
  follow(
    targetWorldX: number,
    targetWorldY: number,
    moveDirX: number,
    moveDirY: number,
    dt: number
  ): void {
    // Smooth follow with lerp
    const lerpFactor = 1 - Math.pow(1 - FOLLOW_LERP, dt * 60);
    this._worldX += (targetWorldX - this._worldX) * lerpFactor;
    this._worldY += (targetWorldY - this._worldY) * lerpFactor;

    // Look-ahead in movement direction (screen space)
    const targetLookX = moveDirX * LOOK_AHEAD_DISTANCE;
    const targetLookY = moveDirY * LOOK_AHEAD_DISTANCE;
    const lookLerp = 1 - Math.pow(1 - LOOK_AHEAD_LERP, dt * 60);
    this._lookAheadX += (targetLookX - this._lookAheadX) * lookLerp;
    this._lookAheadY += (targetLookY - this._lookAheadY) * lookLerp;

    // Clamp to map bounds
    this._worldX = Math.max(this._mapMinX, Math.min(this._worldX, this._mapMaxX));
    this._worldY = Math.max(this._mapMinY, Math.min(this._worldY, this._mapMaxY));

    // Update screen shake
    this._updateShake(dt);

    // Apply transform to world container
    this._applyTransform();
  }

  /**
   * Snap camera to a position immediately (no lerp).
   */
  snapTo(worldX: number, worldY: number): void {
    this._worldX = worldX;
    this._worldY = worldY;
    this._lookAheadX = 0;
    this._lookAheadY = 0;
    this._applyTransform();
  }

  /**
   * Trigger screen shake.
   */
  shake(preset: ShakePreset): void {
    if (this._shakeSetting === ShakeSetting.OFF) return;

    const intensityMult = this._shakeSetting === ShakeSetting.LOW ? 0.5 : 1.0;
    this._shakeIntensity = SHAKE_INTENSITY[preset] * intensityMult;
    this._shakeDuration = SHAKE_DURATION[preset];
    this._shakeTime = 0;
  }

  /**
   * Get the current viewport bounds in world coordinates.
   * Used by the renderer for tile culling.
   */
  getViewportBounds(): IViewportBounds {
    // Screen center in world coords is camera position
    // Convert screen corners to world coords
    const halfW = this._screenWidth / 2;
    const halfH = this._screenHeight / 2;

    // Get screen corners relative to camera
    const screenPos = worldToScreen(this._worldX, this._worldY);

    const topLeft = screenToWorld(
      screenPos.x - halfW,
      screenPos.y - halfH
    );
    const topRight = screenToWorld(
      screenPos.x + halfW,
      screenPos.y - halfH
    );
    const bottomLeft = screenToWorld(
      screenPos.x - halfW,
      screenPos.y + halfH
    );
    const bottomRight = screenToWorld(
      screenPos.x + halfW,
      screenPos.y + halfH
    );

    return {
      left: Math.min(topLeft.x, bottomLeft.x),
      top: Math.min(topLeft.y, topRight.y),
      right: Math.max(topRight.x, bottomRight.x),
      bottom: Math.max(bottomLeft.y, bottomRight.y),
    };
  }

  /** Update screen shake timer */
  private _updateShake(dt: number): void {
    if (this._shakeTime < this._shakeDuration) {
      this._shakeTime += dt;
    }
  }

  /** Apply camera transform to the world container */
  private _applyTransform(): void {
    const screenPos = worldToScreen(this._worldX, this._worldY);

    let offsetX = this._screenWidth / 2 - screenPos.x - this._lookAheadX;
    let offsetY = this._screenHeight / 2 - screenPos.y - this._lookAheadY;

    // Apply screen shake
    if (this._shakeTime < this._shakeDuration) {
      const progress = this._shakeTime / this._shakeDuration;
      // Exponential decay
      const decay = Math.pow(1 - progress, 2);
      const intensity = this._shakeIntensity * decay;
      offsetX += (Math.random() * 2 - 1) * intensity;
      offsetY += (Math.random() * 2 - 1) * intensity;
    }

    this._worldContainer.position.set(offsetX, offsetY);
  }
}
