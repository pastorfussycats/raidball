/**
 * Minimap — full map overview in the top-right corner.
 *
 * Shows the ENTIRE map (not just viewport):
 * - Hero: blue dot (always visible)
 * - Enemies: small red dots (within viewport + nearby)
 * - Cops: large blue flashing dots (always visible on full map)
 * - Donuts: golden dots (always visible on full map)
 * - Viewport rectangle: white outline showing current view area
 */

const MINIMAP_SIZE = 140;
const MINIMAP_PADDING = 8;
const HERO_DOT = 3;
const ENEMY_DOT = 1.2;
const COP_DOT = 4;
const DONUT_DOT = 3;

/** Marker for special items shown on full map */
export interface IMinimapMarker {
  worldX: number;
  worldY: number;
  type: 'cop' | 'donut' | 'cap-point';
}

export class Minimap {
  private _canvas: HTMLCanvasElement;
  private _ctx: CanvasRenderingContext2D;
  private _mapWidth: number;
  private _mapHeight: number;
  private _scale: number;
  private _flashTimer = 0;

  constructor(mapWidth: number, mapHeight: number) {
    this._mapWidth = mapWidth;
    this._mapHeight = mapHeight;
    this._scale = MINIMAP_SIZE / Math.max(mapWidth, mapHeight);

    this._canvas = document.createElement('canvas');
    this._canvas.width = MINIMAP_SIZE;
    this._canvas.height = MINIMAP_SIZE;
    this._canvas.style.cssText = `
      position: fixed;
      top: ${MINIMAP_PADDING}px;
      right: ${MINIMAP_PADDING}px;
      border: 2px solid rgba(255,255,255,0.3);
      border-radius: 4px;
      background: rgba(0,0,0,0.5);
      z-index: 100;
      pointer-events: none;
      image-rendering: pixelated;
      display: none;
    `;
    document.body.appendChild(this._canvas);
    this._ctx = this._canvas.getContext('2d')!;
  }

  /**
   * Update the minimap — shows FULL MAP with markers.
   */
  update(
    heroX: number,
    heroY: number,
    enemies: Array<{ worldX: number; worldY: number }>,
    viewBounds: { left: number; top: number; right: number; bottom: number },
    markers: IMinimapMarker[] = []
  ): void {
    const ctx = this._ctx;
    const s = this._scale;
    this._flashTimer += 0.05;

    ctx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

    // Background
    ctx.fillStyle = 'rgba(30, 40, 25, 0.7)';
    ctx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

    // Viewport rectangle
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      viewBounds.left * s,
      viewBounds.top * s,
      (viewBounds.right - viewBounds.left) * s,
      (viewBounds.bottom - viewBounds.top) * s
    );

    // Enemies (small red dots — only near viewport for performance)
    ctx.fillStyle = '#cc4444';
    for (const e of enemies) {
      ctx.beginPath();
      ctx.arc(e.worldX * s, e.worldY * s, ENEMY_DOT, 0, Math.PI * 2);
      ctx.fill();
    }

    // Full-map markers (cops + donuts — always visible regardless of viewport)
    for (const marker of markers) {
      if (marker.type === 'cop') {
        // Cop: large blue dot with red/blue flashing siren
        const flash = Math.sin(this._flashTimer * 8) > 0;
        ctx.fillStyle = flash ? '#4488ff' : '#ff4444';
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, COP_DOT, 0, Math.PI * 2);
        ctx.fill();
        // Outer glow
        ctx.strokeStyle = flash ? '#4488ff' : '#ff4444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, COP_DOT + 2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (marker.type === 'donut') {
        // Donut: golden dot with warm glow
        ctx.fillStyle = '#ffcc44';
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, DONUT_DOT, 0, Math.PI * 2);
        ctx.fill();
        // Pulse glow
        const pulse = 1 + Math.sin(this._flashTimer * 3) * 0.3;
        ctx.strokeStyle = 'rgba(255, 200, 68, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, DONUT_DOT * pulse + 1, 0, Math.PI * 2);
        ctx.stroke();
      } else if (marker.type === 'cap-point') {
        // Evolution cap point: alternating white/gold blink with expanding rings
        const blink = Math.sin(this._flashTimer * 6) > 0;
        const ring1 = 1 + Math.sin(this._flashTimer * 3) * 0.5;
        const ring2 = 1 + Math.sin(this._flashTimer * 3 + 2) * 0.5;
        // Outer expanding ring
        ctx.strokeStyle = blink ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 220, 0, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, 5 * ring2 + 4, 0, Math.PI * 2);
        ctx.stroke();
        // Middle ring
        ctx.strokeStyle = blink ? 'rgba(255, 220, 0, 0.6)' : 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, 4 * ring1 + 2, 0, Math.PI * 2);
        ctx.stroke();
        // Center dot (solid, alternates)
        ctx.fillStyle = blink ? '#ffffff' : '#ffdd00';
        ctx.beginPath();
        ctx.arc(marker.worldX * s, marker.worldY * s, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hero (blue dot — always on top)
    ctx.fillStyle = '#4488ff';
    ctx.beginPath();
    ctx.arc(heroX * s, heroY * s, HERO_DOT, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  destroy(): void {
    this._canvas.remove();
  }
}
