/**
 * @file nfl-week2-players.ts
 * RaidBall — NFL player roster data for Week 2.
 *
 * SUNDAY-ONLY ROSTER — NFL Week 2, September 14 2025.
 * Includes SNF (Sunday Night Football). Excludes MNF and Thursday game.
 *
 * Sunday slate games:
 *   BAL@CLE  · JAX@CIN  · DET@CHI  · PHI@KC   · BUF@NYJ
 *   NE@MIA   · IND@DEN  · CAR@ARI  · LAR@TEN  · SF@NO
 *   SEA@PIT  · DAL@NYG (OT, Aubrey 64yd FG)
 * SNF: ATL@MIN
 *
 * Key results:
 *   BAL 41-CLE         — Jackson dominant, BAL D kept CLE quiet
 *   JAX@CIN            — Chase 14 catches 158 yds 1 TD; Burrow injured early Q2
 *   DET 52-CHI         — Lions blowout, Montgomery big game
 *   DAL@NYG (OT)       — Aubrey hit 64-yd FG to send to OT, DAL wins
 *   PHI 20-KC 17       — Eagles upset; big defensive day
 *   BUF@NYJ            — Cook dominant on the ground for BUF
 *   NE@MIA             — Gibson 90-yd kickoff return TD for NE
 *   IND beat DEN       — Colts hold on
 *   CAR@ARI 27-22      — Murray leads ARI comeback
 *   SF@NO              — Purdy solid, NO held down
 *   SEA@PIT            — Tight game, PIT D shows up
 *   SNF: ATL 22-MIN 6  — Falcons dominate Sunday Night
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3.3 (NFL Player Pool)
 *
 * @example
 * ```ts
 * import { NFL_WEEK2_PLAYERS, nflWeek2PlayerById } from '../data/nfl-week2-players';
 *
 * const affordable = NFL_WEEK2_PLAYERS.filter(p => p.cost <= 5);
 * ```
 */

import type { NflPlayer } from './nfl-players';

// Re-export type so callers need only import from this file.
export type { NflPlayer };

// ---------------------------------------------------------------------------
// Roster — 48 players (Sunday + SNF, September 14 2025)
// ---------------------------------------------------------------------------

export const NFL_WEEK2_PLAYERS: readonly NflPlayer[] = [

  // ── ELITE (cost 7) ────────────────────────────────────────────────────────
  // BAL@CLE — Jackson career day, BAL 41-CLE
  {
    id: 'w2_jackson',
    name: 'L. Jackson',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'BAL',
    game: 'BAL@CLE',
    projectedFp: 36.2,
  },
  // BUF@NYJ — Allen extension of his W1 dominance
  {
    id: 'w2_allen',
    name: 'J. Allen',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'BUF',
    game: 'BUF@NYJ',
    projectedFp: 34.5,
  },

  // ── STAR (cost 5–6) ───────────────────────────────────────────────────────
  // JAX@CIN — Chase monster line (14 catches 158 yds 1 TD) despite Burrow injury
  {
    id: 'w2_chase',
    name: 'J. Chase',
    position: 'WR',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'CIN',
    game: 'JAX@CIN',
    projectedFp: 34.8,
  },
  // DET@CHI — Goff has a field day in the blowout
  {
    id: 'w2_goff',
    name: 'J. Goff',
    position: 'QB',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'DET',
    game: 'DET@CHI',
    projectedFp: 28.4,
  },
  // BUF RB — James Cook dominant in BUF win over NYJ
  {
    id: 'w2_cook',
    name: 'J. Cook',
    position: 'RB',
    cost: 5,
    row: 'MELEE',
    tier: 'STAR',
    team: 'BUF',
    game: 'BUF@NYJ',
    projectedFp: 26.1,
  },
  // SF@NO — Purdy solid as SF wins
  {
    id: 'w2_purdy',
    name: 'B. Purdy',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'SF',
    game: 'SF@NO',
    projectedFp: 24.7,
  },
  // SNF: ATL@MIN — Falcons dominate, Penix efficient
  {
    id: 'w2_penix',
    name: 'M. Penix',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'ATL',
    game: 'ATL@MIN',
    projectedFp: 22.3,
  },
  // ARI@CAR — Murray leads comeback in CAR@ARI 27-22
  {
    id: 'w2_murray',
    name: 'K. Murray',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'ARI',
    game: 'CAR@ARI',
    projectedFp: 21.8,
  },
  // DET@CHI — Montgomery big game in blowout
  {
    id: 'w2_montgomery',
    name: 'D. Montgomery',
    position: 'RB',
    cost: 5,
    row: 'MELEE',
    tier: 'STAR',
    team: 'DET',
    game: 'DET@CHI',
    projectedFp: 22.6,
  },
  // JAX@CIN — Burrow (early exit, still scores before injury)
  {
    id: 'w2_burrow',
    name: 'J. Burrow',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'CIN',
    game: 'JAX@CIN',
    projectedFp: 18.5,
  },

  // ── PRO (cost 3–4) ────────────────────────────────────────────────────────
  // DAL@NYG OT — Dak Prescott leads OT drive
  {
    id: 'w2_prescott',
    name: 'D. Prescott',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'DAL',
    game: 'DAL@NYG',
    projectedFp: 19.2,
  },
  // BAL TE — Andrews big game in BAL blowout
  {
    id: 'w2_andrews',
    name: 'M. Andrews',
    position: 'TE',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'BAL',
    game: 'BAL@CLE',
    projectedFp: 16.4,
  },
  // SF WR — Aiyuk in SF win
  {
    id: 'w2_aiyuk',
    name: 'B. Aiyuk',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'SF',
    game: 'SF@NO',
    projectedFp: 15.7,
  },
  // SF RB — McCaffrey grinds through NO defense
  {
    id: 'w2_mccaffrey',
    name: 'C. McCaffrey',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'SF',
    game: 'SF@NO',
    projectedFp: 17.3,
  },
  // PHI@KC — Hurts manages well in upset win
  {
    id: 'w2_hurts',
    name: 'J. Hurts',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PHI',
    game: 'PHI@KC',
    projectedFp: 16.9,
  },
  // NE@MIA — Gibson returns kickoff 90 yds for TD
  {
    id: 'w2_gibson',
    name: 'R. Gibson',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'NE',
    game: 'NE@MIA',
    projectedFp: 16.5,
  },
  // SEA@PIT — DK Metcalf active for PIT
  {
    id: 'w2_metcalf',
    name: 'D. Metcalf',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PIT',
    game: 'SEA@PIT',
    projectedFp: 14.8,
  },
  // DET@CHI — St. Brown another solid day
  {
    id: 'w2_st_brown',
    name: 'A. St. Brown',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'DET',
    game: 'DET@CHI',
    projectedFp: 15.2,
  },
  // SNF: ATL@MIN — London big slot day for ATL
  {
    id: 'w2_london',
    name: 'D. London',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'ATL',
    game: 'ATL@MIN',
    projectedFp: 13.4,
  },
  // PHI WR — DeVonta Smith in PHI upset
  {
    id: 'w2_smith',
    name: 'D. Smith',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PHI',
    game: 'PHI@KC',
    projectedFp: 12.8,
  },
  // IND@DEN — Colts RB workhorse
  {
    id: 'w2_taylor',
    name: 'J. Taylor',
    position: 'RB',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'IND',
    game: 'IND@DEN',
    projectedFp: 14.1,
  },
  // LAR@TEN — Stafford steady in LAR road win
  {
    id: 'w2_stafford',
    name: 'M. Stafford',
    position: 'QB',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'LAR',
    game: 'LAR@TEN',
    projectedFp: 16.3,
  },
  // BAL RB — Derrick Henry now on BAL
  {
    id: 'w2_henry',
    name: 'D. Henry',
    position: 'RB',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'BAL',
    game: 'BAL@CLE',
    projectedFp: 13.7,
  },
  // CIN WR — Higgins with backup QB after Burrow exits
  {
    id: 'w2_higgins',
    name: 'T. Higgins',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'CIN',
    game: 'JAX@CIN',
    projectedFp: 11.5,
  },

  // ── ROOKIE / STARTER / BACKUP (cost 1–2) ─────────────────────────────────
  // DAL K — Brandon Aubrey, 64-yd FG to send to OT
  {
    id: 'w2_aubrey',
    name: 'B. Aubrey',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'DAL',
    game: 'DAL@NYG',
    projectedFp: 14.6,
  },
  // SEA@PIT — Rodgers on PIT
  {
    id: 'w2_rodgers',
    name: 'A. Rodgers',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'PIT',
    game: 'SEA@PIT',
    projectedFp: 14.2,
  },
  // BAL K — Tucker reliable in blowout
  {
    id: 'w2_tucker',
    name: 'J. Tucker',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'BAL',
    game: 'BAL@CLE',
    projectedFp: 10.2,
  },
  // NE K — budget kicker for NE
  {
    id: 'w2_folk',
    name: 'N. Folk',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'NE',
    game: 'NE@MIA',
    projectedFp: 6.1,
  },
  // MIA QB — Tua bounces back at home
  {
    id: 'w2_tua',
    name: 'T. Tagovailoa',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'MIA',
    game: 'NE@MIA',
    projectedFp: 11.8,
  },
  // MIA WR — Hill targeted heavily by Tua
  {
    id: 'w2_hill',
    name: 'T. Hill',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'MIA',
    game: 'NE@MIA',
    projectedFp: 10.9,
  },
  // NYG QB — budget
  {
    id: 'w2_jones_d',
    name: 'D. Jones',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'NYG',
    game: 'DAL@NYG',
    projectedFp: 10.1,
  },
  // MIN WR — Jefferson shut down by ATL D in SNF
  {
    id: 'w2_jefferson',
    name: 'J. Jefferson',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'MIN',
    game: 'ATL@MIN',
    projectedFp: 9.4,
  },
  // SEA WR — JSN emerging for SEA
  {
    id: 'w2_jsn',
    name: 'J. Smith-Njigba',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'SEA',
    game: 'SEA@PIT',
    projectedFp: 8.9,
  },
  // JAX WR — Lawrence's go-to target
  {
    id: 'w2_kirk',
    name: 'C. Kirk',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'JAX',
    game: 'JAX@CIN',
    projectedFp: 9.3,
  },
  // DEN RB — Javonte Williams
  {
    id: 'w2_williams',
    name: 'J. Williams',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'DEN',
    game: 'IND@DEN',
    projectedFp: 9.0,
  },
  // CAR QB — Bryce Young fighting in ARI
  {
    id: 'w2_young',
    name: 'B. Young',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'CAR',
    game: 'CAR@ARI',
    projectedFp: 8.7,
  },
  // ARI WR — McBride budget
  {
    id: 'w2_mcbride',
    name: 'T. McBride',
    position: 'TE',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'ARI',
    game: 'CAR@ARI',
    projectedFp: 8.4,
  },
  // NO RB — Kamara holds steady for NO
  {
    id: 'w2_kamara',
    name: 'A. Kamara',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'NO',
    game: 'SF@NO',
    projectedFp: 9.7,
  },
  // TEN QB — Will Levis for TEN
  {
    id: 'w2_levis',
    name: 'W. Levis',
    position: 'QB',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'TEN',
    game: 'LAR@TEN',
    projectedFp: 7.8,
  },
  // PHI K — Jake Elliott in upset win
  {
    id: 'w2_elliott',
    name: 'J. Elliott',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'PHI',
    game: 'PHI@KC',
    projectedFp: 7.4,
  },
  // MIN K — budget fill
  {
    id: 'w2_joseph',
    name: 'G. Joseph',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'MIN',
    game: 'ATL@MIN',
    projectedFp: 5.2,
  },
  // CLE QB — budget
  {
    id: 'w2_flacco',
    name: 'J. Flacco',
    position: 'QB',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'CLE',
    game: 'BAL@CLE',
    projectedFp: 6.6,
  },

] as const;

// ---------------------------------------------------------------------------
// Lookup helper
// ---------------------------------------------------------------------------

/**
 * Look up a Week 2 player by id. Returns undefined if not found.
 *
 * @example
 * ```ts
 * const p = nflWeek2PlayerById('w2_chase'); // NflPlayer | undefined
 * ```
 */
export function nflWeek2PlayerById(id: string): NflPlayer | undefined {
  return NFL_WEEK2_PLAYERS.find((p) => p.id === id);
}
