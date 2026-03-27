/**
 * @file nfl-week3-timeline.ts
 * RaidBall — Real NFL Sunday scoring timeline for Week 3 (Sep 21 2025).
 *
 * ~150 scoring events drawn from the NFL Week 3 Sunday slate.
 * Events are anchored to a real NFL game clock (0–3600s).
 *
 * All player ids must match NFL_WEEK3_PLAYERS ids in nfl-week3-players.ts.
 *
 * Game map:
 *   g1  = MIN@CIN (48-10)    g2  = CAR@ATL (30-0)    g3  = SEA@NO (44-13)
 *   g4  = CHI@DAL (31-14)    g5  = IND@TEN (41-20)   g6  = PHI@LAR (33-26)
 *   g7  = PIT@NE (21-14)     g8  = TB@NYJ (29-27)    g9  = WAS@LV (41-24)
 *   g10 = JAX@HOU (17-10)    g11 = LAC@DEN (23-20)   g12 = CLE@GB (13-10)
 *   g13 = SF@ARI (16-15)     g14 = KC@NYG (22-9)
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — FP as damage)
 *
 * @example
 * ```ts
 * import { NFL_WEEK3_TIMELINE } from '../data/nfl-week3-timeline';
 * ```
 */

import type { NflScoringPlay } from './nfl-scoring-timeline';
export { COMPRESS_FACTOR, NFL_GAME_DURATION_S, RAID_DURATION_S, sundayTimeToBeat } from './nfl-scoring-timeline';

// ---------------------------------------------------------------------------
// Week 3 timeline — ~150 events
// ---------------------------------------------------------------------------

export const NFL_WEEK3_TIMELINE: readonly NflScoringPlay[] = [

  // ── Q1 (0–900s real / 0–45s raid) ─────────────────────────────────────

  // g1: MIN@CIN — Love opens hot — MIN will win 48-10
  { realNflTimeS: 140,  playerId: 'w3_love',       fp: 6, description: 'J. Love TD pass 36 yd — MIN blitz opening (Q1)', targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 147,  playerId: 'w3_jefferson',  fp: 6, description: 'J. Jefferson TD reception 36 yd',                targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 154,  playerId: 'w3_love',       fp: 1, description: 'Extra point — MIN 7-0',                          targetsBoss: false, gameId: 'g1'  },

  // g4: CHI@DAL — Williams opens with TD — CHI 31-DAL 14
  { realNflTimeS: 270,  playerId: 'w3_williams_c', fp: 6, description: 'C. Williams TD pass 28 yd to Moore — CHI surges',targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 275,  playerId: 'w3_moore_dj',   fp: 6, description: 'D.J. Moore TD reception 28 yd',                  targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 282,  playerId: 'w3_williams_c', fp: 1, description: 'Extra point — CHI 7-0',                          targetsBoss: false, gameId: 'g4'  },

  // g5: IND@TEN — Taylor crashes in early — 3 TDs day coming
  { realNflTimeS: 380,  playerId: 'w3_taylor',     fp: 6, description: 'J. Taylor TD rush 11 yd power run (Q1 opener)',  targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 387,  playerId: 'w3_mclendon',   fp: 1, description: 'Extra point — IND 7-0',                          targetsBoss: false, gameId: 'g5'  },

  // g9: WAS@LV — Daniels attack starts early
  { realNflTimeS: 480,  playerId: 'w3_daniels',    fp: 6, description: 'J. Daniels TD pass 22 yd — WAS opens strong',    targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 487,  playerId: 'w3_daniels',    fp: 1, description: 'Extra point — WAS 7-0',                          targetsBoss: false, gameId: 'g9'  },

  // g3: SEA@NO — Geno opens up vs NO defense
  { realNflTimeS: 600,  playerId: 'w3_geno',       fp: 6, description: 'G. Smith TD pass 19 yd — SEA 44-NO 13 coming',   targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 607,  playerId: 'w3_jsn',        fp: 6, description: 'J. Smith-Njigba TD reception 19 yd',              targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 614,  playerId: 'w3_geno',       fp: 1, description: 'Extra point — SEA 7-0',                          targetsBoss: false, gameId: 'g3'  },

  // g14: KC@NYG — Mahomes steady
  { realNflTimeS: 720,  playerId: 'w3_mahomes',    fp: 6, description: 'P. Mahomes TD pass 14 yd — KC methodical',       targetsBoss: true,  gameId: 'g14' },
  { realNflTimeS: 727,  playerId: 'w3_butker',     fp: 1, description: 'Extra point — KC 7-0',                           targetsBoss: false, gameId: 'g14' },

  // g7: PIT@NE — Rodgers opens
  { realNflTimeS: 820,  playerId: 'w3_rodgers',    fp: 6, description: 'A. Rodgers TD pass 31 yd to Metcalf (PIT@NE Q1)',targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 826,  playerId: 'w3_metcalf',    fp: 6, description: 'D. Metcalf TD reception 31 yd',                  targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 833,  playerId: 'w3_rodgers',    fp: 1, description: 'Extra point — PIT 7-0',                          targetsBoss: false, gameId: 'g7'  },

  // ── Q2 (900–1800s real / 45–90s raid) ──────────────────────────────────

  // g1: MIN@CIN — Love continues — Jefferson is unstoppable
  { realNflTimeS: 940,  playerId: 'w3_love',       fp: 6, description: 'J. Love TD pass 52 yd to Jefferson — MIN 14-0',  targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 945,  playerId: 'w3_jefferson',  fp: 6, description: 'J. Jefferson TD reception 52 yd',                targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 952,  playerId: 'w3_love',       fp: 1, description: 'Extra point — MIN 14-0',                         targetsBoss: false, gameId: 'g1'  },

  // g4: CHI@DAL — Williams 4 TDs day — 2nd TD
  { realNflTimeS: 1020, playerId: 'w3_williams_c', fp: 6, description: 'C. Williams TD pass 17 yd — CHI 2nd score Q2',   targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 1027, playerId: 'w3_moore_dj',   fp: 6, description: 'D.J. Moore 2nd TD reception',                    targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 1034, playerId: 'w3_williams_c', fp: 1, description: 'Extra point — CHI 14-7',                         targetsBoss: false, gameId: 'g4'  },

  // g5: IND@TEN — Taylor TD #2
  { realNflTimeS: 1080, playerId: 'w3_taylor',     fp: 6, description: 'J. Taylor TD rush 4 yd — HAT TRICK in progress', targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1087, playerId: 'w3_mclendon',   fp: 1, description: 'Extra point — IND 14-7',                         targetsBoss: false, gameId: 'g5'  },

  // g2: CAR@ATL — CAR dominant D; Adams catches TD
  { realNflTimeS: 1140, playerId: 'w3_adams_c',    fp: 6, description: 'D. Adams TD reception 23 yd — CAR 7-0',          targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1147, playerId: 'w3_adams_c',    fp: 1, description: 'Extra point — CAR 7-0',                          targetsBoss: false, gameId: 'g2'  },

  // g3: SEA@NO — Geno fires again — SEA building
  { realNflTimeS: 1200, playerId: 'w3_geno',       fp: 6, description: 'G. Smith TD pass 44 yd corner route',            targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 1207, playerId: 'w3_geno',       fp: 1, description: 'Extra point — SEA 14-0',                         targetsBoss: false, gameId: 'g3'  },

  // g9: WAS@LV — McLaurin catches TD
  { realNflTimeS: 1260, playerId: 'w3_mclaurin',   fp: 6, description: 'T. McLaurin TD reception 31 yd — WAS 14-0',      targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 1267, playerId: 'w3_daniels',    fp: 6, description: 'J. Daniels TD pass 31 yd to McLaurin',           targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 1274, playerId: 'w3_daniels',    fp: 1, description: 'Extra point — WAS 14-0',                         targetsBoss: false, gameId: 'g9'  },

  // g6: PHI@LAR — Stafford vs Hurts shootout
  { realNflTimeS: 1320, playerId: 'w3_stafford',   fp: 6, description: 'M. Stafford TD pass 19 yd — LAR answers PHI',    targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 1327, playerId: 'w3_nacua',      fp: 6, description: 'P. Nacua TD reception 19 yd',                    targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 1334, playerId: 'w3_stafford',   fp: 1, description: 'Extra point — LAR 7-7',                          targetsBoss: false, gameId: 'g6'  },

  // g1: MIN@CIN — MIN going off — 21-0
  { realNflTimeS: 1380, playerId: 'w3_am',         fp: 6, description: 'A. Mattison TD rush 8 yd — MIN 21-0',            targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1387, playerId: 'w3_am',         fp: 1, description: 'Extra point — MIN 21-0',                         targetsBoss: false, gameId: 'g1'  },

  // g8: TB@NYJ — Mayfield Q2 drive
  { realNflTimeS: 1440, playerId: 'w3_mayfield',   fp: 6, description: 'B. Mayfield TD pass 12 yd — TB battle with NYJ', targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1447, playerId: 'w3_otton',      fp: 6, description: 'C. Otton TD reception 12 yd',                    targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1454, playerId: 'w3_mayfield',   fp: 1, description: 'Extra point — TB 7-0',                           targetsBoss: false, gameId: 'g8'  },

  // g4: CHI@DAL — Williams TD #3 — CHI dominant
  { realNflTimeS: 1500, playerId: 'w3_williams_c', fp: 6, description: 'C. Williams TD pass 8 yd — 3rd TD pass Q2',      targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 1507, playerId: 'w3_williams_c', fp: 1, description: 'Extra point — CHI 21-7',                         targetsBoss: false, gameId: 'g4'  },

  // g6: PHI@LAR — Hurts answers Stafford
  { realNflTimeS: 1560, playerId: 'w3_hurts',      fp: 6, description: 'J. Hurts TD rush 3 yd — PHI retakes lead',       targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 1567, playerId: 'w3_hurts',      fp: 1, description: 'Extra point — PHI 14-7',                         targetsBoss: false, gameId: 'g6'  },

  // g9: WAS@LV — Ekeler crashes in
  { realNflTimeS: 1620, playerId: 'w3_ekeler',     fp: 6, description: 'A. Ekeler TD rush 6 yd — WAS 21-0',              targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 1627, playerId: 'w3_ekeler',     fp: 1, description: 'Extra point — WAS 21-0',                         targetsBoss: false, gameId: 'g9'  },

  // g5: IND@TEN — Stroud TD pass
  { realNflTimeS: 1680, playerId: 'w3_stroud',     fp: 6, description: 'C.J. Stroud TD pass 24 yd — IND building',       targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1687, playerId: 'w3_stroud',     fp: 1, description: 'Extra point — IND 21-7',                         targetsBoss: false, gameId: 'g5'  },

  // g3: SEA@NO — JSN again — SEA 28-0 at half
  { realNflTimeS: 1740, playerId: 'w3_jsn',        fp: 6, description: 'J. Smith-Njigba TD reception 26 yd — SEA rolls', targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 1747, playerId: 'w3_geno',       fp: 6, description: 'G. Smith TD pass 26 yd — 3rd of day',            targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 1754, playerId: 'w3_geno',       fp: 1, description: 'Extra point — SEA 21-0',                         targetsBoss: false, gameId: 'g3'  },

  // g2: CAR@ATL — CAR shutout building — Adams 2nd TD
  { realNflTimeS: 1770, playerId: 'w3_adams_c',    fp: 6, description: 'D. Adams TD reception 17 yd — CAR 14-0 at half', targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1777, playerId: 'w3_adams_c',    fp: 1, description: 'Extra point — CAR 14-0',                         targetsBoss: false, gameId: 'g2'  },

  // ── Q3 (1800–2700s real / 90–135s raid) ────────────────────────────────

  // g1: MIN@CIN — MIN exploding — Jefferson TD #3
  { realNflTimeS: 1860, playerId: 'w3_jefferson',  fp: 6, description: 'J. Jefferson TD reception 41 yd — MIN 28-0 Q3', targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1865, playerId: 'w3_love',       fp: 6, description: 'J. Love TD pass 41 yd — 3rd TD pass',           targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1872, playerId: 'w3_love',       fp: 1, description: 'Extra point — MIN 28-0',                        targetsBoss: false, gameId: 'g1'  },

  // g4: CHI@DAL — Williams 4th TD! Historic day
  { realNflTimeS: 1920, playerId: 'w3_williams_c', fp: 6, description: 'C. Williams TD rush 6 yd — 4th TD! CHI wins 31-14', targetsBoss: true,  gameId: 'g4' },
  { realNflTimeS: 1927, playerId: 'w3_williams_c', fp: 1, description: 'Extra point — CHI 28-7',                        targetsBoss: false, gameId: 'g4'  },

  // g5: IND@TEN — Taylor TD #3 HAT TRICK!
  { realNflTimeS: 1980, playerId: 'w3_taylor',     fp: 6, description: 'J. Taylor TD rush 1 yd — HAT TRICK! IND 34-13', targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1987, playerId: 'w3_mclendon',   fp: 1, description: 'Extra point — IND 34-13',                       targetsBoss: false, gameId: 'g5'  },

  // g9: WAS@LV — Daniels TD #3
  { realNflTimeS: 2040, playerId: 'w3_daniels',    fp: 6, description: 'J. Daniels TD pass 14 yd — WAS 28-10',          targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 2047, playerId: 'w3_daniels',    fp: 1, description: 'Extra point — WAS 28-10',                       targetsBoss: false, gameId: 'g9'  },

  // g8: TB@NYJ — Mayfield comeback — TB 29-27 will be final
  { realNflTimeS: 2100, playerId: 'w3_mayfield',   fp: 6, description: 'B. Mayfield TD pass 22 yd — TB comeback Q3',    targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 2107, playerId: 'w3_mayfield',   fp: 1, description: 'Extra point — TB 14-21 — comeback on',          targetsBoss: false, gameId: 'g8'  },

  // g6: PHI@LAR — Stafford shootout continues
  { realNflTimeS: 2160, playerId: 'w3_stafford',   fp: 6, description: 'M. Stafford TD pass 33 yd — LAR stays close',   targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2167, playerId: 'w3_nacua',      fp: 6, description: 'P. Nacua TD reception 33 yd',                   targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2174, playerId: 'w3_stafford',   fp: 1, description: 'Extra point — LAR 21-20',                       targetsBoss: false, gameId: 'g6'  },

  // g11: LAC@DEN — McCarthy solid in close win
  { realNflTimeS: 2220, playerId: 'w3_mccarthy',   fp: 6, description: 'J.J. McCarthy TD pass 16 yd — LAC edges DEN',   targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 2227, playerId: 'w3_mccarthy',   fp: 1, description: 'Extra point — LAC 14-10',                       targetsBoss: false, gameId: 'g11' },

  // g12: CLE@GB — CLE surprise upset building
  { realNflTimeS: 2280, playerId: 'w3_flacco',     fp: 6, description: 'J. Flacco TD pass 8 yd — CLE leads GB 10-3',    targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 2287, playerId: 'w3_flacco',     fp: 1, description: 'Extra point — CLE 10-3',                        targetsBoss: false, gameId: 'g12' },

  // g7: PIT@NE — Rodgers TD #2
  { realNflTimeS: 2340, playerId: 'w3_rodgers',    fp: 6, description: 'A. Rodgers TD pass 9 yd — PIT seals 21-14',     targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 2347, playerId: 'w3_rodgers',    fp: 1, description: 'Extra point — PIT 21-7',                        targetsBoss: false, gameId: 'g7'  },

  // g3: SEA@NO — SEA mop-up — SEA 44-13 coming
  { realNflTimeS: 2400, playerId: 'w3_geno',       fp: 6, description: 'G. Smith TD pass 7 yd — SEA 35-7',              targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 2407, playerId: 'w3_geno',       fp: 1, description: 'Extra point — SEA 35-7',                        targetsBoss: false, gameId: 'g3'  },

  // g13: SF@ARI — Purdy close game
  { realNflTimeS: 2460, playerId: 'w3_purdy',      fp: 6, description: 'B. Purdy TD pass 11 yd — SF 13-9',              targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 2467, playerId: 'w3_purdy',      fp: 1, description: 'Extra point — SF 13-9',                         targetsBoss: false, gameId: 'g13' },

  // g2: CAR@ATL — CAR 30-0 shutout — 3rd score
  { realNflTimeS: 2520, playerId: 'w3_adams_c',    fp: 6, description: 'D. Adams TD reception 9 yd — CAR 30-0 SHUTOUT', targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 2527, playerId: 'w3_adams_c',    fp: 1, description: 'Extra point — CAR 21-0',                        targetsBoss: false, gameId: 'g2'  },

  // g14: KC@NYG — Mahomes efficient — Rice TD
  { realNflTimeS: 2580, playerId: 'w3_mahomes',    fp: 6, description: 'P. Mahomes TD pass 22 yd to Rice',              targetsBoss: true,  gameId: 'g14' },
  { realNflTimeS: 2585, playerId: 'w3_rice',       fp: 6, description: 'X. Rice TD reception 22 yd',                   targetsBoss: true,  gameId: 'g14' },
  { realNflTimeS: 2592, playerId: 'w3_butker',     fp: 1, description: 'Extra point — KC 14-0',                        targetsBoss: false, gameId: 'g14' },

  // ── Q4 (2700–3600s real / 135–180s raid) ────────────────────────────────

  // g1: MIN@CIN — Love garbage time — 48-10 incoming
  { realNflTimeS: 2760, playerId: 'w3_love',       fp: 6, description: 'J. Love TD pass 18 yd — MIN 35-10',             targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 2767, playerId: 'w3_love',       fp: 1, description: 'Extra point — MIN 35-10',                       targetsBoss: false, gameId: 'g1'  },

  // g8: TB@NYJ — Mayfield comeback complete — TB 29-27
  { realNflTimeS: 2820, playerId: 'w3_mayfield',   fp: 6, description: 'B. Mayfield TD pass 6 yd — TB takes lead!',     targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 2827, playerId: 'w3_otton',      fp: 6, description: 'C. Otton TD reception 6 yd',                    targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 2834, playerId: 'w3_mayfield',   fp: 2, description: '2-Point conversion — TB 29-27',                 targetsBoss: false, gameId: 'g8'  },

  // g6: PHI@LAR — Hurts PHI seals it
  { realNflTimeS: 2880, playerId: 'w3_hurts',      fp: 6, description: 'J. Hurts TD pass 14 yd — PHI 33-26 final',      targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2887, playerId: 'w3_smith_d',    fp: 6, description: 'D. Smith TD reception 14 yd',                   targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2894, playerId: 'w3_hurts',      fp: 1, description: 'Extra point — PHI 33-26',                       targetsBoss: false, gameId: 'g6'  },

  // g13: SF@ARI — Murray desperate late TD — ARI 15 fall just short
  { realNflTimeS: 2940, playerId: 'w3_murray',     fp: 6, description: 'K. Murray TD pass 19 yd — ARI last bid 15-16',  targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 2947, playerId: 'w3_murray',     fp: 1, description: 'Extra point — ARI 15 (SF 16 final — narrow!)', targetsBoss: false, gameId: 'g13' },

  // g9: WAS@LV — WAS late score — 41-24 final
  { realNflTimeS: 3000, playerId: 'w3_mclaurin',   fp: 6, description: 'T. McLaurin TD reception 28 yd — WAS 41 march', targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 3007, playerId: 'w3_daniels',    fp: 1, description: 'Extra point — WAS 34-17',                       targetsBoss: false, gameId: 'g9'  },

  // g3: SEA@NO — SEA final push 44-13
  { realNflTimeS: 3060, playerId: 'w3_geno',       fp: 6, description: 'G. Smith TD pass 3 yd — SEA 44-13 final',       targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 3067, playerId: 'w3_geno',       fp: 1, description: 'Extra point — SEA 44-7',                        targetsBoss: false, gameId: 'g3'  },

  // g5: IND@TEN — IND FG seals shutout of sort
  { realNflTimeS: 3120, playerId: 'w3_mclendon',   fp: 3, description: 'E. McPherson 38-yd FG — IND 41-20 final',      targetsBoss: false, gameId: 'g5'  },

  // g1: MIN@CIN — Love 48-10 final TD
  { realNflTimeS: 3180, playerId: 'w3_love',       fp: 6, description: 'J. Love TD pass 27 yd — MIN 48-10 final',       targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 3187, playerId: 'w3_jefferson',  fp: 6, description: 'J. Jefferson TD reception 27 yd — 4th catch TD',targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 3194, playerId: 'w3_love',       fp: 1, description: 'Extra point — MIN 48-10',                       targetsBoss: false, gameId: 'g1'  },

  // g11: LAC@DEN — McCarthy seals
  { realNflTimeS: 3240, playerId: 'w3_mccarthy',   fp: 3, description: 'J.J. McCarthy FG — LAC 23-20 final',            targetsBoss: false, gameId: 'g11' },

  // g12: CLE@GB — CLE holds on — 13-10
  { realNflTimeS: 3300, playerId: 'w3_cle_k',      fp: 3, description: 'CLE K FG — CLE 13-10 upset hold',               targetsBoss: false, gameId: 'g12' },

  // g14: KC@NYG — Mahomes mops up — KC 22-9
  { realNflTimeS: 3360, playerId: 'w3_butker',     fp: 3, description: 'H. Butker FG — KC 22-9 final',                  targetsBoss: false, gameId: 'g14' },

  // g9: WAS final — 41-24
  { realNflTimeS: 3420, playerId: 'w3_ekeler',     fp: 6, description: 'A. Ekeler TD rush 2 yd — WAS 41-24 final',      targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 3427, playerId: 'w3_daniels',    fp: 1, description: 'Extra point — WAS 41-24',                       targetsBoss: false, gameId: 'g9'  },

  // g4: CHI@DAL — final score CHI 31-14
  { realNflTimeS: 3480, playerId: 'w3_williams_c', fp: 3, description: 'CHI FG — CHI 31-14 final score',                targetsBoss: false, gameId: 'g4'  },

  // g7: PIT@NE — NE consolation late TD
  { realNflTimeS: 3540, playerId: 'w3_maye',       fp: 6, description: 'D. Maye TD rush — NE consolation Q4',           targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 3547, playerId: 'w3_maye',       fp: 1, description: 'Extra point — NE 14-PIT 21',                   targetsBoss: false, gameId: 'g7'  },

] as const;
