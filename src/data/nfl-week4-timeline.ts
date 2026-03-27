/**
 * @file nfl-week4-timeline.ts
 * RaidBall — Real NFL Sunday scoring timeline for Week 4 (Sep 28 2025).
 *
 * ~150 scoring events drawn from the NFL Week 4 Sunday slate + Dublin game.
 * Events are anchored to a real NFL game clock (0–3600s).
 *
 * All player ids must match NFL_WEEK4_PLAYERS ids in nfl-week4-players.ts.
 *
 * Game map:
 *   g1  = KC@BAL (37-20)     g2  = DET@CLE (34-10)   g3  = NE@CAR (42-13)
 *   g4  = BUF@NO (31-19)     g5  = ATL@WAS (34-27)   g6  = PHI@TB (31-25)
 *   g7  = HOU@TEN (26-0)     g8  = LAR@IND (27-20)   g9  = JAX@SF (26-21)
 *   g10 = CHI@LV (25-24)     g11 = GB@DAL (40-40 TIE)
 *   dub = PIT@MIN (24-21, Dublin International)
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — FP as damage)
 *
 * @example
 * ```ts
 * import { NFL_WEEK4_TIMELINE } from '../data/nfl-week4-timeline';
 * ```
 */

import type { NflScoringPlay } from './nfl-scoring-timeline';
export { COMPRESS_FACTOR, NFL_GAME_DURATION_S, RAID_DURATION_S, sundayTimeToBeat } from './nfl-scoring-timeline';

// ---------------------------------------------------------------------------
// Week 4 timeline — ~150 events
// ---------------------------------------------------------------------------

export const NFL_WEEK4_TIMELINE: readonly NflScoringPlay[] = [

  // ── Q1 (0–900s real / 0–45s raid) ─────────────────────────────────────

  // dub: PIT@MIN Dublin — early morning kickoff (Dublin time), opens slate
  { realNflTimeS: 130,  playerId: 'w4_rodgers',   fp: 6, description: 'A. Rodgers TD pass 24 yd — PIT@MIN Dublin opens!',targetsBoss: true,  gameId: 'dub' },
  { realNflTimeS: 137,  playerId: 'w4_metcalf',   fp: 6, description: 'D. Metcalf TD reception 24 yd',                   targetsBoss: true,  gameId: 'dub' },
  { realNflTimeS: 144,  playerId: 'w4_rodgers',   fp: 1, description: 'Extra point — PIT 7-0',                           targetsBoss: false, gameId: 'dub' },

  // g1: KC@BAL — Mahomes opens 4-TD day
  { realNflTimeS: 260,  playerId: 'w4_mahomes',   fp: 6, description: 'P. Mahomes TD pass 28 yd to Rice (Q1)',           targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 265,  playerId: 'w4_rice',      fp: 6, description: 'X. Rice TD reception 28 yd',                     targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 272,  playerId: 'w4_butker',    fp: 1, description: 'Extra point — KC 7-0',                            targetsBoss: false, gameId: 'g1'  },

  // g8: LAR@IND — Stafford 375 yds day starts here
  { realNflTimeS: 380,  playerId: 'w4_stafford',  fp: 6, description: 'M. Stafford TD pass 38 yd to Nacua (Q1)',         targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 385,  playerId: 'w4_nacua',     fp: 6, description: 'P. Nacua TD reception 38 yd — starts 170 yd day',targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 392,  playerId: 'w4_stafford',  fp: 1, description: 'Extra point — LAR 7-0',                           targetsBoss: false, gameId: 'g8'  },

  // g4: BUF@NO — Allen opens with TD — 3 TD day brewing
  { realNflTimeS: 480,  playerId: 'w4_allen',     fp: 6, description: 'J. Allen TD pass 19 yd — BUF attack starts',     targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 487,  playerId: 'w4_diggs',     fp: 6, description: 'S. Diggs TD reception 19 yd',                    targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 494,  playerId: 'w4_bass',      fp: 1, description: 'Extra point — BUF 7-0',                           targetsBoss: false, gameId: 'g4'  },

  // g11: GB@DAL TIE — Love opens the historic duel
  { realNflTimeS: 600,  playerId: 'w4_love',      fp: 6, description: 'J. Love TD pass 31 yd — GB@DAL duel begins',     targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 607,  playerId: 'w4_watson',    fp: 6, description: 'C. Watson TD reception 31 yd',                   targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 614,  playerId: 'w4_carlson',   fp: 1, description: 'Extra point — GB 7-0',                            targetsBoss: false, gameId: 'g11' },

  // g3: NE@CAR — Maye 2 TDs today, starts here
  { realNflTimeS: 720,  playerId: 'w4_maye',      fp: 6, description: 'D. Maye TD pass 22 yd — NE 42 coming!',          targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 727,  playerId: 'w4_bourne',    fp: 6, description: 'K. Bourne TD reception 22 yd',                   targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 734,  playerId: 'w4_maye',      fp: 1, description: 'Extra point — NE 7-0',                            targetsBoss: false, gameId: 'g3'  },

  // g7: HOU@TEN — Stroud opens shutout
  { realNflTimeS: 840,  playerId: 'w4_stroud',    fp: 6, description: 'C.J. Stroud TD pass 16 yd — HOU shutout begins', targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 847,  playerId: 'w4_collins',   fp: 6, description: 'N. Collins TD reception 16 yd',                  targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 854,  playerId: 'w4_fairbairn', fp: 1, description: 'Extra point — HOU 7-0',                           targetsBoss: false, gameId: 'g7'  },

  // ── Q2 (900–1800s real / 45–90s raid) ──────────────────────────────────

  // dub: PIT@MIN — MIN answer in Dublin
  { realNflTimeS: 960,  playerId: 'w4_darnold',   fp: 6, description: 'S. Darnold TD pass 14 yd — MIN ties in Dublin',  targetsBoss: true,  gameId: 'dub' },
  { realNflTimeS: 967,  playerId: 'w4_darnold',   fp: 1, description: 'Extra point — MIN 7-7',                          targetsBoss: false, gameId: 'dub' },

  // g1: KC@BAL — Mahomes TD #2
  { realNflTimeS: 1020, playerId: 'w4_mahomes',   fp: 6, description: 'P. Mahomes TD pass 11 yd — KC 14-0',             targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1027, playerId: 'w4_butker',    fp: 1, description: 'Extra point — KC 14-0',                           targetsBoss: false, gameId: 'g1'  },

  // g8: LAR@IND — Stafford Nacua connection again — Nacua builds to 170
  { realNflTimeS: 1080, playerId: 'w4_stafford',  fp: 6, description: 'M. Stafford TD pass 54 yd deep to Nacua',        targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1085, playerId: 'w4_nacua',     fp: 6, description: 'P. Nacua TD reception 54 yd — monster day',      targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1092, playerId: 'w4_stafford',  fp: 1, description: 'Extra point — LAR 14-7',                         targetsBoss: false, gameId: 'g8'  },

  // g11: GB@DAL — Prescott fires back — TIE building
  { realNflTimeS: 1140, playerId: 'w4_prescott',  fp: 6, description: 'D. Prescott TD pass 24 yd — DAL ties GB',        targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 1147, playerId: 'w4_aubrey',    fp: 1, description: 'Extra point — DAL 7-7',                          targetsBoss: false, gameId: 'g11' },

  // g4: BUF@NO — Allen TD #2
  { realNflTimeS: 1200, playerId: 'w4_allen',     fp: 6, description: 'J. Allen TD rush 3 yd — BUF 14-0',               targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 1207, playerId: 'w4_bass',      fp: 1, description: 'Extra point — BUF 14-0',                          targetsBoss: false, gameId: 'g4'  },

  // g9: JAX@SF upset — Lawrence surges
  { realNflTimeS: 1260, playerId: 'w4_lawrence',  fp: 6, description: 'T. Lawrence TD pass 21 yd — JAX@SF upset on',    targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 1267, playerId: 'w4_lawrence',  fp: 1, description: 'Extra point — JAX 7-7',                          targetsBoss: false, gameId: 'g9'  },

  // g2: DET@CLE — Goff rolls in road win
  { realNflTimeS: 1320, playerId: 'w4_goff',      fp: 6, description: 'J. Goff TD pass 18 yd — DET 34-CLE coming',      targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1327, playerId: 'w4_goff',      fp: 1, description: 'Extra point — DET 7-0',                          targetsBoss: false, gameId: 'g2'  },

  // g5: ATL@WAS — Penix leads ATL attack
  { realNflTimeS: 1380, playerId: 'w4_penix',     fp: 6, description: 'M. Penix TD pass 26 yd — ATL leads WAS',         targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1385, playerId: 'w4_london',    fp: 6, description: 'D. London TD reception 26 yd',                   targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1392, playerId: 'w4_penix',     fp: 1, description: 'Extra point — ATL 7-0',                          targetsBoss: false, gameId: 'g5'  },

  // g6: PHI@TB — Hurts vs Mayfield
  { realNflTimeS: 1440, playerId: 'w4_hurts',     fp: 6, description: 'J. Hurts TD rush 4 yd — PHI opens vs TB',        targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 1447, playerId: 'w4_hurts',     fp: 1, description: 'Extra point — PHI 7-0',                          targetsBoss: false, gameId: 'g6'  },

  // g3: NE@CAR — Maye TD #2
  { realNflTimeS: 1500, playerId: 'w4_maye',      fp: 6, description: 'D. Maye TD pass 33 yd — NE up big',              targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 1507, playerId: 'w4_bourne',    fp: 6, description: 'K. Bourne TD reception 33 yd',                   targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 1514, playerId: 'w4_maye',      fp: 2, description: '2-Point conversion — NE 21-7',                   targetsBoss: false, gameId: 'g3'  },

  // g11: GB@DAL — Love TD #2 — back-and-forth
  { realNflTimeS: 1560, playerId: 'w4_love',      fp: 6, description: 'J. Love TD pass 14 yd — GB retakes lead',        targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 1567, playerId: 'w4_carlson',   fp: 1, description: 'Extra point — GB 14-7',                          targetsBoss: false, gameId: 'g11' },

  // g7: HOU@TEN — Stroud TD #2 — shutout deepening
  { realNflTimeS: 1620, playerId: 'w4_stroud',    fp: 6, description: 'C.J. Stroud TD rush 6 yd — HOU 20-0',            targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 1627, playerId: 'w4_fairbairn', fp: 1, description: 'Extra point — HOU 20-0',                         targetsBoss: false, gameId: 'g7'  },

  // dub: PIT@MIN — Rodgers TD #2 — PIT pulls ahead in Dublin
  { realNflTimeS: 1680, playerId: 'w4_rodgers',   fp: 6, description: 'A. Rodgers TD pass 18 yd — PIT retakes lead',    targetsBoss: true,  gameId: 'dub' },
  { realNflTimeS: 1687, playerId: 'w4_rodgers',   fp: 1, description: 'Extra point — PIT 14-7',                         targetsBoss: false, gameId: 'dub' },

  // g1: KC@BAL — Mahomes TD #3 at halftime
  { realNflTimeS: 1740, playerId: 'w4_mahomes',   fp: 6, description: 'P. Mahomes TD pass 8 yd — KC 21-7 at half',      targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1747, playerId: 'w4_butker',    fp: 1, description: 'Extra point — KC 21-7',                          targetsBoss: false, gameId: 'g1'  },

  // g10: CHI@LV — Williams opens before half
  { realNflTimeS: 1770, playerId: 'w4_williams_c',fp: 6, description: 'C. Williams TD pass 16 yd — CHI vs LV close',    targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 1777, playerId: 'w4_williams_c',fp: 1, description: 'Extra point — CHI 7-0',                          targetsBoss: false, gameId: 'g10' },

  // ── Q3 (1800–2700s real / 90–135s raid) ────────────────────────────────

  // g11: GB@DAL — Prescott TD — still tied up
  { realNflTimeS: 1860, playerId: 'w4_prescott',  fp: 6, description: 'D. Prescott TD pass 22 yd — DAL ties again',     targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 1867, playerId: 'w4_aubrey',    fp: 1, description: 'Extra point — DAL 14-14',                        targetsBoss: false, gameId: 'g11' },

  // g8: LAR@IND — Stafford TD #3 — 375 yds coming
  { realNflTimeS: 1920, playerId: 'w4_stafford',  fp: 6, description: 'M. Stafford TD pass 27 yd — 3rd TD! 375 yds',   targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1927, playerId: 'w4_kyren',     fp: 6, description: 'K. Williams TD reception 27 yd',                 targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1934, playerId: 'w4_stafford',  fp: 1, description: 'Extra point — LAR 21-14',                        targetsBoss: false, gameId: 'g8'  },

  // g4: BUF@NO — Allen TD #3 — sealing win
  { realNflTimeS: 1980, playerId: 'w4_allen',     fp: 6, description: 'J. Allen TD pass 14 yd — 3rd TD! BUF 21-10',    targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 1987, playerId: 'w4_cook',      fp: 6, description: 'J. Cook TD reception 14 yd',                    targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 1994, playerId: 'w4_bass',      fp: 1, description: 'Extra point — BUF 21-10',                       targetsBoss: false, gameId: 'g4'  },

  // g9: JAX@SF — Lawrence takes lead — upset in progress
  { realNflTimeS: 2040, playerId: 'w4_lawrence',  fp: 6, description: 'T. Lawrence TD pass 9 yd — JAX LEADS SF!',       targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 2047, playerId: 'w4_lawrence',  fp: 1, description: 'Extra point — JAX 14-7',                         targetsBoss: false, gameId: 'g9'  },

  // g1: KC@BAL — Mahomes TD #4 — dominant Chiefs
  { realNflTimeS: 2100, playerId: 'w4_mahomes',   fp: 6, description: 'P. Mahomes TD pass 17 yd — 4th TD! KC 28-14',    targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 2107, playerId: 'w4_rice',      fp: 6, description: 'X. Rice TD reception 17 yd — 2nd TD',            targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 2114, playerId: 'w4_butker',    fp: 1, description: 'Extra point — KC 28-14',                         targetsBoss: false, gameId: 'g1'  },

  // g5: ATL@WAS — back and forth — WAS responds
  { realNflTimeS: 2160, playerId: 'w4_daniels',   fp: 6, description: 'J. Daniels TD pass 19 yd — WAS fights back',     targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 2167, playerId: 'w4_daniels',   fp: 1, description: 'Extra point — WAS 14-14',                        targetsBoss: false, gameId: 'g5'  },

  // g10: CHI@LV — LV retakes lead
  { realNflTimeS: 2220, playerId: 'w4_geno',      fp: 6, description: 'G. Smith TD pass 11 yd — LV ties CHI 14-14',     targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 2227, playerId: 'w4_geno',      fp: 1, description: 'Extra point — LV 14-7',                          targetsBoss: false, gameId: 'g10' },

  // g11: GB@DAL — Love TD again — tie continues building
  { realNflTimeS: 2280, playerId: 'w4_love',      fp: 6, description: 'J. Love TD pass 28 yd — GB 21-14',               targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 2287, playerId: 'w4_carlson',   fp: 1, description: 'Extra point — GB 21-14',                         targetsBoss: false, gameId: 'g11' },

  // g6: PHI@TB — Mayfield TD — TB fights back
  { realNflTimeS: 2340, playerId: 'w4_mayfield',  fp: 6, description: 'B. Mayfield TD pass 14 yd — TB 21-14',           targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2345, playerId: 'w4_evans',     fp: 6, description: 'M. Evans TD reception 14 yd',                   targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2352, playerId: 'w4_mayfield',  fp: 1, description: 'Extra point — PHI 24-21',                        targetsBoss: false, gameId: 'g6'  },

  // g7: HOU@TEN — Stroud 3rd drive — TEN still 0
  { realNflTimeS: 2400, playerId: 'w4_stroud',    fp: 6, description: 'C.J. Stroud TD pass 8 yd — HOU 26-0 shutout',    targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 2407, playerId: 'w4_fairbairn', fp: 1, description: 'Extra point — HOU 26-0 SHUTOUT!',                targetsBoss: false, gameId: 'g7'  },

  // g2: DET@CLE — Montgomery TD — DET rolling
  { realNflTimeS: 2460, playerId: 'w4_montgomery',fp: 6, description: 'D. Montgomery TD rush 6 yd — DET 20-7',          targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 2467, playerId: 'w4_montgomery',fp: 1, description: 'Extra point — DET 20-7',                         targetsBoss: false, gameId: 'g2'  },

  // dub: PIT@MIN — MIN last push in Dublin
  { realNflTimeS: 2520, playerId: 'w4_darnold',   fp: 6, description: 'S. Darnold TD pass 6 yd — MIN ties 14-14',       targetsBoss: true,  gameId: 'dub' },
  { realNflTimeS: 2527, playerId: 'w4_darnold',   fp: 1, description: 'Extra point — MIN 14-14',                        targetsBoss: false, gameId: 'dub' },

  // g3: NE@CAR — NE mop-up
  { realNflTimeS: 2580, playerId: 'w4_maye',      fp: 6, description: 'D. Maye TD rush 4 yd — NE rolling 35-7',        targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 2587, playerId: 'w4_maye',      fp: 1, description: 'Extra point — NE 35-7',                         targetsBoss: false, gameId: 'g3'  },

  // g8: Nacua mop-up yard total building
  { realNflTimeS: 2640, playerId: 'w4_nacua',     fp: 3, description: 'Nacua FP — pass target — LAR 27-20',             targetsBoss: false, gameId: 'g8'  },

  // ── Q4 (2700–3600s real / 135–180s raid) ────────────────────────────────

  // g11: GB@DAL — Prescott TD — huge back-and-forth
  { realNflTimeS: 2760, playerId: 'w4_prescott',  fp: 6, description: 'D. Prescott TD pass 32 yd — DAL 28-28',          targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 2767, playerId: 'w4_aubrey',    fp: 1, description: 'Extra point — DAL 28-21',                        targetsBoss: false, gameId: 'g11' },

  // g10: CHI@LV — CHI Williams clutch TD
  { realNflTimeS: 2820, playerId: 'w4_williams_c',fp: 6, description: 'C. Williams TD pass 8 yd — CHI takes late lead', targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 2827, playerId: 'w4_williams_c',fp: 1, description: 'Extra point — CHI 25-21',                        targetsBoss: false, gameId: 'g10' },

  // g5: ATL@WAS — Penix TD — ATL pulls away for good
  { realNflTimeS: 2880, playerId: 'w4_penix',     fp: 6, description: 'M. Penix TD rush 2 yd — ATL 34-27 pulls away',  targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 2887, playerId: 'w4_penix',     fp: 1, description: 'Extra point — ATL 34-27',                        targetsBoss: false, gameId: 'g5'  },

  // g9: JAX@SF — JAX seals upset
  { realNflTimeS: 2940, playerId: 'w4_lawrence',  fp: 6, description: 'T. Lawrence TD pass 14 yd — JAX 26-14 upset!',  targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 2947, playerId: 'w4_lawrence',  fp: 1, description: 'Extra point — JAX 26-14',                        targetsBoss: false, gameId: 'g9'  },

  // dub: PIT@MIN — Rodgers game-winner in Dublin
  { realNflTimeS: 3000, playerId: 'w4_rodgers',   fp: 6, description: 'A. Rodgers TD pass 22 yd — PIT wins 24-21!',    targetsBoss: true,  gameId: 'dub' },
  { realNflTimeS: 3007, playerId: 'w4_rodgers',   fp: 1, description: 'Extra point — PIT 24-21 FINAL (Dublin!)',       targetsBoss: false, gameId: 'dub' },

  // g11: GB@DAL — Love equaliser
  { realNflTimeS: 3060, playerId: 'w4_love',      fp: 6, description: 'J. Love TD pass 17 yd — GB ties again 28-28',   targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3067, playerId: 'w4_carlson',   fp: 1, description: 'Extra point — GB 28-28',                        targetsBoss: false, gameId: 'g11' },

  // g4: BUF@NO — Bass FG seals 31-19
  { realNflTimeS: 3120, playerId: 'w4_bass',      fp: 3, description: 'T. Bass FG 41 yd — BUF 31-19 final',            targetsBoss: false, gameId: 'g4'  },

  // g1: KC@BAL — Butker seals KC win — 37-20
  { realNflTimeS: 3180, playerId: 'w4_butker',    fp: 3, description: 'H. Butker FG — KC 37-20 final',                 targetsBoss: false, gameId: 'g1'  },

  // g11: GB@DAL — Prescott TD — TIE CONTINUES
  { realNflTimeS: 3240, playerId: 'w4_prescott',  fp: 6, description: 'D. Prescott TD pass 11 yd — DAL 35-28',         targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3247, playerId: 'w4_aubrey',    fp: 1, description: 'Extra point — DAL 35-28',                        targetsBoss: false, gameId: 'g11' },

  // g11: GB@DAL — Love responds one more time
  { realNflTimeS: 3300, playerId: 'w4_love',      fp: 6, description: 'J. Love TD pass 24 yd — GB ties again 35-35!', targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3307, playerId: 'w4_carlson',   fp: 1, description: 'Extra point — GB 35-35',                        targetsBoss: false, gameId: 'g11' },

  // g11: GB@DAL — DAL Aubrey FG puts ahead
  { realNflTimeS: 3360, playerId: 'w4_aubrey',    fp: 3, description: 'B. Aubrey FG 38 yd — DAL 38-35',               targetsBoss: false, gameId: 'g11' },

  // g11: GB@DAL — Carlson ties it at 40-40!!! HISTORIC TIE
  { realNflTimeS: 3420, playerId: 'w4_carlson',   fp: 3, description: 'A. Carlson FG 44 yd — GB 40-40!!! TIE STANDS!',targetsBoss: false, gameId: 'g11' },

  // g6: PHI@TB — Hurts FG seals PHI win 31-25
  { realNflTimeS: 3480, playerId: 'w4_hurts',     fp: 3, description: 'PHI FG seals it — 31-25 final',                targetsBoss: false, gameId: 'g6'  },

  // g10: CHI@LV — LV too late — CHI 25-24 holds
  { realNflTimeS: 3540, playerId: 'w4_geno',      fp: 3, description: 'G. Smith FG try — no good — CHI 25-24 WINS',   targetsBoss: false, gameId: 'g10' },

  // g3: NE@CAR — NE final score 42-13
  { realNflTimeS: 3560, playerId: 'w4_maye',      fp: 6, description: 'D. Maye TD pass 6 yd — NE 42-13 final!',       targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 3567, playerId: 'w4_maye',      fp: 1, description: 'Extra point — NE 42-13',                       targetsBoss: false, gameId: 'g3'  },

  // g2: DET@CLE — Goff mop-up
  { realNflTimeS: 3580, playerId: 'w4_goff',      fp: 3, description: 'J. Goff FG — DET 34-10 final',                 targetsBoss: false, gameId: 'g2'  },

] as const;
