/**
 * Hero Progression Store
 *
 * Tracks each hero's level and XP. Persists to localStorage.
 * RP earned in raids converts to XP at 1:1 ratio.
 * Each level requires progressively more XP (50 base, +10 per level).
 *
 * spec: design/gdd/raidball-hero-system.md (hero leveling)
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HeroProgress {
  /** Total XP accumulated across all raids. */
  totalXp: number;
  /** Current level (starts at 1). */
  level: number;
  /** XP earned toward the next level. */
  xpIntoLevel: number;
  /** XP required for the next level. */
  xpToNextLevel: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Base XP needed for level 2. */
const BASE_XP_PER_LEVEL = 50;

/** Additional XP per level (level 3 needs 60, level 4 needs 70, etc.). */
const XP_SCALING_PER_LEVEL = 10;

const STORAGE_KEY = 'raidball_hero_progression';

// ---------------------------------------------------------------------------
// Internal state
// ---------------------------------------------------------------------------

/** Map of heroId → totalXp. Loaded from localStorage on first access. */
let _store: Record<string, number> | null = null;

function _loadStore(): Record<string, number> {
  if (_store !== null) return _store;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    _store = raw ? JSON.parse(raw) as Record<string, number> : {};
  } catch {
    _store = {};
  }
  return _store;
}

function _saveStore(): void {
  if (_store === null) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_store));
  } catch {
    // localStorage full or unavailable — silently fail
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Calculate XP required to go from `level` to `level + 1`.
 */
export function xpRequiredForLevel(level: number): number {
  return BASE_XP_PER_LEVEL + (level - 1) * XP_SCALING_PER_LEVEL;
}

/**
 * Derive level and progress from total XP.
 */
function _deriveProgress(totalXp: number): HeroProgress {
  let remaining = totalXp;
  let level = 1;
  while (true) {
    const needed = xpRequiredForLevel(level);
    if (remaining < needed) {
      return { totalXp, level, xpIntoLevel: remaining, xpToNextLevel: needed };
    }
    remaining -= needed;
    level++;
  }
}

/**
 * Get a hero's current progression state.
 */
export function getHeroProgress(heroId: string): HeroProgress {
  const store = _loadStore();
  const totalXp = store[heroId] ?? 0;
  return _deriveProgress(totalXp);
}

/**
 * Award XP to a hero (from RP earned in a raid). Returns the new progress.
 * If a level-up occurred, `didLevelUp` will differ from the previous level.
 */
export function awardXp(heroId: string, xpAmount: number): { before: HeroProgress; after: HeroProgress; levelsGained: number } {
  const store = _loadStore();
  const prevTotal = store[heroId] ?? 0;
  const before = _deriveProgress(prevTotal);

  const newTotal = prevTotal + Math.max(0, Math.round(xpAmount));
  store[heroId] = newTotal;
  _saveStore();

  const after = _deriveProgress(newTotal);
  return { before, after, levelsGained: after.level - before.level };
}

/**
 * Reset all hero progression (for testing).
 */
export function resetAllProgression(): void {
  _store = {};
  _saveStore();
}

// ---------------------------------------------------------------------------
// Shop hero unlock store
// ---------------------------------------------------------------------------

const SHOP_UNLOCK_KEY = 'raidball_unlocked_shop_heroes';

let _shopUnlocks: Set<string> | null = null;

function _loadShopUnlocks(): Set<string> {
  if (_shopUnlocks !== null) return _shopUnlocks;
  try {
    const raw = localStorage.getItem(SHOP_UNLOCK_KEY);
    const arr: unknown = raw ? JSON.parse(raw) : [];
    _shopUnlocks = new Set(Array.isArray(arr) ? (arr as string[]) : []);
  } catch {
    _shopUnlocks = new Set();
  }
  return _shopUnlocks;
}

function _saveShopUnlocks(): void {
  if (_shopUnlocks === null) return;
  try {
    localStorage.setItem(SHOP_UNLOCK_KEY, JSON.stringify([..._shopUnlocks]));
  } catch {
    // localStorage full or unavailable — silently fail
  }
}

/**
 * Returns the set of hero ids that have been purchased from the Hero Shop.
 * Uses localStorage key 'raidball_unlocked_shop_heroes'.
 */
export function getUnlockedShopHeroes(): Set<string> {
  return _loadShopUnlocks();
}

/**
 * Marks a hero id as purchased from the Hero Shop and persists the change.
 */
export function unlockShopHero(id: string): void {
  const unlocks = _loadShopUnlocks();
  unlocks.add(id);
  _saveShopUnlocks();
}
