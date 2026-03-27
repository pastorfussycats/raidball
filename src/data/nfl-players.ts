/**
 * @file nfl-players.ts
 * RaidBall — NFL player roster data.
 *
 * Each player has a salary cost (1–7) and a row affinity (MELEE front-arc or
 * RANGED back-arc). Players are displayed in the loadout picker filtered by
 * the selected weapon slot's cap.
 *
 * Design contract:
 *   - Salary values are fixed; no partial cost or stepper.
 *   - The slot cap FILTERS which players appear — players costing more than
 *     the slot cap are hidden for that slot.
 *   - All values must remain in this file (data-driven, not scattered in UI code).
 *   - Cost range is currently 1–7. Slot caps can reach 10 (Duelist's W(10) slot),
 *     which is intentional — the player may spend less than the cap.
 *
 * SUNDAY-ONLY ROSTER — NFL Week 1, September 7 2025.
 * Only players from the 13 Sunday games are included:
 *   TB@ATL · CIN@CLE · IND@MIA · LV@NE · ARI@NO · PIT@NYJ · WAS@NYG
 *   JAX@CAR · DEN@TEN · SF@SEA · GB@DET · LAR@HOU · BAL@BUF
 *
 * Thursday teams (PHI, DAL) and Friday teams (KC, LAC) are excluded.
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3.3 (20-Hero Roster / NFL Player Pool)
 *
 * Roster size: 48 players
 *   ELITE  (7):   2 players  — Josh Allen, Lamar Jackson
 *   STAR   (5–6): 10 players — elite skill positions
 *   PRO    (3–4): 20 players — solid mid-tier choices
 *   ROOKIE (1–2): 16 players — budget fillers
 *
 * @example
 * ```ts
 * import { NFL_PLAYERS, nflPlayerById } from '../data/nfl-players';
 *
 * // All players affordable for a slot capped at 5:
 * const affordable = NFL_PLAYERS.filter(p => p.cost <= 5);
 * ```
 */

// ---------------------------------------------------------------------------
// NFL player definition
// ---------------------------------------------------------------------------

/** Row affinity determines which arc the player reinforces in the arena. */
export type NflRow = 'MELEE' | 'RANGED';

/** Static descriptor for a draftable NFL player. */
export interface NflPlayer {
  /** Unique identifier (slug, never shown to the player). */
  readonly id: string;
  /** Display name shown in the loadout picker. */
  readonly name: string;
  /** Position abbreviation shown as the slot label in the arena. */
  readonly position: string;
  /**
   * Salary cost in loadout budget units (1–7).
   * Budget cap: 20 total per raid. Hero slot = free.
   * Weapon slot cap filters which players are visible per slot.
   */
  readonly cost: number;
  /** Which arc row this player fills when assigned to a slot. */
  readonly row: NflRow;
  /**
   * Tier label for visual grouping in the picker.
   * 'ELITE' = cost 7, 'STAR' = cost 5–6, 'PRO' = cost 3–4, 'ROOKIE' = cost 1–2.
   */
  readonly tier: 'ELITE' | 'STAR' | 'PRO' | 'STARTER' | 'ROOKIE' | 'BACKUP';
  /** NFL team abbreviation (Sunday-only teams). */
  readonly team: string;
  /** Game matchup string (e.g., "BUF@BAL"). */
  readonly game: string;
  /** Projected fantasy points for this week (pre-game estimate). */
  readonly projectedFp: number;
}

// ---------------------------------------------------------------------------
// Roster — 48 players (Sunday September 7, 2025 only)
// ---------------------------------------------------------------------------

export const NFL_PLAYERS: readonly NflPlayer[] = [

  // ── ELITE (cost 7) ──────────────────────────────────────────────────────
  // BAL@BUF headliner. Allen had one of the best games of Week 1.
  {
    id: 'allen',
    name: 'J. Allen',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'BUF',
    game: 'BAL@BUF',
    projectedFp: 36.8,
  },
  // BAL QB — ran all over BUF
  {
    id: 'jackson',
    name: 'L. Jackson',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'BAL',
    game: 'BAL@BUF',
    projectedFp: 34.2,
  },

  // ── STAR (cost 5–6) ─────────────────────────────────────────────────────
  // MIA WR — Sunday slate's premier skill threat
  {
    id: 'hill',
    name: 'T. Hill',
    position: 'WR',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'MIA',
    game: 'IND@MIA',
    projectedFp: 28.4,
  },
  // CIN WR — Chase-Burrow connection is always a fantasy engine
  {
    id: 'chase',
    name: 'J. Chase',
    position: 'WR',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'CIN',
    game: 'CIN@CLE',
    projectedFp: 27.1,
  },
  // CIN QB — elite passer, premium cost
  {
    id: 'burrow',
    name: 'J. Burrow',
    position: 'QB',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'CIN',
    game: 'CIN@CLE',
    projectedFp: 26.5,
  },
  // SF RB — volume + receiving workhorse
  {
    id: 'mccaffrey',
    name: 'C. McCaffrey',
    position: 'RB',
    cost: 5,
    row: 'MELEE',
    tier: 'STAR',
    team: 'SF',
    game: 'SF@SEA',
    projectedFp: 24.9,
  },
  // BAL TE
  {
    id: 'andrews',
    name: 'M. Andrews',
    position: 'TE',
    cost: 5,
    row: 'MELEE',
    tier: 'STAR',
    team: 'BAL',
    game: 'BAL@BUF',
    projectedFp: 18.3,
  },
  // GB WR — premier route runner
  {
    id: 'jefferson',
    name: 'J. Jefferson',
    position: 'WR',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'GB',
    game: 'GB@DET',
    projectedFp: 22.7,
  },
  // PIT QB — Rodgers signed with Pittsburgh for 2025; DK Metcalf traded to PIT
  {
    id: 'rodgers',
    name: 'A. Rodgers',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'PIT',
    game: 'PIT@NYJ',
    projectedFp: 21.4,
  },
  // PIT WR — DK Metcalf traded to PIT, Rodgers' top target
  {
    id: 'metcalf',
    name: 'D. Metcalf',
    position: 'WR',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'PIT',
    game: 'PIT@NYJ',
    projectedFp: 20.8,
  },

  // ── PRO (cost 3–4) ───────────────────────────────────────────────────────
  // TEN RB — powerful back on a run-first team
  {
    id: 'henry',
    name: 'D. Henry',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'TEN',
    game: 'DEN@TEN',
    projectedFp: 17.6,
  },
  // SF TE — elite receiving TE
  {
    id: 'kittle',
    name: 'G. Kittle',
    position: 'TE',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'SF',
    game: 'SF@SEA',
    projectedFp: 15.2,
  },
  // LAR QB — veteran QB on Sunday slate
  {
    id: 'stafford',
    name: 'M. Stafford',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'LAR',
    game: 'LAR@HOU',
    projectedFp: 18.9,
  },
  // NO RB — dual-threat back
  {
    id: 'kamara',
    name: 'A. Kamara',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'NO',
    game: 'ARI@NO',
    projectedFp: 16.4,
  },
  // WAS WR — electric WR1
  {
    id: 'henry_t',
    name: 'T. Henry',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'WAS',
    game: 'WAS@NYG',
    projectedFp: 15.8,
  },
  // CIN WR — big-bodied slot threat
  {
    id: 'higgins',
    name: 'T. Higgins',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'CIN',
    game: 'CIN@CLE',
    projectedFp: 14.5,
  },
  // LV TE — reliable red-zone target; Waller on LV
  {
    id: 'waller',
    name: 'D. Waller',
    position: 'TE',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'LV',
    game: 'LV@NE',
    projectedFp: 13.7,
  },
  // WAS WR — slot receiver, connection with WAS QB
  {
    id: 'mclaurin',
    name: 'T. McLaurin',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'WAS',
    game: 'WAS@NYG',
    projectedFp: 14.1,
  },
  // GB QB — Love is the starting QB
  {
    id: 'love',
    name: 'J. Love',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'GB',
    game: 'GB@DET',
    projectedFp: 19.3,
  },
  // IND QB — Daniel Jones signed with IND for 2025
  {
    id: 'jones_d',
    name: 'D. Jones',
    position: 'QB',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'IND',
    game: 'IND@MIA',
    projectedFp: 14.8,
  },
  // LV QB — Geno Smith signed with LV for 2025
  {
    id: 'geno',
    name: 'G. Smith',
    position: 'QB',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'LV',
    game: 'LV@NE',
    projectedFp: 16.2,
  },
  // DET WR — DPOY-level threat in passing game
  {
    id: 'st_brown',
    name: 'A. St. Brown',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'DET',
    game: 'GB@DET',
    projectedFp: 16.9,
  },
  // ATL RB — workhorse back
  {
    id: 'robinson',
    name: 'B. Robinson',
    position: 'RB',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'ATL',
    game: 'TB@ATL',
    projectedFp: 13.1,
  },
  // PIT RB — Najee Harris running behind OL
  {
    id: 'najee',
    name: 'N. Harris',
    position: 'RB',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'PIT',
    game: 'PIT@NYJ',
    projectedFp: 12.4,
  },
  // HOU WR — Tank Dell emerging as WR2
  {
    id: 'dell',
    name: 'T. Dell',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'HOU',
    game: 'LAR@HOU',
    projectedFp: 11.8,
  },
  // JAX RB — workhorse on JAX offense
  {
    id: 'etienne',
    name: 'T. Etienne',
    position: 'RB',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'JAX',
    game: 'JAX@CAR',
    projectedFp: 13.6,
  },
  // TB WR — veteran speedster on TB
  {
    id: 'jones_jerry',
    name: 'J. Jones',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'TB',
    game: 'TB@ATL',
    projectedFp: 10.9,
  },
  // BUF WR — Allen's top target
  {
    id: 'diggs',
    name: 'S. Diggs',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'BUF',
    game: 'BAL@BUF',
    projectedFp: 12.7,
  },
  // NYJ WR — main target for NYJ passing game
  {
    id: 'wilson_g',
    name: 'G. Wilson',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'NYJ',
    game: 'PIT@NYJ',
    projectedFp: 11.3,
  },

  // ── ROOKIE (cost 1–2) ────────────────────────────────────────────────────
  // BUF K — Tyler Bass, reliable kicker
  {
    id: 'bass',
    name: 'T. Bass',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'BUF',
    game: 'BAL@BUF',
    projectedFp: 8.2,
  },
  // BAL K — Justin Tucker, GOAT kicker
  {
    id: 'tucker',
    name: 'J. Tucker',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'BAL',
    game: 'BAL@BUF',
    projectedFp: 9.1,
  },
  // TB K — Ryan Succop
  {
    id: 'succop',
    name: 'R. Succop',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'TB',
    game: 'TB@ATL',
    projectedFp: 6.4,
  },
  // DEN K — Wil Lutz on DEN for 2025
  {
    id: 'lutz',
    name: 'W. Lutz',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'DEN',
    game: 'DEN@TEN',
    projectedFp: 6.8,
  },
  // CIN K — Evan McPherson, big leg
  {
    id: 'mcpherson',
    name: 'E. McPherson',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'CIN',
    game: 'CIN@CLE',
    projectedFp: 8.6,
  },
  // MIA K
  {
    id: 'sanders_k',
    name: 'J. Sanders',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'MIA',
    game: 'IND@MIA',
    projectedFp: 6.2,
  },
  // SF QB depth
  {
    id: 'purdy',
    name: 'B. Purdy',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'SF',
    game: 'SF@SEA',
    projectedFp: 11.4,
  },
  // NYJ QB — Aaron Rodgers is on PIT; NYJ starting QB in 2025
  {
    id: 'wilson_z',
    name: 'Z. Wilson',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'NYJ',
    game: 'PIT@NYJ',
    projectedFp: 10.2,
  },
  // HOU QB — C.J. Stroud
  {
    id: 'stroud',
    name: 'C.J. Stroud',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'HOU',
    game: 'LAR@HOU',
    projectedFp: 12.8,
  },
  // IND QB depth / ARI
  {
    id: 'murray',
    name: 'K. Murray',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'ARI',
    game: 'ARI@NO',
    projectedFp: 13.5,
  },
  // DEN QB
  {
    id: 'bo_nix',
    name: 'B. Nix',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'DEN',
    game: 'DEN@TEN',
    projectedFp: 11.7,
  },
  // SEA RB
  {
    id: 'walker',
    name: 'K. Walker',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'SEA',
    game: 'SF@SEA',
    projectedFp: 10.4,
  },
  // CLE RB
  {
    id: 'hunt',
    name: 'K. Hunt',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'CLE',
    game: 'CIN@CLE',
    projectedFp: 9.8,
  },
  // CAR RB
  {
    id: 'hubbard',
    name: 'C. Hubbard',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'CAR',
    game: 'JAX@CAR',
    projectedFp: 9.3,
  },
  // JAX WR — Zay Jones on JAX
  {
    id: 'zay_jones',
    name: 'Z. Jones',
    position: 'WR',
    cost: 1,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'JAX',
    game: 'JAX@CAR',
    projectedFp: 6.5,
  },
  // DET RB
  {
    id: 'montgomery',
    name: 'D. Montgomery',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'DET',
    game: 'GB@DET',
    projectedFp: 10.9,
  },
  // ATL WR — London emerging
  {
    id: 'london',
    name: 'D. London',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'ATL',
    game: 'TB@ATL',
    projectedFp: 9.6,
  },
  // NO WR depth
  {
    id: 'olave',
    name: 'C. Olave',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'NO',
    game: 'ARI@NO',
    projectedFp: 10.1,
  },
  // NE budget fill
  {
    id: 'henry_ne',
    name: 'H. Henry',
    position: 'TE',
    cost: 1,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'NE',
    game: 'LV@NE',
    projectedFp: 5.8,
  },
  // NYG budget
  {
    id: 'slayton',
    name: 'D. Slayton',
    position: 'WR',
    cost: 1,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'NYG',
    game: 'WAS@NYG',
    projectedFp: 5.4,
  },

] as const;

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

/**
 * Look up a single player by id. Returns undefined if not found.
 *
 * @example
 * ```ts
 * const p = nflPlayerById('allen'); // NflPlayer | undefined
 * ```
 */
export function nflPlayerById(id: string): NflPlayer | undefined {
  return NFL_PLAYERS.find((p) => p.id === id);
}
