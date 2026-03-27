/**
 * @file hero-roster.ts
 * RaidBall — Hero roster data and loadout type definitions.
 *
 * Defines the five selectable heroes and the LoadoutData bag that flows from
 * the LoadoutScene into the RaidArenaScene.
 *
 * Each hero has a **slot configuration** of weapon slots (W) and quest slots (Q).
 * Every slot has an individual cost cap. The player must spend exactly 20 points
 * across all slots before entering a raid.
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3.1 (Hero Classes)
 *   - design/gdd/raidball-hero-system.md §3.2 (Slot Configuration System)
 *
 * @example
 * ```ts
 * import { HERO_ROSTER, type LoadoutData } from '../data/hero-roster';
 *
 * const warlord = HERO_ROSTER[0]; // { id: 'warlord', slotConfig: { weapon: [4,4,3,3,3], quest: [3] }, ... }
 * ```
 */

// ---------------------------------------------------------------------------
// Hero definition
// ---------------------------------------------------------------------------

/** Class archetype identifier. */
export type HeroId = 'warlord' | 'paladin' | 'duelist' | 'cleric' | 'necromancer';

/**
 * Slot configuration for a hero.
 *
 * Each number in `weapon` and `quest` arrays is the cost cap for that slot,
 * listed largest to smallest (matching design notation W(n/n/...) Q(n/n/...)).
 *
 * The sum of all caps is `totalMaxCapacity` (always 20–25 per design rules).
 */
export interface SlotConfig {
  /** Cost caps for weapon slots, largest first. Length 2–6. */
  readonly weapon: readonly number[];
  /** Cost caps for quest slots, largest first. Length 1–3. */
  readonly quest: readonly number[];
}

/** Static descriptor for a selectable player hero. */
export interface HeroDefinition {
  /** Unique identifier used for keying and save state. */
  readonly id: HeroId;
  /** Short display label shown inside the arena slot (1–2 chars). */
  readonly label: string;
  /** Hero name shown in the loadout UI. */
  readonly name: string;
  /** Fill color for the player's arena slot (0xRRGGBB). */
  readonly color: number;
  /** One-sentence class description shown in the loadout UI. */
  readonly description: string;
  /**
   * Weapon and quest slot configuration.
   * The sum of all slot caps equals totalMaxCapacity (20 for free heroes).
   */
  readonly slotConfig: SlotConfig;
  /**
   * Sum of all slot caps. Must be >= 20.
   * At exactly 20 the player has no slack — every point is meaningful.
   */
  readonly totalMaxCapacity: number;
  /**
   * Combat type affinity — determines which arc row the hero occupies.
   * MELEE heroes anchor the front arc; RANGED heroes the back arc.
   */
  readonly type: 'MELEE' | 'RANGED';
  /**
   * Elemental affinity shown on the hero card.
   * Fire / Ice / Earth / Dark.
   */
  readonly element: 'FIRE' | 'ICE' | 'EARTH' | 'DARK';
  /**
   * Short archetype role label (e.g. "Frontline Bruiser", "Quest Hunter").
   * Displayed prominently on the hero select card.
   */
  readonly role: string;
  /**
   * One-sentence passive ability description shown on the hero select card.
   */
  readonly passive: string;
  /**
   * One-sentence draft strategy hint displayed on the hero select screen.
   */
  readonly draftStrategy: string;
}

/**
 * The five selectable player heroes.
 *
 * All five are free (starter heroes). Slot configurations follow the design
 * doc §3.2 notation W(caps) Q(caps). The sum of all caps = totalMaxCapacity.
 */
export const HERO_ROSTER: readonly HeroDefinition[] = [
  // ── 1. Warlord — W(4/4/3/3/3) Q(3) ────────────────────────────────────────
  {
    id: 'warlord',
    label: 'WL',
    name: 'Warlord',
    color: 0xff8844,
    description: 'Five cheap sleepers. Wide attack. Rewards running the numbers.',
    type: 'MELEE',
    element: 'EARTH',
    slotConfig: {
      weapon: [4, 4, 3, 3, 3],
      quest: [3],
    },
    totalMaxCapacity: 20,
    role: 'Wide-Field Bruiser',
    passive: 'Each filled weapon slot grants +1 Fight Point per wave.',
    draftStrategy: 'Go wide with five cheap sleepers — hit your cap on every slot and let variance reward you.',
  },

  // ── 2. Paladin — W(5/5/4) Q(3/3) ──────────────────────────────────────────
  {
    id: 'paladin',
    label: 'PA',
    name: 'Paladin',
    color: 0xffdd44,
    description: 'Tank frontliner. Balanced slots, sustained healing aura.',
    type: 'MELEE',
    element: 'EARTH',
    slotConfig: {
      weapon: [5, 5, 4],
      quest: [3, 3],
    },
    totalMaxCapacity: 20,
    role: 'Frontline Tank',
    passive: 'Healing aura restores 5 HP per second while at least one quest slot is filled.',
    draftStrategy: 'Balanced distribution — two solid mid-tier players, a reliable third, two safe quest picks.',
  },

  // ── 3. Duelist — W(10/5) Q(5) ──────────────────────────────────────────────
  {
    id: 'duelist',
    label: 'DU',
    name: 'Duelist',
    color: 0xff4444,
    description: 'Glass cannon. All-in on one elite star. The 10-cap slot is the bet.',
    type: 'MELEE',
    element: 'FIRE',
    slotConfig: {
      weapon: [10, 5],
      quest: [5],
    },
    totalMaxCapacity: 20,
    role: 'Glass Cannon',
    passive: 'The 10-cap weapon slot deals double damage but the Duelist takes 50% more incoming hits.',
    draftStrategy: 'All-in on one elite star player — spend 10 points on your conviction pick and build around them.',
  },

  // ── 4. Cleric — W(4/4) Q(4/4/4) ───────────────────────────────────────────
  {
    id: 'cleric',
    label: 'CL',
    name: 'Cleric',
    color: 0x44aaff,
    description: 'Quest-heavy healer. Three prop bets plus two solid weapon picks.',
    type: 'RANGED',
    element: 'ICE',
    slotConfig: {
      weapon: [4, 4],
      quest: [4, 4, 4],
    },
    totalMaxCapacity: 20,
    role: 'Quest Healer',
    passive: 'Each completed quest heals the squad for 15 HP on top of its normal reward.',
    draftStrategy: 'Stack quests — three careful prop predictions plus two solid weapon picks, and keep the raid alive.',
  },

  // ── 5. Necromancer — W(4/3/3/3/3) Q(4) ────────────────────────────────────
  {
    id: 'necromancer',
    label: 'NE',
    name: 'Necromancer',
    color: 0xaa44ff,
    description: 'Dark wide attacker. Turnovers become Revenants. Boom-or-bust roster.',
    type: 'RANGED',
    element: 'DARK',
    slotConfig: {
      weapon: [4, 3, 3, 3, 3],
      quest: [4],
    },
    totalMaxCapacity: 20,
    role: 'Dark DPS',
    passive: 'Turnovers from your weapons become Revenants that deal bonus passive damage to the boss.',
    draftStrategy: 'Five cheap players including deliberate boom-or-bust picks — turnovers become weapons.',
  },
] as const;

// ---------------------------------------------------------------------------
// Loadout data bag
// ---------------------------------------------------------------------------

/** Slot type discriminator. */
export type SlotKind = 'weapon' | 'quest';

/**
 * A single player assignment to one slot in the hero's slot config.
 *
 * `kind` and `slotIndex` together identify the specific slot:
 *   - kind='weapon', slotIndex=0 → first weapon slot
 *   - kind='quest',  slotIndex=1 → second quest slot
 */
export interface SlotAssignment {
  /** Whether this is a weapon slot or a quest slot. */
  readonly kind: SlotKind;
  /** Zero-based index within the kind's slot array. */
  readonly slotIndex: number;
  /** ID of the NflPlayer assigned (weapon slots) or QuestDefinition (quest slots). */
  readonly entityId: string;
  /** Points spent in this slot (1 to slot cap). */
  readonly costPaid: number;
}

/**
 * Complete loadout selected by the player before a raid.
 * Passed from LoadoutScene to RaidArenaScene.
 *
 * The player must spend exactly BUDGET_CAP points total (see loadout-system.ts).
 *
 * @example
 * ```ts
 * const loadout: LoadoutData = {
 *   hero: HERO_ROSTER[2], // Duelist
 *   slots: [
 *     { kind: 'weapon', slotIndex: 0, entityId: 'mahomes', costPaid: 7 },
 *     { kind: 'weapon', slotIndex: 1, entityId: 'henry', costPaid: 5 },
 *     { kind: 'quest',  slotIndex: 0, entityId: 'five_stars', costPaid: 3 },
 *   ],
 *   totalCost: 15,
 * };
 * manager.replace(new RaidArenaScene(app, loadout));
 * ```
 */
export interface LoadoutData {
  /** The player-selected hero. */
  readonly hero: HeroDefinition;
  /** All slot assignments. Length = total number of hero slots. */
  readonly slots: readonly SlotAssignment[];
  /** Sum of all costPaid values. Must equal BUDGET_CAP (20). */
  readonly totalCost: number;
  /**
   * NFL week number (1-based) for the selected raid.
   * Defaults to 1 if not provided (backward-compatible).
   * Used by LoadoutScene to show week-specific players and prop bets,
   * and by RaidArenaScene to select the correct scoring timeline.
   */
  readonly week?: number;
}
