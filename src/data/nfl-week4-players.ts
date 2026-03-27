/**
 * @file nfl-week4-players.ts
 * RaidBall — NFL player roster data for Week 4.
 *
 * SUNDAY-ONLY ROSTER — NFL Week 4, September 28 2025.
 * Includes SNF. Excludes MNF and Thursday game.
 * Includes International game: PIT@MIN in Dublin (Sunday).
 *
 * Sunday slate games:
 *   KC@BAL (37-20)   · DET@CLE (34-10)  · NE@CAR (42-13)  · BUF@NO (31-19)
 *   ATL@WAS (34-27)  · PHI@TB (31-25)   · HOU@TEN (26-0)  · LAR@IND (27-20)
 *   JAX@SF (26-21)   · CHI@LV (25-24)   · GB@DAL (40-40 TIE)
 * International: PIT@MIN (24-21, Dublin)
 *
 * Key results:
 *   KC 37-BAL 20      — Mahomes 4 TDs; Chiefs dominant
 *   DET 34-CLE 10     — Lions continue to roll
 *   NE 42-CAR 13      — Maye 2 TDs; NE bounce-back
 *   BUF 31-NO 19      — Allen 3 TDs
 *   ATL 34-WAS 27     — Close ATL win
 *   PHI 31-TB 25      — PHI holds on
 *   HOU 26-TEN 0      — Shutout; CJ Stroud leads HOU
 *   LAR 27-IND 20     — Stafford 375 yds 3 TDs; Nacua 170 yds
 *   JAX 26-SF 21      — Upset JAX road win
 *   CHI 25-LV 24      — Williams clinches late drive
 *   GB@DAL 40-40 TIE  — Historic OT tie; Prescott and Love both huge
 *   PIT 24-MIN 21     — Dublin international game
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3.3 (NFL Player Pool)
 *
 * @example
 * ```ts
 * import { NFL_WEEK4_PLAYERS, nflWeek4PlayerById } from '../data/nfl-week4-players';
 * ```
 */

import type { NflPlayer } from './nfl-players';

export type { NflPlayer };

// ---------------------------------------------------------------------------
// Roster — 48 players (Sunday + International, September 28 2025)
// ---------------------------------------------------------------------------

export const NFL_WEEK4_PLAYERS: readonly NflPlayer[] = [

  // ── ELITE (cost 7) ────────────────────────────────────────────────────────
  // KC@BAL — Mahomes 4 TDs, dominant
  {
    id: 'w4_mahomes',
    name: 'P. Mahomes',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'KC',
    game: 'KC@BAL',
    projectedFp: 40.2,
  },
  // BUF@NO — Allen 3 TDs
  {
    id: 'w4_allen',
    name: 'J. Allen',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'BUF',
    game: 'BUF@NO',
    projectedFp: 36.8,
  },

  // ── STAR (cost 5–6) ───────────────────────────────────────────────────────
  // LAR@IND — Stafford 375 yds 3 TDs
  {
    id: 'w4_stafford',
    name: 'M. Stafford',
    position: 'QB',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'LAR',
    game: 'LAR@IND',
    projectedFp: 38.5,
  },
  // LAR@IND — Nacua 170 yds in Stafford's big day
  {
    id: 'w4_nacua',
    name: 'P. Nacua',
    position: 'WR',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'LAR',
    game: 'LAR@IND',
    projectedFp: 30.2,
  },
  // GB@DAL TIE — Love 40 pts in historic tie
  {
    id: 'w4_love',
    name: 'J. Love',
    position: 'QB',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'GB',
    game: 'GB@DAL',
    projectedFp: 32.4,
  },
  // GB@DAL TIE — Prescott 40 pts on other side of tie
  {
    id: 'w4_prescott',
    name: 'D. Prescott',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'DAL',
    game: 'GB@DAL',
    projectedFp: 30.7,
  },
  // DET@CLE — Goff big game in road rout
  {
    id: 'w4_goff',
    name: 'J. Goff',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'DET',
    game: 'DET@CLE',
    projectedFp: 27.3,
  },
  // NE@CAR — Maye 2 TDs in breakout game
  {
    id: 'w4_maye',
    name: 'D. Maye',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'NE',
    game: 'NE@CAR',
    projectedFp: 26.1,
  },
  // HOU@TEN shutout — CJ Stroud efficient with perfect game
  {
    id: 'w4_stroud',
    name: 'C.J. Stroud',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'HOU',
    game: 'HOU@TEN',
    projectedFp: 24.8,
  },
  // KC WR — Rice catches 2 TDs from Mahomes
  {
    id: 'w4_rice',
    name: 'X. Rice',
    position: 'WR',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'KC',
    game: 'KC@BAL',
    projectedFp: 24.3,
  },

  // ── PRO (cost 3–4) ────────────────────────────────────────────────────────
  // ATL@WAS — Penix leads ATL road win
  {
    id: 'w4_penix',
    name: 'M. Penix',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'ATL',
    game: 'ATL@WAS',
    projectedFp: 20.4,
  },
  // PHI@TB — Hurts grinds out win
  {
    id: 'w4_hurts',
    name: 'J. Hurts',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PHI',
    game: 'PHI@TB',
    projectedFp: 18.7,
  },
  // CHI@LV — Williams clinch drive
  {
    id: 'w4_williams_c',
    name: 'C. Williams',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'CHI',
    game: 'CHI@LV',
    projectedFp: 19.3,
  },
  // BUF WR — Diggs targets in NO game
  {
    id: 'w4_diggs',
    name: 'S. Diggs',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'BUF',
    game: 'BUF@NO',
    projectedFp: 16.8,
  },
  // JAX@SF upset — Lawrence surprising day
  {
    id: 'w4_lawrence',
    name: 'T. Lawrence',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'JAX',
    game: 'JAX@SF',
    projectedFp: 18.2,
  },
  // DET RB — Montgomery in road blowout
  {
    id: 'w4_montgomery',
    name: 'D. Montgomery',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'DET',
    game: 'DET@CLE',
    projectedFp: 15.7,
  },
  // BUF RB — Cook big game vs NO
  {
    id: 'w4_cook',
    name: 'J. Cook',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'BUF',
    game: 'BUF@NO',
    projectedFp: 16.3,
  },
  // HOU WR — Collins huge game in shutout
  {
    id: 'w4_collins',
    name: 'N. Collins',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'HOU',
    game: 'HOU@TEN',
    projectedFp: 15.4,
  },
  // NE WR — Parker-like receiver catches Maye TDs
  {
    id: 'w4_bourne',
    name: 'K. Bourne',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'NE',
    game: 'NE@CAR',
    projectedFp: 13.1,
  },
  // PIT@MIN Dublin — Rodgers across the pond
  {
    id: 'w4_rodgers',
    name: 'A. Rodgers',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PIT',
    game: 'PIT@MIN',
    projectedFp: 19.6,
  },
  // PIT WR — Metcalf TD in Dublin
  {
    id: 'w4_metcalf',
    name: 'D. Metcalf',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PIT',
    game: 'PIT@MIN',
    projectedFp: 14.9,
  },
  // PHI WR — Smith catches in TB game
  {
    id: 'w4_smith_d',
    name: 'D. Smith',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PHI',
    game: 'PHI@TB',
    projectedFp: 12.8,
  },
  // ATL WR — London big day in road win
  {
    id: 'w4_london',
    name: 'D. London',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'ATL',
    game: 'ATL@WAS',
    projectedFp: 13.4,
  },
  // GB WR — Watson big day in tie
  {
    id: 'w4_watson',
    name: 'C. Watson',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'GB',
    game: 'GB@DAL',
    projectedFp: 12.7,
  },

  // ── ROOKIE / STARTER / BACKUP (cost 1–2) ─────────────────────────────────
  // KC K — Butker reliable in big win
  {
    id: 'w4_butker',
    name: 'H. Butker',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'KC',
    game: 'KC@BAL',
    projectedFp: 9.8,
  },
  // BUF K — Bass knocks in PATs and FGs
  {
    id: 'w4_bass',
    name: 'T. Bass',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'BUF',
    game: 'BUF@NO',
    projectedFp: 8.7,
  },
  // HOU K — Fairbairn perfect day in shutout
  {
    id: 'w4_fairbairn',
    name: 'K. Fairbairn',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'HOU',
    game: 'HOU@TEN',
    projectedFp: 9.2,
  },
  // BAL QB — Jackson in loss
  {
    id: 'w4_jackson',
    name: 'L. Jackson',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'BAL',
    game: 'KC@BAL',
    projectedFp: 11.4,
  },
  // WAS QB — Daniels in loss to ATL
  {
    id: 'w4_daniels',
    name: 'J. Daniels',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'WAS',
    game: 'ATL@WAS',
    projectedFp: 10.6,
  },
  // SF QB — Purdy in upset loss to JAX
  {
    id: 'w4_purdy',
    name: 'B. Purdy',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'SF',
    game: 'JAX@SF',
    projectedFp: 9.8,
  },
  // TB QB — Mayfield in close loss to PHI
  {
    id: 'w4_mayfield',
    name: 'B. Mayfield',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'TB',
    game: 'PHI@TB',
    projectedFp: 10.3,
  },
  // TB WR — Evans catches late TD
  {
    id: 'w4_evans',
    name: 'M. Evans',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'TB',
    game: 'PHI@TB',
    projectedFp: 9.1,
  },
  // MIN QB — Darnold limited in Dublin loss
  {
    id: 'w4_darnold',
    name: 'S. Darnold',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'MIN',
    game: 'PIT@MIN',
    projectedFp: 9.7,
  },
  // CAR QB — Bryce Young blowout loss
  {
    id: 'w4_young',
    name: 'B. Young',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'CAR',
    game: 'NE@CAR',
    projectedFp: 7.4,
  },
  // LV QB — Geno Smith in narrow loss
  {
    id: 'w4_geno',
    name: 'G. Smith',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'LV',
    game: 'CHI@LV',
    projectedFp: 9.4,
  },
  // NO WR — Olave in losing effort
  {
    id: 'w4_olave',
    name: 'C. Olave',
    position: 'WR',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'NO',
    game: 'BUF@NO',
    projectedFp: 8.6,
  },
  // TEN QB — Levis shutout game
  {
    id: 'w4_levis',
    name: 'W. Levis',
    position: 'QB',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'TEN',
    game: 'HOU@TEN',
    projectedFp: 5.2,
  },
  // CLE QB — budget
  {
    id: 'w4_flacco',
    name: 'J. Flacco',
    position: 'QB',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'CLE',
    game: 'DET@CLE',
    projectedFp: 6.3,
  },
  // GB K — Carlson in historic tie
  {
    id: 'w4_carlson',
    name: 'A. Carlson',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'GB',
    game: 'GB@DAL',
    projectedFp: 9.3,
  },
  // DAL K — Aubrey in tie game
  {
    id: 'w4_aubrey',
    name: 'B. Aubrey',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'DAL',
    game: 'GB@DAL',
    projectedFp: 9.1,
  },
  // LAR RB — Kyren Williams in LAR win
  {
    id: 'w4_kyren',
    name: 'K. Williams',
    position: 'RB',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'LAR',
    game: 'LAR@IND',
    projectedFp: 12.3,
  },
  // IND QB — QB under pressure from Stafford
  {
    id: 'w4_stroud_ind',
    name: 'C.J. Stroud',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'IND',
    game: 'LAR@IND',
    projectedFp: 10.2,
  },

] as const;

// ---------------------------------------------------------------------------
// Lookup helper
// ---------------------------------------------------------------------------

/**
 * Look up a Week 4 player by id. Returns undefined if not found.
 *
 * @example
 * ```ts
 * const p = nflWeek4PlayerById('w4_mahomes');
 * ```
 */
export function nflWeek4PlayerById(id: string): NflPlayer | undefined {
  return NFL_WEEK4_PLAYERS.find((p) => p.id === id);
}
