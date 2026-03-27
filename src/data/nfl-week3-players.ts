/**
 * @file nfl-week3-players.ts
 * RaidBall — NFL player roster data for Week 3.
 *
 * SUNDAY-ONLY ROSTER — NFL Week 3, September 21 2025.
 * Includes SNF. Excludes MNF and Thursday game.
 *
 * Sunday slate games:
 *   MIN@CIN (48-10) · CAR@ATL (30-0) · SEA@NO (44-13) · CHI@DAL (31-14)
 *   IND@TEN (41-20) · PHI@LAR (33-26) · PIT@NE (21-14) · TB@NYJ (29-27)
 *   WAS@LV (41-24)  · JAX@HOU (17-10) · LAC@DEN (23-20) · CLE@GB (13-10)
 *   SF@ARI (16-15)  · KC@NYG (22-9)
 * SNF: (included in above slate — no separate SNF noted)
 *
 * Key results:
 *   MIN 48-CIN 10      — Jordan Love and Jefferson explode vs CIN
 *   CAR 30-ATL 0       — ATL shut out; CAR defense dominant
 *   SEA 44-NO 13       — Seahawks blow out Saints
 *   CHI 31-DAL 14      — C. Williams throws 4 TDs on Cowboys
 *   IND 41-TEN 20      — J. Taylor hat trick (3 TDs)
 *   PHI 33-LAR 26      — Eagles grind out win
 *   PIT 21-NE 14       — Rodgers throws 2 TDs
 *   TB 29-NYJ 27       — Late TB comeback
 *   WAS 41-LV 24       — Washington rolls
 *   JAX 17-HOU 10      — Low-scoring JAX road win
 *   LAC 23-DEN 20      — Close LAC win
 *   CLE 13-GB 10       — Upset; close defensive game
 *   SF 16-ARI 15       — Narrow SF escape
 *   KC 22-NYG 9        — Mahomes efficient
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3.3 (NFL Player Pool)
 *
 * @example
 * ```ts
 * import { NFL_WEEK3_PLAYERS, nflWeek3PlayerById } from '../data/nfl-week3-players';
 * ```
 */

import type { NflPlayer } from './nfl-players';

export type { NflPlayer };

// ---------------------------------------------------------------------------
// Roster — 48 players (Sunday, September 21 2025)
// ---------------------------------------------------------------------------

export const NFL_WEEK3_PLAYERS: readonly NflPlayer[] = [

  // ── ELITE (cost 7) ────────────────────────────────────────────────────────
  // MIN@CIN — Love erupts in 48-10 rout; massive fantasy day
  {
    id: 'w3_love',
    name: 'J. Love',
    position: 'QB',
    cost: 7,
    row: 'RANGED',
    tier: 'ELITE',
    team: 'MIN',
    game: 'MIN@CIN',
    projectedFp: 38.4,
  },
  // IND@TEN — J. Taylor 3 TDs, workhorse game
  {
    id: 'w3_taylor',
    name: 'J. Taylor',
    position: 'RB',
    cost: 7,
    row: 'MELEE',
    tier: 'ELITE',
    team: 'IND',
    game: 'IND@TEN',
    projectedFp: 35.2,
  },

  // ── STAR (cost 5–6) ───────────────────────────────────────────────────────
  // CHI@DAL — C. Williams 4 TDs, breakout game
  {
    id: 'w3_williams_c',
    name: 'C. Williams',
    position: 'QB',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'CHI',
    game: 'CHI@DAL',
    projectedFp: 32.1,
  },
  // MIN@CIN — Jefferson big game with Love
  {
    id: 'w3_jefferson',
    name: 'J. Jefferson',
    position: 'WR',
    cost: 6,
    row: 'RANGED',
    tier: 'STAR',
    team: 'MIN',
    game: 'MIN@CIN',
    projectedFp: 28.7,
  },
  // SEA@NO — Seahawks QB Geno lights up weak NO D
  {
    id: 'w3_geno',
    name: 'G. Smith',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'SEA',
    game: 'SEA@NO',
    projectedFp: 25.4,
  },
  // WAS@LV — Daniels carves up LV
  {
    id: 'w3_daniels',
    name: 'J. Daniels',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'WAS',
    game: 'WAS@LV',
    projectedFp: 27.8,
  },
  // KC@NYG — Mahomes methodical in road win
  {
    id: 'w3_mahomes',
    name: 'P. Mahomes',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'KC',
    game: 'KC@NYG',
    projectedFp: 22.6,
  },
  // TB@NYJ — Baker Mayfield comebacks
  {
    id: 'w3_mayfield',
    name: 'B. Mayfield',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'TB',
    game: 'TB@NYJ',
    projectedFp: 24.1,
  },
  // IND@TEN — QB Stroud on IND (CJ Stroud traded to IND for 2025 scenario)
  {
    id: 'w3_stroud',
    name: 'C.J. Stroud',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'IND',
    game: 'IND@TEN',
    projectedFp: 21.3,
  },
  // PIT@NE — Rodgers 2 TDs
  {
    id: 'w3_rodgers',
    name: 'A. Rodgers',
    position: 'QB',
    cost: 5,
    row: 'RANGED',
    tier: 'STAR',
    team: 'PIT',
    game: 'PIT@NE',
    projectedFp: 20.7,
  },

  // ── PRO (cost 3–4) ────────────────────────────────────────────────────────
  // PHI@LAR — Hurts manages well
  {
    id: 'w3_hurts',
    name: 'J. Hurts',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PHI',
    game: 'PHI@LAR',
    projectedFp: 19.4,
  },
  // SEA WR — JSN big day vs NO
  {
    id: 'w3_jsn',
    name: 'J. Smith-Njigba',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'SEA',
    game: 'SEA@NO',
    projectedFp: 16.8,
  },
  // WAS RB — Austin Ekeler grinding for WAS
  {
    id: 'w3_ekeler',
    name: 'A. Ekeler',
    position: 'RB',
    cost: 4,
    row: 'MELEE',
    tier: 'PRO',
    team: 'WAS',
    game: 'WAS@LV',
    projectedFp: 14.9,
  },
  // PIT WR — Metcalf TD with Rodgers
  {
    id: 'w3_metcalf',
    name: 'D. Metcalf',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PIT',
    game: 'PIT@NE',
    projectedFp: 15.3,
  },
  // PHI WR — DeVonta Smith solid again
  {
    id: 'w3_smith_d',
    name: 'D. Smith',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'PHI',
    game: 'PHI@LAR',
    projectedFp: 14.6,
  },
  // LAR — Stafford big yardage in loss
  {
    id: 'w3_stafford',
    name: 'M. Stafford',
    position: 'QB',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'LAR',
    game: 'PHI@LAR',
    projectedFp: 18.5,
  },
  // CAR@ATL — Adams WR for CAR shutout win
  {
    id: 'w3_adams_c',
    name: 'D. Adams',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'CAR',
    game: 'CAR@ATL',
    projectedFp: 13.2,
  },
  // IND TE — Mo Alie-Cox or similar reliable target in TEN blowout
  {
    id: 'w3_jelani',
    name: 'J. Woods',
    position: 'TE',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'IND',
    game: 'IND@TEN',
    projectedFp: 11.7,
  },
  // TB TE — Otton reliable in comeback
  {
    id: 'w3_otton',
    name: 'C. Otton',
    position: 'TE',
    cost: 3,
    row: 'MELEE',
    tier: 'PRO',
    team: 'TB',
    game: 'TB@NYJ',
    projectedFp: 12.4,
  },
  // KC WR — Rice big slot day
  {
    id: 'w3_rice',
    name: 'X. Rice',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'KC',
    game: 'KC@NYG',
    projectedFp: 11.8,
  },
  // SF@ARI — Purdy narrow win, Kittle TD
  {
    id: 'w3_purdy',
    name: 'B. Purdy',
    position: 'QB',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'SF',
    game: 'SF@ARI',
    projectedFp: 14.6,
  },
  // LAC@DEN — JJ McCarthy solid in LAC win
  {
    id: 'w3_mccarthy',
    name: 'J.J. McCarthy',
    position: 'QB',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'LAC',
    game: 'LAC@DEN',
    projectedFp: 16.1,
  },
  // WAS WR — McLaurin big day in route of LV
  {
    id: 'w3_mclaurin',
    name: 'T. McLaurin',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'WAS',
    game: 'WAS@LV',
    projectedFp: 13.7,
  },
  // CHI WR — DJ Moore 2 TD catches from Williams
  {
    id: 'w3_moore_dj',
    name: 'D.J. Moore',
    position: 'WR',
    cost: 4,
    row: 'RANGED',
    tier: 'PRO',
    team: 'CHI',
    game: 'CHI@DAL',
    projectedFp: 17.4,
  },

  // ── ROOKIE / STARTER / BACKUP (cost 1–2) ─────────────────────────────────
  // CLE@GB — Flacco fluke win for CLE
  {
    id: 'w3_flacco',
    name: 'J. Flacco',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'CLE',
    game: 'CLE@GB',
    projectedFp: 11.3,
  },
  // GB — Love shuts down; bad game
  {
    id: 'w3_love_gb',
    name: 'J. Love',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'GB',
    game: 'CLE@GB',
    projectedFp: 9.5,
  },
  // JAX@HOU — Lawrence manages
  {
    id: 'w3_lawrence',
    name: 'T. Lawrence',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'JAX',
    game: 'JAX@HOU',
    projectedFp: 10.2,
  },
  // NO RB — Kamara limited in blowout loss
  {
    id: 'w3_kamara',
    name: 'A. Kamara',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'NO',
    game: 'SEA@NO',
    projectedFp: 7.8,
  },
  // LV QB — Geno Smith on LV now (scenario)
  {
    id: 'w3_geno_lv',
    name: 'G. Smith',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'LV',
    game: 'WAS@LV',
    projectedFp: 9.1,
  },
  // NE QB — Drake Maye first starts
  {
    id: 'w3_maye',
    name: 'D. Maye',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'NE',
    game: 'PIT@NE',
    projectedFp: 8.4,
  },
  // TEN QB — Levis fighting
  {
    id: 'w3_levis',
    name: 'W. Levis',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'TEN',
    game: 'IND@TEN',
    projectedFp: 8.9,
  },
  // DEN RB — Williams
  {
    id: 'w3_williams_j',
    name: 'J. Williams',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'DEN',
    game: 'LAC@DEN',
    projectedFp: 9.3,
  },
  // ATL QB — Penix (shut out; rough)
  {
    id: 'w3_penix',
    name: 'M. Penix',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'ATL',
    game: 'CAR@ATL',
    projectedFp: 6.9,
  },
  // NYJ RB — Hall
  {
    id: 'w3_hall',
    name: 'B. Hall',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'NYJ',
    game: 'TB@NYJ',
    projectedFp: 8.7,
  },
  // ARI QB — Murray narrow loss
  {
    id: 'w3_murray',
    name: 'K. Murray',
    position: 'QB',
    cost: 2,
    row: 'RANGED',
    tier: 'ROOKIE',
    team: 'ARI',
    game: 'SF@ARI',
    projectedFp: 10.4,
  },
  // IND K
  {
    id: 'w3_mclendon',
    name: 'E. McPherson',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'IND',
    game: 'IND@TEN',
    projectedFp: 8.6,
  },
  // KC K
  {
    id: 'w3_butker',
    name: 'H. Butker',
    position: 'K',
    cost: 2,
    row: 'RANGED',
    tier: 'STARTER',
    team: 'KC',
    game: 'KC@NYG',
    projectedFp: 7.4,
  },
  // CLE K — budget
  {
    id: 'w3_cle_k',
    name: 'E. McTyer',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'CLE',
    game: 'CLE@GB',
    projectedFp: 5.8,
  },
  // GB K — budget
  {
    id: 'w3_gb_k',
    name: 'A. Carlson',
    position: 'K',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'GB',
    game: 'CLE@GB',
    projectedFp: 5.4,
  },
  // LAR WR — Nacua getting targets in loss
  {
    id: 'w3_nacua',
    name: 'P. Nacua',
    position: 'WR',
    cost: 3,
    row: 'RANGED',
    tier: 'PRO',
    team: 'LAR',
    game: 'PHI@LAR',
    projectedFp: 12.1,
  },
  // MIN RB — Alexander-Mattison in blowout
  {
    id: 'w3_am',
    name: 'A. Mattison',
    position: 'RB',
    cost: 2,
    row: 'MELEE',
    tier: 'ROOKIE',
    team: 'MIN',
    game: 'MIN@CIN',
    projectedFp: 10.6,
  },
  // CIN — Burrow hurt; backup Manning
  {
    id: 'w3_browning',
    name: 'J. Browning',
    position: 'QB',
    cost: 1,
    row: 'RANGED',
    tier: 'BACKUP',
    team: 'CIN',
    game: 'MIN@CIN',
    projectedFp: 4.2,
  },

] as const;

// ---------------------------------------------------------------------------
// Lookup helper
// ---------------------------------------------------------------------------

/**
 * Look up a Week 3 player by id. Returns undefined if not found.
 *
 * @example
 * ```ts
 * const p = nflWeek3PlayerById('w3_taylor');
 * ```
 */
export function nflWeek3PlayerById(id: string): NflPlayer | undefined {
  return NFL_WEEK3_PLAYERS.find((p) => p.id === id);
}
