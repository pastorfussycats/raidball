/**
 * Weapon VFX — visual feedback for weapon attacks.
 *
 * Melee swing arc, aura damage pulse, projectile trail.
 * Rendered in the entity layer, positioned in world space.
 */
import { Container, Graphics } from 'pixi.js';
import { worldToScreen, TILE_WIDTH, TILE_HEIGHT } from '../core/isometric-renderer.js';

/** Active VFX entry */
interface IActiveVFX {
  graphic: Graphics;
  timer: number;
  duration: number;
  worldX: number;
  worldY: number;
}

/**
 * Manages transient weapon visual effects.
 */
export class WeaponVFX {
  private _container: Container;
  private _activeEffects: IActiveVFX[] = [];

  constructor(parentContainer: Container) {
    this._container = new Container();
    this._container.label = 'weapon-vfx';
    parentContainer.addChild(this._container);
  }

  /**
   * Spawn a melee swing arc visual.
   */
  meleeSwing(worldX: number, worldY: number, facingAngle: number, range: number, arcWidth: number): void {
    const g = new Graphics();
    const screen = worldToScreen(worldX, worldY);
    g.position.set(screen.x, screen.y);

    // Draw arc as a series of lines from center
    const screenRange = range * (TILE_WIDTH / 2);
    const steps = 8;
    const startAngle = facingAngle - arcWidth;
    const endAngle = facingAngle + arcWidth;

    // Filled arc
    g.moveTo(0, 0);
    for (let i = 0; i <= steps; i++) {
      const angle = startAngle + (endAngle - startAngle) * (i / steps);
      // Squash Y for isometric feel
      const px = Math.cos(angle) * screenRange;
      const py = Math.sin(angle) * screenRange * 0.5;
      g.lineTo(px, py);
    }
    g.closePath();
    g.fill({ color: 0xffffff, alpha: 0.25 });
    g.stroke({ color: 0xffffff, width: 2, alpha: 0.5 });

    this._container.addChild(g);
    this._activeEffects.push({
      graphic: g,
      timer: 0,
      duration: 0.15,
      worldX,
      worldY,
    });
  }

  /**
   * Spawn an aura damage pulse ring.
   */
  auraPulse(worldX: number, worldY: number, radius: number, color = 0x88ddff, alpha = 0.5): void {
    const g = new Graphics();
    const screen = worldToScreen(worldX, worldY);
    g.position.set(screen.x, screen.y);

    const screenRadiusX = radius * (TILE_WIDTH / 2);
    const screenRadiusY = radius * (TILE_HEIGHT / 2);

    g.ellipse(0, 0, screenRadiusX, screenRadiusY);
    g.stroke({ color, width: 2, alpha });

    this._container.addChild(g);
    this._activeEffects.push({
      graphic: g,
      timer: 0,
      duration: 0.2,
      worldX,
      worldY,
    });
  }

  /**
   * Spawn a lingering lightning arc visual between two world positions.
   * Crackles briefly, then fades — longer duration for readability.
   */
  lightningArc(fromX: number, fromY: number, toX: number, toY: number): void {
    const g = new Graphics();
    const screenFrom = worldToScreen(fromX, fromY);
    const screenTo = worldToScreen(toX, toY);

    // Jagged lightning path with 5-8 segments for a crackly look
    const segments = 5 + Math.floor(Math.random() * 4);
    const points: Array<{ x: number; y: number }> = [{ x: screenFrom.x, y: screenFrom.y }];

    const dx = screenTo.x - screenFrom.x;
    const dy = screenTo.y - screenFrom.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const baseX = screenFrom.x + dx * t;
      const baseY = screenFrom.y + dy * t;
      const jitter = (Math.random() - 0.5) * 28;
      points.push({
        x: baseX + (-dy / len) * jitter,
        y: baseY + (dx / len) * jitter,
      });
    }
    points.push({ x: screenTo.x, y: screenTo.y });

    // Thick outer glow
    g.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i]!.x, points[i]!.y);
    }
    g.stroke({ color: 0x2288cc, width: 6, alpha: 0.4 });

    // Main bolt
    g.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i]!.x, points[i]!.y);
    }
    g.stroke({ color: 0x44ddff, width: 3, alpha: 0.9 });

    // Inner bright white core
    g.moveTo(points[0]!.x, points[0]!.y);
    for (let i = 1; i < points.length; i++) {
      g.lineTo(points[i]!.x, points[i]!.y);
    }
    g.stroke({ color: 0xffffff, width: 1.5, alpha: 0.9 });

    // Impact circle at the strike point
    g.circle(screenTo.x, screenTo.y, 8);
    g.fill({ color: 0x44ddff, alpha: 0.5 });
    g.circle(screenTo.x, screenTo.y, 4);
    g.fill({ color: 0xffffff, alpha: 0.7 });

    this._container.addChild(g);
    this._activeEffects.push({
      graphic: g,
      timer: 0,
      duration: 0.4, // Lingers 0.4s for readability (was 0.15s)
      worldX: fromX,
      worldY: fromY,
    });
  }

  /**
   * Update all active VFX — fade and remove expired.
   */
  update(dt: number): void {
    for (let i = this._activeEffects.length - 1; i >= 0; i--) {
      const vfx = this._activeEffects[i]!;
      vfx.timer += dt;
      const t = vfx.timer / vfx.duration;

      if (t >= 1) {
        this._container.removeChild(vfx.graphic);
        vfx.graphic.destroy();
        this._activeEffects.splice(i, 1);
      } else {
        // Fade out and expand slightly
        vfx.graphic.alpha = 1 - t;
        vfx.graphic.scale.set(1 + t * 0.3);
      }
    }
  }
}
