/**
 * Level Configuration — defines the visual and structural properties
 * of each game level. Used by the level generator to create distinct
 * environments per generation.
 */

/** Level visual configuration */
export interface ILevelConfig {
  readonly id: string;
  readonly name: string;
  readonly generation: string;

  // Tile colors
  readonly groundColor: number;
  readonly roadColor: number;
  readonly groundVariation: number;

  // Layout
  readonly blockSize: number;
  readonly roadWidth: number;

  // Obstacle palette
  readonly buildingColors: number[];
  readonly treeColor: number;
  readonly fenceColor: number;

  // Atmosphere
  readonly ambientTint: number;
  readonly shadowColor: number;
  readonly shadowOpacity: number;
  readonly skyColor: number;

  // Density
  readonly housesPerBlock: [number, number]; // min, max
  readonly treesPerBlock: [number, number];
  readonly breakablesPerBlock: [number, number];
}

/** Level configurations for all 4 levels */
export const LEVEL_CONFIGS: Record<string, ILevelConfig> = {
  'boomer-suburb': {
    id: 'boomer-suburb',
    name: 'The Suburb',
    generation: 'Boomer',
    groundColor: 0x5a8a2e,
    roadColor: 0x7a7a6a,
    groundVariation: 0.06,
    blockSize: 12,
    roadWidth: 2,
    buildingColors: [0xc4a882, 0xb89870, 0xd4b892, 0xddc4a0, 0xccbb99, 0xaa6644],
    treeColor: 0x447733,
    fenceColor: 0x998877,
    ambientTint: 0xfff5e0,
    shadowColor: 0x8b7355,
    shadowOpacity: 0.25,
    skyColor: 0x87ceeb,
    housesPerBlock: [1, 2],
    treesPerBlock: [2, 5],
    breakablesPerBlock: [2, 5],
  },
  'genx-stripmall': {
    id: 'genx-stripmall',
    name: 'The Strip Mall',
    generation: 'Gen X',
    groundColor: 0x4a4a44,
    roadColor: 0x2a2a28,
    groundVariation: 0.03,
    blockSize: 14,
    roadWidth: 3,
    buildingColors: [0x888888, 0x777766, 0x999988, 0x666655, 0x7a7a6a],
    treeColor: 0x556644,
    fenceColor: 0x666666,
    ambientTint: 0xd4c5b0,
    shadowColor: 0x4a4a4a,
    shadowOpacity: 0.35,
    skyColor: 0x8899aa,
    housesPerBlock: [1, 3],
    treesPerBlock: [0, 2],
    breakablesPerBlock: [3, 6],
  },
  'millennial-office': {
    id: 'millennial-office',
    name: 'Open Office Space',
    generation: 'Millennial',
    groundColor: 0x555560,
    roadColor: 0x484850,
    groundVariation: 0.02,
    blockSize: 10,
    roadWidth: 2,
    buildingColors: [0xeeddcc, 0xddccbb, 0xccbbaa, 0xffeedd, 0xf5e8d8],
    treeColor: 0x668855,
    fenceColor: 0xcccccc,
    ambientTint: 0xfff0e8,
    shadowColor: 0x6b5b73,
    shadowOpacity: 0.20,
    skyColor: 0xeeddcc,
    housesPerBlock: [2, 3],
    treesPerBlock: [1, 3],
    breakablesPerBlock: [2, 4],
  },
  'genz-feed': {
    id: 'genz-feed',
    name: 'The Infinite Feed',
    generation: 'Gen Z',
    groundColor: 0x2a2040,
    roadColor: 0x201838,
    groundVariation: 0.08,
    blockSize: 10,
    roadWidth: 2,
    buildingColors: [0x443366, 0x553377, 0x332255, 0x554488, 0x3a2a55],
    treeColor: 0x445566,
    fenceColor: 0x554477,
    ambientTint: 0xe0d0ff,
    shadowColor: 0x200040,
    shadowOpacity: 0.40,
    skyColor: 0x100020,
    housesPerBlock: [1, 2],
    treesPerBlock: [1, 4],
    breakablesPerBlock: [3, 6],
  },
};
