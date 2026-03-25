/**
 * Level Generator — procedurally creates the Boomer "Neighborhood" level.
 *
 * Generates a tile grid with roads, grass, sidewalks, places obstacles
 * (houses, trees, fences, cars) and breakables (mailboxes, flamingos,
 * grills, sheds) to create a suburban environment.
 *
 * @see design/gdd/level-environments.md (Level 1: Boomer)
 */
import { IsometricTilemap, TileType } from './isometric-renderer.js';
import { Obstacle } from '../entities/obstacle.js';
import { BreakableEntity, BreakableType } from '../entities/breakable-entity.js';
import { randomRange } from '../utils/math.js';
import { LEVEL_CONFIGS, type ILevelConfig } from './level-config.js';

/** Level generation output */
export interface ILevelData {
  readonly tilemap: IsometricTilemap;
  readonly obstacles: Obstacle[];
  readonly breakables: BreakableEntity[];
}

/** Obstacle definition for placement */
interface IObstacleDef {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly visualHeight: number;
  readonly color: number;
  readonly zOffset: number;
}

/** Obstacle templates — Boomer neighborhood */
const HOUSE_TEMPLATES: IObstacleDef[] = [
  { name: 'ranch-house', width: 2.5, height: 2.0, visualHeight: 40, color: 0xc4a882, zOffset: 50 },
  { name: 'ranch-house-2', width: 2.0, height: 2.5, visualHeight: 44, color: 0xb89870, zOffset: 50 },
  { name: 'ranch-house-3', width: 3.0, height: 2.0, visualHeight: 38, color: 0xd4b892, zOffset: 50 },
  { name: 'ranch-house-4', width: 2.0, height: 2.0, visualHeight: 36, color: 0xddc4a0, zOffset: 50 },
  { name: 'ranch-house-5', width: 2.5, height: 1.5, visualHeight: 34, color: 0xccbb99, zOffset: 50 },
  { name: 'brick-house', width: 2.0, height: 2.0, visualHeight: 42, color: 0xaa6644, zOffset: 50 },
];

const TREE_TEMPLATES: IObstacleDef[] = [
  { name: 'oak-tree', width: 0.6, height: 0.6, visualHeight: 36, color: 0x447733, zOffset: 40 },
  { name: 'pine-tree', width: 0.5, height: 0.5, visualHeight: 42, color: 0x336622, zOffset: 40 },
];

const SMALL_OBSTACLES: IObstacleDef[] = [
  { name: 'station-wagon', width: 1.5, height: 0.8, visualHeight: 14, color: 0x667788, zOffset: 8 },
  { name: 'fence-segment', width: 2.0, height: 0.3, visualHeight: 10, color: 0x998877, zOffset: 5 },
  { name: 'bush', width: 0.6, height: 0.6, visualHeight: 8, color: 0x558833, zOffset: 5 },
];

/**
 * Generate the Boomer "Neighborhood" level.
 *
 * Layout: grid of roads forming blocks, houses in yards between roads,
 * trees and fences along properties, breakables scattered in yards.
 */
export function generateBoomerLevel(mapWidth: number, mapHeight: number): ILevelData {
  const tilemap = new IsometricTilemap(mapWidth, mapHeight);
  const obstacles: Obstacle[] = [];
  const breakables: BreakableEntity[] = [];

  // --- Generate road grid ---
  const blockSize = 12; // tiles between roads
  const roadWidth = 2;

  for (let x = 0; x < mapWidth; x++) {
    for (let y = 0; y < mapHeight; y++) {
      const inRoadX = x % (blockSize + roadWidth) < roadWidth;
      const inRoadY = y % (blockSize + roadWidth) < roadWidth;

      if (inRoadX || inRoadY) {
        tilemap.setTile(x, y, TileType.ROAD);
      } else {
        tilemap.setTile(x, y, TileType.GROUND);
      }
    }
  }

  // --- Place houses in each block ---
  const blocksX = Math.floor(mapWidth / (blockSize + roadWidth));
  const blocksY = Math.floor(mapHeight / (blockSize + roadWidth));

  for (let bx = 0; bx < blocksX; bx++) {
    for (let by = 0; by < blocksY; by++) {
      const blockStartX = bx * (blockSize + roadWidth) + roadWidth;
      const blockStartY = by * (blockSize + roadWidth) + roadWidth;
      const blockCenterX = blockStartX + blockSize / 2;
      const blockCenterY = blockStartY + blockSize / 2;

      // Skip the center block (hero spawn area — keep it open)
      if (Math.abs(blockCenterX - mapWidth / 2) < blockSize &&
          Math.abs(blockCenterY - mapHeight / 2) < blockSize) {
        // Place a few trees and breakables in the park area instead
        placeOpenPark(blockStartX, blockStartY, blockSize, obstacles, breakables);
        continue;
      }

      // Place 1-2 houses per block
      const houseCount = Math.random() < 0.6 ? 2 : 1;
      for (let h = 0; h < houseCount; h++) {
        const template = HOUSE_TEMPLATES[Math.floor(Math.random() * HOUSE_TEMPLATES.length)]!;
        const hx = blockStartX + 2 + (h * (blockSize / 2 - 1)) + randomRange(-0.5, 0.5);
        const hy = blockStartY + 2 + randomRange(-0.5, 0.5);

        if (hx > 0 && hx < mapWidth - 3 && hy > 0 && hy < mapHeight - 3) {
          obstacles.push(new Obstacle(hx, hy, template.width, template.height,
            template.visualHeight, template.color, template.zOffset));
        }
      }

      // Trees (2-4 per block)
      const treeCount = 2 + Math.floor(Math.random() * 3);
      for (let t = 0; t < treeCount; t++) {
        const template = TREE_TEMPLATES[Math.floor(Math.random() * TREE_TEMPLATES.length)]!;
        const tx = blockStartX + randomRange(0.5, blockSize - 0.5);
        const ty = blockStartY + randomRange(3, blockSize - 0.5);

        if (tx > 0 && tx < mapWidth && ty > 0 && ty < mapHeight) {
          obstacles.push(new Obstacle(tx, ty, template.width, template.height,
            template.visualHeight, template.color, template.zOffset));
        }
      }

      // Small obstacles (car, fence, bush — 1-3 per block)
      const smallCount = 1 + Math.floor(Math.random() * 3);
      for (let s = 0; s < smallCount; s++) {
        const template = SMALL_OBSTACLES[Math.floor(Math.random() * SMALL_OBSTACLES.length)]!;
        const sx = blockStartX + randomRange(0.5, blockSize - 0.5);
        const sy = blockStartY + randomRange(0.5, blockSize - 0.5);

        if (sx > 0 && sx < mapWidth && sy > 0 && sy < mapHeight) {
          obstacles.push(new Obstacle(sx, sy, template.width, template.height,
            template.visualHeight, template.color, template.zOffset));
        }
      }

      // Breakables (2-5 per block)
      const breakableCount = 2 + Math.floor(Math.random() * 4);
      for (let b = 0; b < breakableCount; b++) {
        const bType = pickBreakableType();
        const bxPos = blockStartX + randomRange(0.5, blockSize - 0.5);
        const byPos = blockStartY + randomRange(0.5, blockSize - 0.5);

        if (bxPos > 0 && bxPos < mapWidth && byPos > 0 && byPos < mapHeight) {
          breakables.push(new BreakableEntity(bType, bxPos, byPos));
        }
      }
    }
  }

  return { tilemap, obstacles, breakables };
}

/** Place a few decorations in the central open park area */
function placeOpenPark(
  startX: number, startY: number, size: number,
  obstacles: Obstacle[], breakables: BreakableEntity[]
): void {
  // A few trees around the edges of the park
  for (let i = 0; i < 4; i++) {
    const template = TREE_TEMPLATES[Math.floor(Math.random() * TREE_TEMPLATES.length)]!;
    const angle = (i / 4) * Math.PI * 2 + randomRange(-0.3, 0.3);
    const dist = size / 2 - 1;
    const tx = startX + size / 2 + Math.cos(angle) * dist;
    const ty = startY + size / 2 + Math.sin(angle) * dist;
    obstacles.push(new Obstacle(tx, ty, template.width, template.height,
      template.visualHeight, template.color, template.zOffset));
  }

  // Breakables: grills and flamingos in the park
  for (let i = 0; i < 3; i++) {
    const bx = startX + randomRange(2, size - 2);
    const by = startY + randomRange(2, size - 2);
    const type = Math.random() < 0.5 ? BreakableType.GRILL : BreakableType.FLAMINGO;
    breakables.push(new BreakableEntity(type, bx, by));
  }
}

/**
 * Strip Mall Level — white center walkway, building rows on sides, parking lots outside.
 */
function generateStripMallLevel(mapWidth: number, mapHeight: number, config: ILevelConfig): ILevelData {
  const tilemap = new IsometricTilemap(mapWidth, mapHeight);
  const obstacles: Obstacle[] = [];
  const breakables: BreakableEntity[] = [];

  const centerStart = Math.floor(mapWidth * 0.35);
  const centerEnd = Math.floor(mapWidth * 0.65);
  const buildingRowLeft = centerStart - 3;
  const buildingRowRight = centerEnd + 1;

  for (let x = 0; x < mapWidth; x++) {
    for (let y = 0; y < mapHeight; y++) {
      if (x >= centerStart && x <= centerEnd) {
        // White center walkway
        tilemap.setTile(x, y, TileType.WHITE_FLOOR);
      } else if (x >= centerStart - 4 && x < centerStart) {
        // Grass strip left of center
        tilemap.setTile(x, y, TileType.GROUND);
      } else if (x > centerEnd && x <= centerEnd + 4) {
        // Grass strip right of center
        tilemap.setTile(x, y, TileType.GROUND);
      } else {
        // Parking lots on outside edges
        tilemap.setTile(x, y, TileType.PARKING);
      }
    }
  }

  // Building rows along the walkway (with gaps for pathways)
  const buildingSpacing = 8;
  for (let y = 5; y < mapHeight - 5; y += buildingSpacing) {
    // Skip center area for hero spawn
    if (Math.abs(y - mapHeight / 2) < buildingSpacing) continue;

    // Left row buildings
    const colorL = config.buildingColors[Math.floor(Math.random() * config.buildingColors.length)]!;
    obstacles.push(new Obstacle(buildingRowLeft, y, 2.5, 3.0, 38 + Math.random() * 10, colorL, 50));

    // Right row buildings
    const colorR = config.buildingColors[Math.floor(Math.random() * config.buildingColors.length)]!;
    obstacles.push(new Obstacle(buildingRowRight, y, 2.5, 3.0, 38 + Math.random() * 10, colorR, 50));

    // Breakables between buildings
    breakables.push(new BreakableEntity(BreakableType.MAILBOX, buildingRowLeft + 3, y + randomRange(1, 2)));
    breakables.push(new BreakableEntity(BreakableType.GRILL, buildingRowRight - 2, y + randomRange(1, 2)));
  }

  // Parking lot obstacles (cars)
  for (let i = 0; i < 20; i++) {
    const side = Math.random() < 0.5 ? randomRange(2, centerStart - 6) : randomRange(centerEnd + 6, mapWidth - 2);
    const py = randomRange(5, mapHeight - 5);
    obstacles.push(new Obstacle(side, py, 1.5, 0.8, 12, 0x556677, 8));
  }

  // Scattered breakables in parking lots
  for (let i = 0; i < 15; i++) {
    const bx = Math.random() < 0.5 ? randomRange(2, centerStart - 4) : randomRange(centerEnd + 4, mapWidth - 2);
    breakables.push(new BreakableEntity(pickBreakableType(), bx, randomRange(5, mapHeight - 5)));
  }

  console.log(`[LevelGen] Strip Mall — ${obstacles.length} obstacles, ${breakables.length} breakables`);
  return { tilemap, obstacles, breakables };
}

/**
 * Open Office Level — carpet floor, corner offices, conference room center, desk obstacles.
 */
function generateOfficeLevel(mapWidth: number, mapHeight: number, config: ILevelConfig): ILevelData {
  const tilemap = new IsometricTilemap(mapWidth, mapHeight);
  const obstacles: Obstacle[] = [];
  const breakables: BreakableEntity[] = [];

  // All carpet floor
  for (let x = 0; x < mapWidth; x++) {
    for (let y = 0; y < mapHeight; y++) {
      tilemap.setTile(x, y, TileType.CARPET);
    }
  }

  // 4 corner offices (walled rooms)
  const cornerSize = 12;
  const corners = [
    { x: 3, y: 3 },
    { x: mapWidth - cornerSize - 3, y: 3 },
    { x: 3, y: mapHeight - cornerSize - 3 },
    { x: mapWidth - cornerSize - 3, y: mapHeight - cornerSize - 3 },
  ];

  for (const corner of corners) {
    // Wall segments (with gap for doorway)
    const wallColor = 0xbbbbbb;
    // Top wall
    obstacles.push(new Obstacle(corner.x + cornerSize / 2, corner.y, cornerSize, 0.3, 16, wallColor, 5));
    // Left wall
    obstacles.push(new Obstacle(corner.x, corner.y + cornerSize / 2, 0.3, cornerSize - 2, 16, wallColor, 5));
    // Bottom wall (with gap)
    obstacles.push(new Obstacle(corner.x + cornerSize * 0.3, corner.y + cornerSize, cornerSize * 0.4, 0.3, 16, wallColor, 5));
    // Right wall (with gap)
    obstacles.push(new Obstacle(corner.x + cornerSize, corner.y + cornerSize * 0.3, 0.3, cornerSize * 0.4, 16, wallColor, 5));

    // Desk inside corner office
    const deskColor = config.buildingColors[Math.floor(Math.random() * config.buildingColors.length)]!;
    obstacles.push(new Obstacle(corner.x + cornerSize / 2, corner.y + cornerSize / 2, 1.5, 0.8, 10, deskColor, 5));

    // Breakable wastebasket
    breakables.push(new BreakableEntity(BreakableType.MAILBOX, corner.x + 2, corner.y + cornerSize - 2));
  }

  // Conference room in center
  const cx = mapWidth / 2;
  const cy = mapHeight / 2;
  const confW = 8;
  const confH = 6;
  // Conference room offset from center so hero spawn is clear
  const confX = cx + 10;
  const confY = cy;
  // Conference table
  obstacles.push(new Obstacle(confX, confY, confW * 0.6, confH * 0.4, 10, 0x664422, 5));
  // Glass walls (thin)
  obstacles.push(new Obstacle(confX, confY - confH / 2, confW, 0.2, 14, 0xaaccdd, 5));
  obstacles.push(new Obstacle(confX, confY + confH / 2, confW * 0.4, 0.2, 14, 0xaaccdd, 5)); // gap for door

  // Open office desks scattered in the middle areas
  for (let dx = 15; dx < mapWidth - 15; dx += 6) {
    for (let dy = 15; dy < mapHeight - 15; dy += 5) {
      // Skip conference room area
      if (Math.abs(dx - cx) < confW && Math.abs(dy - cy) < confH) continue;
      // Skip corners
      if (corners.some((c) => Math.abs(dx - c.x - cornerSize / 2) < cornerSize / 2 && Math.abs(dy - c.y - cornerSize / 2) < cornerSize / 2)) continue;

      if (Math.random() < 0.6) {
        const deskC = config.buildingColors[Math.floor(Math.random() * config.buildingColors.length)]!;
        obstacles.push(new Obstacle(dx, dy, 1.2, 0.6, 8, deskC, 5));
        // Chair
        if (Math.random() < 0.5) {
          obstacles.push(new Obstacle(dx + 0.8, dy, 0.4, 0.4, 6, 0x333333, 3));
        }
        // Breakable on desk
        if (Math.random() < 0.3) {
          breakables.push(new BreakableEntity(BreakableType.FLAMINGO, dx + randomRange(-0.5, 0.5), dy + randomRange(-0.3, 0.3)));
        }
      }
    }
  }

  // Scattered breakables (wastebaskets, coffee cups as "flamingos")
  for (let i = 0; i < 20; i++) {
    breakables.push(new BreakableEntity(pickBreakableType(), randomRange(5, mapWidth - 5), randomRange(5, mapHeight - 5)));
  }

  console.log(`[LevelGen] Open Office — ${obstacles.length} obstacles, ${breakables.length} breakables`);
  return { tilemap, obstacles, breakables };
}

/**
 * Infinite Feed Level — dark void with floating digital structures, neon accents.
 */
function generateFeedLevel(mapWidth: number, mapHeight: number, config: ILevelConfig): ILevelData {
  const tilemap = new IsometricTilemap(mapWidth, mapHeight);
  const obstacles: Obstacle[] = [];
  const breakables: BreakableEntity[] = [];

  // Dark void floor
  for (let x = 0; x < mapWidth; x++) {
    for (let y = 0; y < mapHeight; y++) {
      tilemap.setTile(x, y, TileType.VOID);
    }
  }

  // Floating "screen" obstacles — rectangular blocks in neon colors
  const neonColors = [0x6644aa, 0x4488cc, 0x44aa88, 0xaa44cc, 0xcc4488];
  for (let i = 0; i < 40; i++) {
    const fx = randomRange(5, mapWidth - 5);
    const fy = randomRange(5, mapHeight - 5);
    // Skip spawn area
    if (Math.abs(fx - mapWidth / 2) < 8 && Math.abs(fy - mapHeight / 2) < 8) continue;

    const color = neonColors[Math.floor(Math.random() * neonColors.length)]!;
    const w = 0.8 + Math.random() * 2;
    const h = 0.5 + Math.random() * 1.5;
    const vh = 10 + Math.random() * 25;
    obstacles.push(new Obstacle(fx, fy, w, h, vh, color, Math.floor(vh / 2)));
  }

  // "Data stream" pathways — thin long obstacles
  for (let i = 0; i < 8; i++) {
    const isHoriz = Math.random() < 0.5;
    const sx = randomRange(10, mapWidth - 10);
    const sy = randomRange(10, mapHeight - 10);
    if (isHoriz) {
      obstacles.push(new Obstacle(sx, sy, 6 + Math.random() * 4, 0.2, 4, 0x3366aa, 2));
    } else {
      obstacles.push(new Obstacle(sx, sy, 0.2, 6 + Math.random() * 4, 4, 0x3366aa, 2));
    }
  }

  // Breakables — "glitch" objects
  for (let i = 0; i < 30; i++) {
    const bx = randomRange(5, mapWidth - 5);
    const by = randomRange(5, mapHeight - 5);
    breakables.push(new BreakableEntity(pickBreakableType(), bx, by));
  }

  console.log(`[LevelGen] Infinite Feed — ${obstacles.length} obstacles, ${breakables.length} breakables`);
  return { tilemap, obstacles, breakables };
}

/** Pick a random breakable type with weighted distribution */
function pickBreakableType(): BreakableType {
  const roll = Math.random();
  if (roll < 0.35) return BreakableType.MAILBOX;
  if (roll < 0.60) return BreakableType.FLAMINGO;
  if (roll < 0.85) return BreakableType.GRILL;
  return BreakableType.SHED;
}

/**
 * Generate a level by ID using the level config system.
 * Each level has a distinct layout pattern + visual palette.
 */
export function generateLevel(levelId: string, mapWidth: number, mapHeight: number): ILevelData {
  const config = LEVEL_CONFIGS[levelId];
  if (!config) {
    console.warn(`[LevelGen] Unknown level '${levelId}', falling back to boomer-suburb`);
    return generateBoomerLevel(mapWidth, mapHeight);
  }

  // Dispatch to level-specific generators
  switch (levelId) {
    case 'boomer-suburb':
      return generateBoomerLevel(mapWidth, mapHeight);
    case 'genx-stripmall':
      return generateStripMallLevel(mapWidth, mapHeight, config);
    case 'millennial-office':
      return generateOfficeLevel(mapWidth, mapHeight, config);
    case 'genz-feed':
      return generateFeedLevel(mapWidth, mapHeight, config);
    default:
      break;
  }

  // Fallback generic generator
  const tilemap = new IsometricTilemap(mapWidth, mapHeight);
  const obstacles: Obstacle[] = [];
  const breakables: BreakableEntity[] = [];

  const blockSize = config.blockSize;
  const roadWidth = config.roadWidth;

  // Generate tile grid based on level layout
  for (let x = 0; x < mapWidth; x++) {
    for (let y = 0; y < mapHeight; y++) {
      const inRoadX = x % (blockSize + roadWidth) < roadWidth;
      const inRoadY = y % (blockSize + roadWidth) < roadWidth;

      if (inRoadX || inRoadY) {
        tilemap.setTile(x, y, TileType.ROAD);
      } else {
        tilemap.setTile(x, y, TileType.GROUND);
      }
    }
  }

  // Place buildings and objects per block
  const blocksX = Math.floor(mapWidth / (blockSize + roadWidth));
  const blocksY = Math.floor(mapHeight / (blockSize + roadWidth));

  for (let bx = 0; bx < blocksX; bx++) {
    for (let by = 0; by < blocksY; by++) {
      const blockStartX = bx * (blockSize + roadWidth) + roadWidth;
      const blockStartY = by * (blockSize + roadWidth) + roadWidth;
      const blockCenterX = blockStartX + blockSize / 2;
      const blockCenterY = blockStartY + blockSize / 2;

      // Keep center block open for hero spawn
      if (Math.abs(blockCenterX - mapWidth / 2) < blockSize &&
          Math.abs(blockCenterY - mapHeight / 2) < blockSize) {
        // Spawn area — just a few trees and breakables
        for (let i = 0; i < 3; i++) {
          const tx = blockStartX + randomRange(1, blockSize - 1);
          const ty = blockStartY + randomRange(1, blockSize - 1);
          obstacles.push(new Obstacle(tx, ty, 0.6, 0.6,
            30 + Math.random() * 12, config.treeColor, 40));
        }
        for (let i = 0; i < 2; i++) {
          breakables.push(new BreakableEntity(
            pickBreakableType(),
            blockStartX + randomRange(2, blockSize - 2),
            blockStartY + randomRange(2, blockSize - 2)
          ));
        }
        continue;
      }

      // Buildings — number and size from config
      const houseCount = config.housesPerBlock[0] +
        Math.floor(Math.random() * (config.housesPerBlock[1] - config.housesPerBlock[0] + 1));
      for (let h = 0; h < houseCount; h++) {
        const color = config.buildingColors[Math.floor(Math.random() * config.buildingColors.length)]!;
        const w = 1.5 + Math.random() * 1.5;
        const d = 1.5 + Math.random() * 1.0;
        const vh = 30 + Math.random() * 16;
        const hx = blockStartX + 1.5 + (h * (blockSize / houseCount)) + randomRange(-0.5, 0.5);
        const hy = blockStartY + 1.5 + randomRange(0, blockSize * 0.4);
        if (hx > 1 && hx < mapWidth - 2 && hy > 1 && hy < mapHeight - 2) {
          obstacles.push(new Obstacle(hx, hy, w, d, vh, color, 50));
        }
      }

      // Trees
      const treeCount = config.treesPerBlock[0] +
        Math.floor(Math.random() * (config.treesPerBlock[1] - config.treesPerBlock[0] + 1));
      for (let tr = 0; tr < treeCount; tr++) {
        const tx = blockStartX + randomRange(0.5, blockSize - 0.5);
        const ty = blockStartY + randomRange(3, blockSize - 0.5);
        if (tx > 0 && tx < mapWidth && ty > 0 && ty < mapHeight) {
          const treeVh = 28 + Math.random() * 14;
          obstacles.push(new Obstacle(tx, ty, 0.5 + Math.random() * 0.3, 0.5 + Math.random() * 0.3,
            treeVh, config.treeColor, 40));
        }
      }

      // Small obstacles (fences, cars, bushes)
      const smallCount = 1 + Math.floor(Math.random() * 2);
      for (let s = 0; s < smallCount; s++) {
        const sx = blockStartX + randomRange(0.5, blockSize - 0.5);
        const sy = blockStartY + randomRange(0.5, blockSize - 0.5);
        if (sx > 0 && sx < mapWidth && sy > 0 && sy < mapHeight) {
          const isHorizontal = Math.random() < 0.5;
          obstacles.push(new Obstacle(sx, sy,
            isHorizontal ? 1.5 + Math.random() : 0.5,
            isHorizontal ? 0.3 : 0.5 + Math.random(),
            8 + Math.random() * 8, config.fenceColor, 5));
        }
      }

      // Breakables
      const breakableCount = config.breakablesPerBlock[0] +
        Math.floor(Math.random() * (config.breakablesPerBlock[1] - config.breakablesPerBlock[0] + 1));
      for (let b = 0; b < breakableCount; b++) {
        breakables.push(new BreakableEntity(
          pickBreakableType(),
          blockStartX + randomRange(0.5, blockSize - 0.5),
          blockStartY + randomRange(0.5, blockSize - 0.5)
        ));
      }
    }
  }

  console.log(`[LevelGen] Generated '${config.name}' — ${obstacles.length} obstacles, ${breakables.length} breakables`);
  return { tilemap, obstacles, breakables };
}
