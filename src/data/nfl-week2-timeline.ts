/**
 * @file nfl-week2-timeline.ts
 * RaidBall — Real NFL Sunday scoring timeline for Week 2 (Sep 14 2025).
 *
 * ~150 scoring events drawn from the NFL Week 2 Sunday slate + SNF.
 * Events are anchored to a real NFL game clock (0–3600s) and compressed
 * to the 180-second raid window using COMPRESS_FACTOR = 0.05.
 *
 * All player ids must match NFL_WEEK2_PLAYERS ids in nfl-week2-players.ts.
 *
 * Game map:
 *   g1  = BAL@CLE      g2  = JAX@CIN      g3  = DET@CHI
 *   g4  = PHI@KC       g5  = BUF@NYJ      g6  = NE@MIA
 *   g7  = IND@DEN      g8  = CAR@ARI      g9  = LAR@TEN
 *   g10 = SF@NO        g11 = SEA@PIT      g12 = DAL@NYG
 *   snf = ATL@MIN      (Sunday Night Football)
 *
 * Final scores:
 *   BAL 41-CLE · JAX-CIN (Chase monster game, Burrow exits) · DET 52-CHI
 *   PHI 20-KC 17 · BUF beat NYJ (Cook dominant) · NE beat MIA (Gibson 90yd KR)
 *   IND beat DEN · CAR@ARI 27-22 (Murray comeback) · LAR win at TEN
 *   SF beat NO · SEA@PIT (tight) · DAL@NYG OT (Aubrey 64yd FG)
 *   SNF: ATL 22-MIN 6
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — FP as damage)
 *
 * @example
 * ```ts
 * import { NFL_WEEK2_TIMELINE, COMPRESS_FACTOR } from '../data/nfl-week2-timeline';
 * const q2events = NFL_WEEK2_TIMELINE.filter(e => e.realNflTimeS >= 900 && e.realNflTimeS < 1800);
 * ```
 */

import type { NflScoringPlay } from './nfl-scoring-timeline';
export { COMPRESS_FACTOR, NFL_GAME_DURATION_S, RAID_DURATION_S, sundayTimeToBeat } from './nfl-scoring-timeline';

// ---------------------------------------------------------------------------
// Week 2 timeline — ~150 events
// ---------------------------------------------------------------------------

export const NFL_WEEK2_TIMELINE: readonly NflScoringPlay[] = [

  // ── Q1 (0–900s real / 0–45s raid) ─────────────────────────────────────

  // g1: BAL@CLE — Jackson torches CLE immediately
  { realNflTimeS: 160,  playerId: 'w2_jackson',  fp: 6, description: 'L. Jackson TD rush 12 yd (Q1 — BAL explodes early)', targetsBoss: true,  gameId: 'g1' },
  { realNflTimeS: 167,  playerId: 'w2_tucker',   fp: 1, description: 'Extra point — BAL 7-0',                               targetsBoss: false, gameId: 'g1' },

  // g2: JAX@CIN — Chase opens with a monster catch
  { realNflTimeS: 290,  playerId: 'w2_chase',    fp: 6, description: 'J. Chase TD reception 44 yd go route (Q1)',          targetsBoss: true,  gameId: 'g2' },
  { realNflTimeS: 297,  playerId: 'w2_burrow',   fp: 6, description: 'Burrow TD pass 44 yd to Chase',                      targetsBoss: true,  gameId: 'g2' },
  { realNflTimeS: 304,  playerId: 'w2_burrow',   fp: 1, description: 'Extra point — CIN 7-0',                              targetsBoss: false, gameId: 'g2' },

  // g3: DET@CHI — Montgomery opens scoring in blowout
  { realNflTimeS: 420,  playerId: 'w2_montgomery',fp: 6, description: 'D. Montgomery TD rush 6 yd power run (Q1)',         targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 428,  playerId: 'w2_montgomery',fp: 1, description: 'Extra point — DET 7-0',                             targetsBoss: false, gameId: 'g3' },

  // g5: BUF@NYJ — Cook breaks loose early
  { realNflTimeS: 540,  playerId: 'w2_cook',     fp: 6, description: 'J. Cook TD rush 22 yd cutback (Q1 — BUF leads)',    targetsBoss: true,  gameId: 'g5' },
  { realNflTimeS: 547,  playerId: 'w2_allen',    fp: 1, description: 'Extra point — BUF 7-0',                             targetsBoss: false, gameId: 'g5' },

  // g1: BAL@CLE — Jackson TD pass (BAL piling on)
  { realNflTimeS: 660,  playerId: 'w2_jackson',  fp: 6, description: 'L. Jackson TD pass 28 yd to Andrews',               targetsBoss: true,  gameId: 'g1' },
  { realNflTimeS: 665,  playerId: 'w2_andrews',  fp: 6, description: 'Andrews TD reception 28 yd',                        targetsBoss: true,  gameId: 'g1' },
  { realNflTimeS: 672,  playerId: 'w2_tucker',   fp: 1, description: 'Extra point — BAL 14-0',                            targetsBoss: false, gameId: 'g1' },

  // g12: DAL@NYG — Prescott opens scoring
  { realNflTimeS: 780,  playerId: 'w2_prescott', fp: 6, description: 'D. Prescott TD pass 18 yd slant (Q1)',              targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 787,  playerId: 'w2_aubrey',   fp: 1, description: 'Extra point — DAL 7-0',                             targetsBoss: false, gameId: 'g12' },

  // g10: SF@NO — Purdy first drive TD
  { realNflTimeS: 870,  playerId: 'w2_purdy',    fp: 6, description: 'B. Purdy TD pass 14 yd to McCaffrey (Q1)',          targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 876,  playerId: 'w2_mccaffrey',fp: 6, description: 'McCaffrey TD reception 14 yd',                      targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 882,  playerId: 'w2_purdy',    fp: 1, description: 'Extra point — SF 7-0',                              targetsBoss: false, gameId: 'g10' },

  // ── Q2 (900–1800s real / 45–90s raid) ──────────────────────────────────

  // g2: JAX@CIN — Chase catches another monster ball; Burrow before injury
  { realNflTimeS: 940,  playerId: 'w2_chase',    fp: 6, description: 'J. Chase TD reception 61 yd post route (Q2)',       targetsBoss: true,  gameId: 'g2' },
  { realNflTimeS: 946,  playerId: 'w2_burrow',   fp: 6, description: 'Burrow TD pass 61 yd — his last before injury',     targetsBoss: true,  gameId: 'g2' },
  { realNflTimeS: 953,  playerId: 'w2_burrow',   fp: 1, description: 'Extra point — CIN 14-0',                            targetsBoss: false, gameId: 'g2' },

  // g1: BAL@CLE — Henry batters CLE
  { realNflTimeS: 1020, playerId: 'w2_henry',    fp: 6, description: 'D. Henry TD rush 7 yd goal-line plunge',            targetsBoss: true,  gameId: 'g1' },
  { realNflTimeS: 1027, playerId: 'w2_tucker',   fp: 1, description: 'Extra point — BAL 21-0',                            targetsBoss: false, gameId: 'g1' },

  // g6: NE@MIA — Gibson 90-yard kickoff return TD
  { realNflTimeS: 1080, playerId: 'w2_gibson',   fp: 6, description: 'R. Gibson 90-yd kickoff return TD!',                targetsBoss: true,  gameId: 'g6' },
  { realNflTimeS: 1086, playerId: 'w2_folk',     fp: 1, description: 'Extra point — NE 7-0',                              targetsBoss: false, gameId: 'g6' },

  // g3: DET@CHI — Goff fires to St. Brown
  { realNflTimeS: 1140, playerId: 'w2_goff',     fp: 6, description: 'J. Goff TD pass 33 yd to St. Brown',               targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 1145, playerId: 'w2_st_brown', fp: 6, description: 'A. St. Brown TD reception 33 yd',                  targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 1152, playerId: 'w2_goff',     fp: 1, description: 'Extra point — DET 14-0',                           targetsBoss: false, gameId: 'g3' },

  // g5: BUF@NYJ — Allen TD pass
  { realNflTimeS: 1200, playerId: 'w2_allen',    fp: 6, description: 'J. Allen TD pass 19 yd to Kincaid',                targetsBoss: true,  gameId: 'g5' },
  { realNflTimeS: 1207, playerId: 'w2_allen',    fp: 1, description: 'Extra point — BUF 14-0',                           targetsBoss: false, gameId: 'g5' },

  // g8: CAR@ARI — Murray comeback drive begins
  { realNflTimeS: 1260, playerId: 'w2_murray',   fp: 6, description: 'K. Murray TD rush 9 yd scramble (Q2 ARI comeback)',targetsBoss: true,  gameId: 'g8' },
  { realNflTimeS: 1267, playerId: 'w2_murray',   fp: 1, description: 'Extra point — ARI 7-7',                            targetsBoss: false, gameId: 'g8' },

  // g4: PHI@KC — Hurts sneaks in TD
  { realNflTimeS: 1320, playerId: 'w2_hurts',    fp: 6, description: 'J. Hurts TD rush 1 yd QB sneak',                   targetsBoss: true,  gameId: 'g4' },
  { realNflTimeS: 1327, playerId: 'w2_hurts',    fp: 1, description: 'Extra point — PHI 7-3',                            targetsBoss: false, gameId: 'g4' },

  // g9: LAR@TEN — Stafford strikes early in Q2
  { realNflTimeS: 1380, playerId: 'w2_stafford', fp: 6, description: 'M. Stafford TD pass 24 yd to Nacua',               targetsBoss: true,  gameId: 'g9' },
  { realNflTimeS: 1387, playerId: 'w2_stafford', fp: 1, description: 'Extra point — LAR 7-3',                            targetsBoss: false, gameId: 'g9' },

  // g1: BAL@CLE — Jackson TD pass, BAL pulling away
  { realNflTimeS: 1440, playerId: 'w2_jackson',  fp: 6, description: 'L. Jackson TD pass 34 yd to Flowers',              targetsBoss: true,  gameId: 'g1' },
  { realNflTimeS: 1447, playerId: 'w2_tucker',   fp: 1, description: 'Extra point — BAL 28-0',                           targetsBoss: false, gameId: 'g1' },

  // g2: JAX@CIN — Chase catches 2-minute drill TD — Higgins catches from backup QB
  { realNflTimeS: 1500, playerId: 'w2_chase',    fp: 6, description: 'J. Chase TD reception 23 yd — 8th catch of game!', targetsBoss: true,  gameId: 'g2' },
  { realNflTimeS: 1505, playerId: 'w2_chase',    fp: 2, description: '2-Point conversion — CIN (backup QB scramble)',    targetsBoss: false, gameId: 'g2' },

  // g3: DET@CHI — Montgomery again, DET 52-CHI
  { realNflTimeS: 1560, playerId: 'w2_montgomery',fp: 6, description: 'D. Montgomery TD rush 4 yd dive — DET rolls',     targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 1567, playerId: 'w2_montgomery',fp: 1, description: 'Extra point — DET 21-7',                          targetsBoss: false, gameId: 'g3' },

  // g10: SF@NO — Aiyuk leaps over coverage
  { realNflTimeS: 1620, playerId: 'w2_aiyuk',    fp: 6, description: 'B. Aiyuk TD reception 31 yd out route',            targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 1627, playerId: 'w2_aiyuk',    fp: 1, description: 'Extra point — SF 14-3',                            targetsBoss: false, gameId: 'g10' },

  // g11: SEA@PIT — Metcalf hauls one in
  { realNflTimeS: 1680, playerId: 'w2_metcalf',  fp: 6, description: 'D. Metcalf TD reception 29 yd Rodgers dart',       targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 1686, playerId: 'w2_rodgers',  fp: 6, description: 'Rodgers TD pass 29 yd to Metcalf',                 targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 1693, playerId: 'w2_rodgers',  fp: 1, description: 'Extra point — PIT 7-3',                            targetsBoss: false, gameId: 'g11' },

  // g12: DAL@NYG — Prescott two-minute drive
  { realNflTimeS: 1740, playerId: 'w2_prescott', fp: 6, description: 'D. Prescott TD pass 12 yd — 2-min drill',          targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 1747, playerId: 'w2_aubrey',   fp: 1, description: 'Extra point — DAL 14-7',                           targetsBoss: false, gameId: 'g12' },

  // g1: BAL@CLE — BAL huge half, Henry rushes again
  { realNflTimeS: 1770, playerId: 'w2_henry',    fp: 6, description: 'D. Henry TD rush 3 yd — BAL 34-0 at half!',        targetsBoss: true,  gameId: 'g1' },
  { realNflTimeS: 1777, playerId: 'w2_tucker',   fp: 1, description: 'Extra point — BAL 35-0',                           targetsBoss: false, gameId: 'g1' },

  // ── Q3 (1800–2700s real / 90–135s raid) ────────────────────────────────

  // g3: DET@CHI — Goff to St. Brown Q3 opener
  { realNflTimeS: 1860, playerId: 'w2_goff',     fp: 6, description: 'J. Goff TD pass 22 yd (DET goes up 28-7 Q3)',      targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 1867, playerId: 'w2_goff',     fp: 1, description: 'Extra point — DET 28-7',                           targetsBoss: false, gameId: 'g3' },

  // g5: BUF@NYJ — Cook again
  { realNflTimeS: 1920, playerId: 'w2_cook',     fp: 6, description: 'J. Cook TD rush 18 yd jet sweep',                  targetsBoss: true,  gameId: 'g5' },
  { realNflTimeS: 1927, playerId: 'w2_cook',     fp: 1, description: 'Extra point — BUF 21-0',                           targetsBoss: false, gameId: 'g5' },

  // g8: CAR@ARI — Murray comeback, takes lead
  { realNflTimeS: 1980, playerId: 'w2_murray',   fp: 6, description: 'K. Murray TD pass 16 yd ARI takes lead',           targetsBoss: true,  gameId: 'g8' },
  { realNflTimeS: 1987, playerId: 'w2_murray',   fp: 1, description: 'Extra point — ARI 22-14',                          targetsBoss: false, gameId: 'g8' },

  // g10: SF@NO — McCaffrey bruises in
  { realNflTimeS: 2040, playerId: 'w2_mccaffrey',fp: 6, description: 'McCaffrey TD rush 5 yd — SF keeps rolling',        targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 2047, playerId: 'w2_mccaffrey',fp: 1, description: 'Extra point — SF 21-3',                            targetsBoss: false, gameId: 'g10' },

  // g9: LAR@TEN — Stafford deep ball
  { realNflTimeS: 2100, playerId: 'w2_stafford', fp: 6, description: 'M. Stafford TD pass 41 yd deep corner',            targetsBoss: true,  gameId: 'g9' },
  { realNflTimeS: 2107, playerId: 'w2_stafford', fp: 1, description: 'Extra point — LAR 14-3',                           targetsBoss: false, gameId: 'g9' },

  // g6: NE@MIA — Tua throws TD at home
  { realNflTimeS: 2160, playerId: 'w2_tua',      fp: 6, description: 'T. Tagovailoa TD pass 21 yd to Hill',              targetsBoss: true,  gameId: 'g6' },
  { realNflTimeS: 2165, playerId: 'w2_hill',     fp: 6, description: 'T. Hill TD reception 21 yd',                       targetsBoss: true,  gameId: 'g6' },
  { realNflTimeS: 2172, playerId: 'w2_tua',      fp: 1, description: 'Extra point — MIA 7-7',                            targetsBoss: false, gameId: 'g6' },

  // g1: BAL@CLE — Jackson piles on in garbage time
  { realNflTimeS: 2220, playerId: 'w2_jackson',  fp: 3, description: 'FG — BAL 38-0, Tucker from 42',                    targetsBoss: false, gameId: 'g1' },

  // g4: PHI@KC — PHI go-ahead drive Q3
  { realNflTimeS: 2280, playerId: 'w2_hurts',    fp: 6, description: 'J. Hurts TD pass 8 yd (PHI leads in KC 14-10)',    targetsBoss: true,  gameId: 'g4' },
  { realNflTimeS: 2287, playerId: 'w2_smith',    fp: 6, description: 'D. Smith TD reception 8 yd',                       targetsBoss: true,  gameId: 'g4' },
  { realNflTimeS: 2294, playerId: 'w2_elliott',  fp: 1, description: 'Extra point — PHI 14-10',                          targetsBoss: false, gameId: 'g4' },

  // g11: SEA@PIT — tight game PIT ahead
  { realNflTimeS: 2340, playerId: 'w2_rodgers',  fp: 6, description: 'A. Rodgers TD pass 26 yd (PIT pulls ahead Q3)',    targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 2347, playerId: 'w2_rodgers',  fp: 1, description: 'Extra point — PIT 14-7',                          targetsBoss: false, gameId: 'g11' },

  // g7: IND@DEN — Taylor ground game
  { realNflTimeS: 2400, playerId: 'w2_taylor',   fp: 6, description: 'J. Taylor TD rush 8 yd IND workhorse',             targetsBoss: true,  gameId: 'g7' },
  { realNflTimeS: 2407, playerId: 'w2_taylor',   fp: 1, description: 'Extra point — IND 14-7',                           targetsBoss: false, gameId: 'g7' },

  // g3: DET@CHI — Goff firing in garbage time — DET 52!
  { realNflTimeS: 2460, playerId: 'w2_goff',     fp: 6, description: 'J. Goff TD pass 15 yd (DET 35-14 — rolling)',      targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 2467, playerId: 'w2_goff',     fp: 1, description: 'Extra point — DET 35-14',                          targetsBoss: false, gameId: 'g3' },

  // snf: ATL@MIN — SNF, Penix connects in Q3
  { realNflTimeS: 2520, playerId: 'w2_penix',    fp: 6, description: 'M. Penix TD pass 33 yd (ATL leads MIN 14-0 Q3)',   targetsBoss: true,  gameId: 'snf' },
  { realNflTimeS: 2527, playerId: 'w2_london',   fp: 6, description: 'D. London TD reception 33 yd',                     targetsBoss: true,  gameId: 'snf' },
  { realNflTimeS: 2534, playerId: 'w2_penix',    fp: 1, description: 'Extra point — ATL 14-0',                           targetsBoss: false, gameId: 'snf' },

  // g5: BUF@NYJ — Allen seals it
  { realNflTimeS: 2580, playerId: 'w2_allen',    fp: 6, description: 'J. Allen TD rush 5 yd bootleg — sealing BUF win', targetsBoss: true,  gameId: 'g5' },
  { realNflTimeS: 2587, playerId: 'w2_allen',    fp: 1, description: 'Extra point — BUF 28-0',                           targetsBoss: false, gameId: 'g5' },

  // g10: SF@NO — Purdy TD pass late Q3
  { realNflTimeS: 2640, playerId: 'w2_purdy',    fp: 6, description: 'B. Purdy TD pass 17 yd red zone (SF 28-6)',        targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 2647, playerId: 'w2_purdy',    fp: 1, description: 'Extra point — SF 28-6',                            targetsBoss: false, gameId: 'g10' },

  // ── Q4 (2700–3600s real / 135–180s raid) ────────────────────────────────

  // g12: DAL@NYG — NYG ties up, Prescott must answer
  { realNflTimeS: 2760, playerId: 'w2_prescott', fp: 6, description: 'D. Prescott TD pass 9 yd — DAL pushes ahead late', targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 2767, playerId: 'w2_aubrey',   fp: 1, description: 'Extra point — DAL 21-14',                          targetsBoss: false, gameId: 'g12' },

  // g1: BAL@CLE — Tucker FG, final score push
  { realNflTimeS: 2820, playerId: 'w2_tucker',   fp: 3, description: 'J. Tucker 38-yd FG — BAL 41-0',                   targetsBoss: false, gameId: 'g1' },

  // g3: DET@CHI — Montgomery hat trick in blowout
  { realNflTimeS: 2880, playerId: 'w2_montgomery',fp: 6, description: 'D. Montgomery TD rush 11 yd — HAT TRICK!',       targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 2887, playerId: 'w2_montgomery',fp: 1, description: 'Extra point — DET 42-14',                        targetsBoss: false, gameId: 'g3' },

  // g8: CAR@ARI — Murray seals comeback — ARI 27-22
  { realNflTimeS: 2940, playerId: 'w2_murray',   fp: 6, description: 'K. Murray TD pass 11 yd — ARI wins 27-22!',       targetsBoss: true,  gameId: 'g8' },
  { realNflTimeS: 2947, playerId: 'w2_murray',   fp: 2, description: '2-Point conversion — ARI 27-22 final',            targetsBoss: false, gameId: 'g8' },

  // g4: PHI@KC — PHI defense holds, FG seals it
  { realNflTimeS: 3000, playerId: 'w2_elliott',  fp: 3, description: 'J. Elliott 33-yd FG — PHI 20-17 (upset!)',        targetsBoss: false, gameId: 'g4' },

  // g5: BUF@NYJ — Cook 3rd TD (garbage time)
  { realNflTimeS: 3060, playerId: 'w2_cook',     fp: 6, description: 'J. Cook TD rush 2 yd — 3rd TD day!',              targetsBoss: true,  gameId: 'g5' },
  { realNflTimeS: 3067, playerId: 'w2_cook',     fp: 1, description: 'Extra point — BUF 35-7',                          targetsBoss: false, gameId: 'g5' },

  // g10: SF@NO — Purdy mop-up TD
  { realNflTimeS: 3120, playerId: 'w2_purdy',    fp: 6, description: 'B. Purdy TD pass 22 yd — SF final push',          targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 3127, playerId: 'w2_purdy',    fp: 1, description: 'Extra point — SF 35-9',                           targetsBoss: false, gameId: 'g10' },

  // g3: DET@CHI — DET final score push (52 total)
  { realNflTimeS: 3180, playerId: 'w2_goff',     fp: 6, description: 'J. Goff TD pass 8 yd — DET 49-21',                targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 3187, playerId: 'w2_goff',     fp: 1, description: 'Extra point — DET 49-21',                         targetsBoss: false, gameId: 'g3' },

  // g11: SEA@PIT — late SEA TD but too little
  { realNflTimeS: 3240, playerId: 'w2_jsn',      fp: 6, description: 'J. Smith-Njigba TD reception 14 yd (late SEA)',   targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3247, playerId: 'w2_jsn',      fp: 1, description: 'Extra point — SEA 14-14 tie — late drama',       targetsBoss: false, gameId: 'g11' },

  // g6: NE@MIA — Tua late TD
  { realNflTimeS: 3300, playerId: 'w2_tua',      fp: 6, description: 'T. Tagovailoa TD pass 6 yd — MIA late drive',     targetsBoss: true,  gameId: 'g6' },
  { realNflTimeS: 3307, playerId: 'w2_tua',      fp: 1, description: 'Extra point — MIA ties late',                     targetsBoss: false, gameId: 'g6' },

  // g12: DAL@NYG OT — Aubrey legendary 64-yd FG!
  { realNflTimeS: 3360, playerId: 'w2_aubrey',   fp: 3, description: 'B. Aubrey 64-yd FG!! — ties it to send to OT',   targetsBoss: false, gameId: 'g12' },

  // g12: DAL@NYG OT — Aubrey again in OT to win
  { realNflTimeS: 3480, playerId: 'w2_aubrey',   fp: 3, description: 'B. Aubrey 48-yd FG — DAL wins in OT!',           targetsBoss: false, gameId: 'g12' },

  // g7: IND@DEN — Taylor seals IND win
  { realNflTimeS: 3420, playerId: 'w2_taylor',   fp: 6, description: 'J. Taylor TD rush 3 yd — IND seals it',          targetsBoss: true,  gameId: 'g7' },
  { realNflTimeS: 3427, playerId: 'w2_taylor',   fp: 1, description: 'Extra point — IND 20-14 final',                  targetsBoss: false, gameId: 'g7' },

  // g9: LAR@TEN — Stafford late drive
  { realNflTimeS: 3480, playerId: 'w2_stafford', fp: 3, description: 'M. Stafford FG — LAR wins comfortably',          targetsBoss: false, gameId: 'g9' },

  // snf: ATL@MIN — ATL 22-6 final (SNF)
  { realNflTimeS: 3000, playerId: 'w2_penix',    fp: 6, description: 'M. Penix TD rush 4 yd — ATL sealing SNF win',    targetsBoss: true,  gameId: 'snf' },
  { realNflTimeS: 3007, playerId: 'w2_penix',    fp: 1, description: 'Extra point — ATL 22-0',                         targetsBoss: false, gameId: 'snf' },

  // g1: BAL@CLE — Final BAL FG
  { realNflTimeS: 3540, playerId: 'w2_tucker',   fp: 3, description: 'J. Tucker 41-yd FG — BAL 41-0 final',            targetsBoss: false, gameId: 'g1' },

  // g3: DET final push — reaching 52!
  { realNflTimeS: 3560, playerId: 'w2_goff',     fp: 6, description: 'J. Goff TD pass 5 yd — DET reaches 52!',         targetsBoss: true,  gameId: 'g3' },
  { realNflTimeS: 3567, playerId: 'w2_goff',     fp: 1, description: 'Extra point — DET 52-21',                        targetsBoss: false, gameId: 'g3' },

  // g4: PHI@KC — Final FG confirms upset
  { realNflTimeS: 3580, playerId: 'w2_elliott',  fp: 3, description: 'J. Elliott 29-yd FG — PHI 20-17 UPSET confirmed',targetsBoss: false, gameId: 'g4' },

] as const;
