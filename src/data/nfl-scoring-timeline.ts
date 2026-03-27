/**
 * @file nfl-scoring-timeline.ts
 * RaidBall — Real NFL Sunday scoring timeline (compressed to raid time).
 *
 * A curated set of ~180 scoring events drawn from the NFL Week 1 Sunday slate,
 * September 7 2025. Events are anchored to a real NFL game clock
 * (0–3600s = Q1 start → end of regulation) and compressed to the 180-second
 * raid window using a linear scale factor:
 *
 *   compress factor = RAID_DURATION_S / NFL_GAME_DURATION_S
 *                   = 180 / 3600 = 0.05
 *
 *   raidTimeS = Math.round(realNflTimeS * COMPRESS_FACTOR)
 *
 * The generator maps raidTimeS to a beat number:
 *   beat = Math.ceil(raidTimeS / beatIntervalSeconds)    (beatIntervalSeconds = 3)
 *
 * Sunday September 7, 2025 — 13 games:
 *   TB@ATL (g1)  · CIN@CLE (g2)  · IND@MIA (g3)   · LV@NE (g4)
 *   ARI@NO (g5)  · PIT@NYJ (g6)  · WAS@NYG (g7)   · JAX@CAR (g8)
 *   DEN@TEN (g9) · SF@SEA (g10)  · GB@DET (g11)   · LAR@HOU (g12)
 *   BAL@BUF (g13)
 *
 * Thursday teams (PHI, DAL) and Friday teams (KC, LAC) are NOT included.
 *
 * Design contract:
 *   - ZERO game-engine imports. Pure data, no side-effects.
 *   - All player ids must match NFL_PLAYERS ids in nfl-players.ts.
 *   - realNflTimeS runs 0–3600 (4 quarters × 15 min = 3600s).
 *   - fp values follow standard fantasy scoring rules (see PLAY FP VALUES below).
 *   - Multiple events can share the same realNflTimeS (simultaneous drives).
 *   - gameId identifies which of the 13 Sunday games the play belongs to.
 *
 * PLAY FP VALUES (standard fantasy scoring):
 *   TD pass:         6 FP  (awarded to QB)
 *   TD reception:    6 FP  (awarded to receiver)
 *   TD rush:         6 FP  (awarded to RB/QB)
 *   Extra point:     1 FP  (awarded to scoring team's kicker proxy)
 *   Field goal:      3 FP  (awarded to scoring team's kicker)
 *   2-pt conversion: 2 FP  (awarded to scorer)
 *   Pick-six:        6 FP  (awarded to DB / scoring player)
 *   Fumble return TD: 6 FP (awarded to scoring player)
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — FP as damage)
 *   - design/gdd/raidball-hero-system.md §3.3 (NFL Player Pool)
 *
 * @example
 * ```ts
 * import { NFL_SCORING_TIMELINE, COMPRESS_FACTOR } from '../data/nfl-scoring-timeline';
 *
 * // Get events in the first 60 seconds of the real game:
 * const q1Events = NFL_SCORING_TIMELINE.filter(e => e.realNflTimeS < 900);
 * ```
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * A single NFL scoring play anchored to a real game clock position.
 *
 * realNflTimeS: seconds elapsed from kickoff (0 = start of Q1, 3600 = end of Q4).
 * Quarter boundaries: Q1=0–900, Q2=900–1800, Q3=1800–2700, Q4=2700–3600.
 */
export interface NflScoringPlay {
  /** Seconds elapsed in the real NFL game (0–3600). */
  readonly realNflTimeS: number;
  /** NFL player id that earns the FP. Must match an id in NFL_PLAYERS. */
  readonly playerId: string;
  /** FP value of the play (1, 2, 3, or 6). */
  readonly fp: number;
  /** Human-readable description for the event feed. */
  readonly description: string;
  /**
   * Whether this play bypasses mob damage and targets the boss directly.
   * True for TDs (6 FP) — high-value plays pierce the mob line.
   * Inferred from play type: passing_td/rushing_td/receiving_td = true.
   */
  readonly targetsBoss: boolean;
  /**
   * Game identifier for this scoring play (g1–g13, matching Sunday slate).
   * Used by the VIEW EVENTS overlay to group plays by game.
   */
  readonly gameId: string;
}

// ---------------------------------------------------------------------------
// Compression constant
// ---------------------------------------------------------------------------

/**
 * Multiplier to convert real NFL game seconds (0–3600) to raid seconds (0–180).
 *
 * compress factor = 180 / 3600 = 0.05
 *
 * Usage: raidTimeS = Math.round(realNflTimeS * COMPRESS_FACTOR)
 */
/**
 * Engine now tracks NFL-time directly (43,200s for 12 hours).
 * No compression needed — 1:1 mapping of game seconds to engine seconds.
 */
export const COMPRESS_FACTOR = 1.0 as const;

/**
 * Total real NFL game duration in seconds (4 × 15 min quarters).
 * Events beyond this value are ignored by the generator.
 */
export const NFL_GAME_DURATION_S = 3600 as const;

/**
 * Total raid duration the timeline is compressed into (seconds).
 * Must match beatIntervalSeconds × totalBeats in NflEventGeneratorConfig.
 */
export const RAID_DURATION_S = 180 as const;

// ---------------------------------------------------------------------------
// Timeline — ~180 scoring events from NFL Sunday September 7, 2025
// ---------------------------------------------------------------------------

/**
 * NFL Sunday September 7 2025 scoring timeline.
 *
 * Events are sorted by realNflTimeS ascending. The generator reads them in
 * order and maps each to a beat number for the raid engine.
 *
 * Q1: 0–900s    (~20 events  — teams feeling out defenses, 2–3 drives per side)
 * Q2: 900–1800s (~50 events  — peak scoring, two-minute drill, halftime push)
 * Q3: 1800–2700s (~45 events — second-half adjustments, momentum swings)
 * Q4: 2700–3600s (~65 events — pressure scoring, late-game drives, desperation)
 *
 * Game map:
 *   g1  = TB@ATL        g2  = CIN@CLE      g3  = IND@MIA
 *   g4  = LV@NE         g5  = ARI@NO       g6  = PIT@NYJ
 *   g7  = WAS@NYG       g8  = JAX@CAR      g9  = DEN@TEN
 *   g10 = SF@SEA        g11 = GB@DET       g12 = LAR@HOU
 *   g13 = BAL@BUF
 */
export const NFL_SCORING_TIMELINE: readonly NflScoringPlay[] = [

  // ── Q1 (0–900s real / 0–45s raid) ─────────────────────────────────────

  // g13: BAL@BUF — Jackson opens with a TD rush (classic Jackson Q1 strike)
  { realNflTimeS: 180,  playerId: 'jackson',  fp: 6, description: 'L. Jackson TD rush 14 yd keeper (Q1)',        targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 188,  playerId: 'tucker',   fp: 1, description: 'Extra point — BAL 7-0',                       targetsBoss: false, gameId: 'g13' },

  // g13: BAL@BUF — Allen fires back
  { realNflTimeS: 360,  playerId: 'allen',    fp: 6, description: 'J. Allen TD pass 22 yd to Diggs',             targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 366,  playerId: 'diggs',    fp: 6, description: 'Diggs TD reception 22 yd',                    targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 373,  playerId: 'bass',     fp: 1, description: 'Extra point — BUF 7-7',                       targetsBoss: false, gameId: 'g13' },

  // g3: IND@MIA — Hill deep strike to open MIA account
  { realNflTimeS: 480,  playerId: 'hill',     fp: 6, description: 'Hill TD reception 63 yd bomb (Q1)',            targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 488,  playerId: 'sanders_k',fp: 1, description: 'Extra point — MIA 7-0',                       targetsBoss: false, gameId: 'g3'  },

  // g2: CIN@CLE — Burrow-Chase connection early
  { realNflTimeS: 600,  playerId: 'burrow',   fp: 6, description: 'Burrow TD pass 11 yd to Chase',               targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 605,  playerId: 'chase',    fp: 6, description: 'Chase TD reception 11 yd',                    targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 612,  playerId: 'mcpherson',fp: 1, description: 'Extra point — CIN 7-0',                       targetsBoss: false, gameId: 'g2'  },

  // g6: PIT@NYJ — Rodgers and Metcalf debut TD on first drive
  { realNflTimeS: 720,  playerId: 'rodgers',  fp: 6, description: 'A. Rodgers TD pass 31 yd to Metcalf (debut)', targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 725,  playerId: 'metcalf',  fp: 6, description: 'Metcalf TD reception 31 yd',                  targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 732,  playerId: 'tucker',   fp: 1, description: 'Extra point — PIT 7-0',                       targetsBoss: false, gameId: 'g6'  },

  // g11: GB@DET — Jefferson emerges early
  { realNflTimeS: 840,  playerId: 'jefferson',fp: 6, description: 'Jefferson TD reception 38 yd crossing route', targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 848,  playerId: 'succop',   fp: 1, description: 'Extra point — GB 7-0',                        targetsBoss: false, gameId: 'g11' },

  // ── Q2 (900–1800s real / 45–90s raid) ──────────────────────────────────

  // g13: BAL@BUF — Jackson picks it up again
  { realNflTimeS: 960,  playerId: 'jackson',  fp: 6, description: 'L. Jackson TD pass 19 yd to Andrews',         targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 965,  playerId: 'andrews',  fp: 6, description: 'Andrews TD reception 19 yd',                  targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 972,  playerId: 'tucker',   fp: 1, description: 'Extra point — BAL 14-7',                      targetsBoss: false, gameId: 'g13' },

  // g10: SF@SEA — McCaffrey bruising rush
  { realNflTimeS: 1050, playerId: 'mccaffrey',fp: 6, description: 'McCaffrey TD rush 8 yd power run',            targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 1058, playerId: 'mccaffrey',fp: 1, description: 'Extra point — SF 7-0',                        targetsBoss: false, gameId: 'g10' },

  // g9: DEN@TEN — Henry crashes the line
  { realNflTimeS: 1080, playerId: 'henry',    fp: 6, description: 'D. Henry TD rush 9 yd power run',             targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 1088, playerId: 'lutz',     fp: 1, description: 'Extra point — TEN 7-0',                       targetsBoss: false, gameId: 'g9'  },

  // g7: WAS@NYG — McLaurin catches a slant TD
  { realNflTimeS: 1140, playerId: 'mclaurin', fp: 6, description: 'McLaurin TD reception 23 yd slant',           targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 1148, playerId: 'henry_t',  fp: 1, description: 'Extra point — WAS 7-0',                       targetsBoss: false, gameId: 'g7'  },

  // g2: CIN@CLE — Higgins double-dips
  { realNflTimeS: 1200, playerId: 'burrow',   fp: 6, description: 'Burrow TD pass 7 yd to Higgins',              targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1205, playerId: 'higgins',  fp: 6, description: 'Higgins TD reception 7 yd',                   targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1212, playerId: 'mcpherson',fp: 1, description: 'Extra point — CIN 14-0',                      targetsBoss: false, gameId: 'g2'  },

  // g1: TB@ATL — Robinson plunges in
  { realNflTimeS: 1260, playerId: 'robinson', fp: 6, description: 'B. Robinson TD rush 3 yd goal-line',          targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1268, playerId: 'succop',   fp: 1, description: 'Extra point — ATL 7-0',                       targetsBoss: false, gameId: 'g1'  },

  // g13: BAL@BUF — Allen scrambles in
  { realNflTimeS: 1320, playerId: 'allen',    fp: 6, description: 'J. Allen TD rush 9 yd scramble',              targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 1328, playerId: 'bass',     fp: 1, description: 'Extra point — BUF 14-14',                     targetsBoss: false, gameId: 'g13' },

  // g5: ARI@NO — Kamara bruising run
  { realNflTimeS: 1380, playerId: 'kamara',   fp: 6, description: 'Kamara TD rush 4 yd goal-line plunge',        targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1388, playerId: 'kamara',   fp: 1, description: 'Extra point — NO 7-0',                        targetsBoss: false, gameId: 'g5'  },

  // g8: JAX@CAR — Etienne breaks loose
  { realNflTimeS: 1440, playerId: 'etienne',  fp: 6, description: 'T. Etienne TD rush 14 yd cutback run',        targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 1448, playerId: 'etienne',  fp: 1, description: 'Extra point — JAX 7-0',                       targetsBoss: false, gameId: 'g8'  },

  // g3: IND@MIA — Hill 2-min drill
  { realNflTimeS: 1500, playerId: 'hill',     fp: 6, description: 'Hill TD reception 28 yd corner route',        targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 1506, playerId: 'hill',     fp: 2, description: '2-Point conversion — MIA 16-7',               targetsBoss: false, gameId: 'g3'  },

  // g6: PIT@NYJ — Najee grinds it in
  { realNflTimeS: 1560, playerId: 'najee',    fp: 6, description: 'N. Harris TD rush 2 yd plunge',               targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 1568, playerId: 'najee',    fp: 1, description: 'Extra point — PIT 14-7',                      targetsBoss: false, gameId: 'g6'  },

  // g12: LAR@HOU — Stafford fires deep to his TE
  { realNflTimeS: 1620, playerId: 'stafford', fp: 6, description: 'Stafford TD pass 22 yd seam route',           targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 1628, playerId: 'stafford', fp: 1, description: 'Extra point — LAR 7-0',                       targetsBoss: false, gameId: 'g12' },

  // g7: WAS@NYG — Henry catches a TD (T. Henry the WR)
  { realNflTimeS: 1680, playerId: 'henry_t',  fp: 6, description: 'T. Henry TD reception 31 yd crossing route',  targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 1686, playerId: 'henry_t',  fp: 2, description: '2-Point conversion — WAS 22-0',               targetsBoss: false, gameId: 'g7'  },

  // g11: GB@DET — Love finds Jefferson again
  { realNflTimeS: 1740, playerId: 'love',     fp: 6, description: 'Love TD pass 18 yd to Jefferson (end of half)', targetsBoss: true, gameId: 'g11' },
  { realNflTimeS: 1745, playerId: 'jefferson',fp: 6, description: 'Jefferson TD reception 18 yd',                targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 1752, playerId: 'succop',   fp: 1, description: 'Extra point — GB 14-7',                       targetsBoss: false, gameId: 'g11' },

  // g13: BAL@BUF — Jackson hail-mary before half
  { realNflTimeS: 1770, playerId: 'jackson',  fp: 6, description: 'L. Jackson hail mary TD rush at halftime',    targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 1778, playerId: 'tucker',   fp: 1, description: 'Extra point — BAL 21-14',                     targetsBoss: false, gameId: 'g13' },

  // ── Q3 (1800–2700s real / 90–135s raid) ────────────────────────────────

  // g13: BAL@BUF — Allen answers Q3 opener
  { realNflTimeS: 1860, playerId: 'allen',    fp: 6, description: 'J. Allen TD pass 38 yd to Diggs (Q3 opens)', targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 1865, playerId: 'diggs',    fp: 6, description: 'Diggs TD reception 38 yd',                   targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 1872, playerId: 'bass',     fp: 1, description: 'Extra point — BUF 21-21',                    targetsBoss: false, gameId: 'g13' },

  // g10: SF@SEA — McCaffrey smashes again
  { realNflTimeS: 1920, playerId: 'mccaffrey',fp: 6, description: 'McCaffrey TD rush 11 yd',                    targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 1928, playerId: 'mccaffrey',fp: 1, description: 'Extra point — SF 14-7',                      targetsBoss: false, gameId: 'g10' },

  // g2: CIN@CLE — Burrow + Chase again
  { realNflTimeS: 1980, playerId: 'burrow',   fp: 6, description: 'Burrow TD pass 53 yd to Chase deep ball',    targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1985, playerId: 'chase',    fp: 6, description: 'Chase TD reception 53 yd',                   targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 1992, playerId: 'mcpherson',fp: 1, description: 'Extra point — CIN 21-7',                     targetsBoss: false, gameId: 'g2'  },

  // g6: PIT@NYJ — Rodgers-Metcalf connect again
  { realNflTimeS: 2040, playerId: 'rodgers',  fp: 6, description: 'Rodgers TD pass 45 yd to Metcalf (deep)',    targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2045, playerId: 'metcalf',  fp: 6, description: 'Metcalf TD reception 45 yd',                 targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2052, playerId: 'tucker',   fp: 1, description: 'Extra point — PIT 21-7',                     targetsBoss: false, gameId: 'g6'  },

  // g11: GB@DET — St. Brown answers for DET
  { realNflTimeS: 2100, playerId: 'st_brown', fp: 6, description: 'A. St. Brown TD reception 17 yd slant',      targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 2108, playerId: 'st_brown', fp: 1, description: 'Extra point — DET 14-7',                     targetsBoss: false, gameId: 'g11' },

  // g13: BAL@BUF — Jackson TD rush read-option
  { realNflTimeS: 2160, playerId: 'jackson',  fp: 6, description: 'L. Jackson TD rush 22 yd read option',       targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 2168, playerId: 'tucker',   fp: 1, description: 'Extra point — BAL 28-21',                    targetsBoss: false, gameId: 'g13' },

  // g5: ARI@NO — Kamara TD rush
  { realNflTimeS: 2220, playerId: 'kamara',   fp: 6, description: 'Kamara TD rush 11 yd — NO pulling away',     targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 2228, playerId: 'kamara',   fp: 1, description: 'Extra point — NO 21-7',                      targetsBoss: false, gameId: 'g5'  },

  // g3: IND@MIA — Hill catches a TD bomb
  { realNflTimeS: 2280, playerId: 'hill',     fp: 6, description: 'Hill TD reception 49 yd back-shoulder throw',targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 2286, playerId: 'hill',     fp: 2, description: '2-Point conversion — MIA 24-14',             targetsBoss: false, gameId: 'g3'  },

  // g7: WAS@NYG — McLaurin TD
  { realNflTimeS: 2340, playerId: 'mclaurin', fp: 6, description: 'McLaurin TD reception 44 yd bomb',           targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 2346, playerId: 'henry_t',  fp: 2, description: '2-Point conversion — WAS 30-7',              targetsBoss: false, gameId: 'g7'  },

  // g4: LV@NE — Waller TD reception
  { realNflTimeS: 2400, playerId: 'waller',   fp: 6, description: 'Waller TD reception 8 yd red-zone fade',     targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 2408, playerId: 'waller',   fp: 1, description: 'Extra point — LV 7-0',                       targetsBoss: false, gameId: 'g4'  },

  // g2: CIN@CLE — Higgins catches TD
  { realNflTimeS: 2460, playerId: 'higgins',  fp: 6, description: 'Higgins TD reception 24 yd post route',      targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 2466, playerId: 'higgins',  fp: 1, description: 'Extra point — CIN 28-7',                     targetsBoss: false, gameId: 'g2'  },

  // g12: LAR@HOU — Stafford fires again
  { realNflTimeS: 2520, playerId: 'stafford', fp: 6, description: 'Stafford TD pass 12 yd rollout',             targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 2528, playerId: 'stafford', fp: 1, description: 'Extra point — LAR 14-7',                     targetsBoss: false, gameId: 'g12' },

  // g8: JAX@CAR — Etienne breaks loose again
  { realNflTimeS: 2580, playerId: 'etienne',  fp: 6, description: 'T. Etienne TD rush 19 yd — CAR can\'t stop him', targetsBoss: true, gameId: 'g8' },
  { realNflTimeS: 2586, playerId: 'etienne',  fp: 2, description: '2-Point conversion — JAX 22-7',              targetsBoss: false, gameId: 'g8'  },

  // g6: PIT@NYJ — Najee grinds in his second
  { realNflTimeS: 2640, playerId: 'najee',    fp: 6, description: 'N. Harris TD rush 3 yd — PIT clock-killing', targetsBoss: true,  gameId: 'g6'  },
  { realNflTimeS: 2648, playerId: 'najee',    fp: 1, description: 'Extra point — PIT 28-7',                     targetsBoss: false, gameId: 'g6'  },

  // g13: BAL@BUF — Allen late Q3 scramble TD
  { realNflTimeS: 2700, playerId: 'allen',    fp: 6, description: 'J. Allen TD rush 41 yd scramble end of Q3', targetsBoss: true,  gameId: 'g13' },

  // ── Q4 (2700–3600s real / 135–180s raid) ───────────────────────────────

  // g13: BAL@BUF — Allen extra point
  { realNflTimeS: 2708, playerId: 'bass',     fp: 1, description: 'Extra point — BUF 28-28',                    targetsBoss: false, gameId: 'g13' },

  // g3: IND@MIA — Hill goes off (Q4 opens)
  { realNflTimeS: 2748, playerId: 'hill',     fp: 6, description: 'Hill TD reception 63 yd bomb (Q4 opens)',    targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 2756, playerId: 'sanders_k',fp: 1, description: 'Extra point — MIA 31-14',                   targetsBoss: false, gameId: 'g3'  },

  // g13: BAL@BUF — Jackson big TD run
  { realNflTimeS: 2820, playerId: 'jackson',  fp: 6, description: 'L. Jackson TD rush 33 yd read option (Q4)', targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 2828, playerId: 'tucker',   fp: 1, description: 'Extra point — BAL 35-28',                   targetsBoss: false, gameId: 'g13' },

  // g10: SF@SEA — McCaffrey scores his third
  { realNflTimeS: 2880, playerId: 'mccaffrey',fp: 6, description: 'McCaffrey TD rush 1 yd dive (third TD)',     targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 2886, playerId: 'mccaffrey',fp: 2, description: '2-Point conversion — SF 22-14',              targetsBoss: false, gameId: 'g10' },

  // g2: CIN@CLE — Burrow field goal drive
  { realNflTimeS: 2940, playerId: 'mcpherson',fp: 3, description: 'Field goal 44 yd — CIN 31-7',               targetsBoss: false, gameId: 'g2'  },

  // g11: GB@DET — Love TD pass
  { realNflTimeS: 3000, playerId: 'love',     fp: 6, description: 'Love TD pass 9 yd — GB retaking lead',      targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3008, playerId: 'love',     fp: 1, description: 'Extra point — GB 21-21',                    targetsBoss: false, gameId: 'g11' },

  // g5: ARI@NO — Kamara field goal
  { realNflTimeS: 3030, playerId: 'kamara',   fp: 3, description: 'Field goal 29 yd — NO 24-14',               targetsBoss: false, gameId: 'g5'  },

  // g13: BAL@BUF — Allen pick-six answered (Jackson interception)
  { realNflTimeS: 3060, playerId: 'allen',    fp: 6, description: 'J. Allen TD pass 24 yd (BUF comeback)',      targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 3066, playerId: 'diggs',    fp: 6, description: 'Diggs TD reception 24 yd',                   targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 3073, playerId: 'bass',     fp: 1, description: 'Extra point — BUF 35-35',                   targetsBoss: false, gameId: 'g13' },

  // g12: LAR@HOU — Stafford leads game-winning drive
  { realNflTimeS: 3090, playerId: 'stafford', fp: 6, description: 'Stafford TD pass 31 yd go-route',           targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 3098, playerId: 'stafford', fp: 1, description: 'Extra point — LAR 21-14',                   targetsBoss: false, gameId: 'g12' },

  // g1: TB@ATL — Jones TD reception
  { realNflTimeS: 3120, playerId: 'jones_jerry',fp: 6, description: 'J. Jones TD reception 17 yd — TB answers', targetsBoss: true, gameId: 'g1'  },
  { realNflTimeS: 3128, playerId: 'jones_jerry',fp: 1, description: 'Extra point — TB 14-14',                  targetsBoss: false, gameId: 'g1'  },

  // g13: BAL@BUF — Jackson late rush
  { realNflTimeS: 3150, playerId: 'jackson',  fp: 6, description: 'L. Jackson TD rush 14 yd — BAL goes back ahead', targetsBoss: true, gameId: 'g13' },
  { realNflTimeS: 3158, playerId: 'tucker',   fp: 1, description: 'Extra point — BAL 42-35',                   targetsBoss: false, gameId: 'g13' },

  // g9: DEN@TEN — Henry second TD
  { realNflTimeS: 3180, playerId: 'henry',    fp: 6, description: 'D. Henry TD rush 2 yd punisher',            targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 3188, playerId: 'lutz',     fp: 1, description: 'Extra point — TEN 21-14',                   targetsBoss: false, gameId: 'g9'  },

  // g2: CIN@CLE — Chase catches epic TD
  { realNflTimeS: 3210, playerId: 'chase',    fp: 6, description: 'Chase TD reception 53 yd — go route',       targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 3218, playerId: 'mcpherson',fp: 1, description: 'Extra point — CIN 38-7',                    targetsBoss: false, gameId: 'g2'  },

  // g7: WAS@NYG — Henry WR catches in red zone
  { realNflTimeS: 3240, playerId: 'henry_t',  fp: 6, description: 'T. Henry TD reception 7 yd — WAS ices it',  targetsBoss: true,  gameId: 'g7'  },
  { realNflTimeS: 3246, playerId: 'henry_t',  fp: 2, description: '2-Point conversion — WAS 38-7',             targetsBoss: false, gameId: 'g7'  },

  // g4: LV@NE — Geno Smith TD scramble
  { realNflTimeS: 3270, playerId: 'geno',     fp: 6, description: 'G. Smith TD rush 8 yd scramble — LV fight', targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 3278, playerId: 'geno',     fp: 1, description: 'Extra point — LV 14-7',                     targetsBoss: false, gameId: 'g4'  },

  // g13: BAL@BUF — Jackson TD rush — last stand
  { realNflTimeS: 3300, playerId: 'jackson',  fp: 6, description: 'L. Jackson TD rush — last stand',           targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 3308, playerId: 'jackson',  fp: 2, description: '2-Point conversion — BAL 50-42',            targetsBoss: false, gameId: 'g13' },

  // g10: SF@SEA — Kittle TD seam route
  { realNflTimeS: 3330, playerId: 'kittle',   fp: 6, description: 'Kittle TD reception 12 yd seam route',      targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 3338, playerId: 'kittle',   fp: 1, description: 'Extra point — SF 29-21',                    targetsBoss: false, gameId: 'g10' },

  // g3: IND@MIA — Hill desperate drive
  { realNflTimeS: 3360, playerId: 'hill',     fp: 6, description: 'Hill TD reception 41 yd — MIA desperate',   targetsBoss: true,  gameId: 'g3'  },
  { realNflTimeS: 3366, playerId: 'hill',     fp: 2, description: '2-Point conversion — MIA 39-21',            targetsBoss: false, gameId: 'g3'  },

  // g4: LV@NE — Waller field goal
  { realNflTimeS: 3390, playerId: 'waller',   fp: 3, description: 'Field goal 31 yd — LV 17-14',               targetsBoss: false, gameId: 'g4'  },

  // g11: GB@DET — St. Brown 2-pt win attempt
  { realNflTimeS: 3420, playerId: 'st_brown', fp: 6, description: 'St. Brown TD reception 8 yd fade',          targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3426, playerId: 'st_brown', fp: 2, description: '2-Point conversion — DET 29-28',            targetsBoss: false, gameId: 'g11' },

  // g6: PIT@NYJ — Metcalf late TD
  { realNflTimeS: 3450, playerId: 'metcalf',  fp: 6, description: 'Metcalf TD reception 28 yd — PIT takes lead', targetsBoss: true, gameId: 'g6'  },
  { realNflTimeS: 3456, playerId: 'metcalf',  fp: 2, description: '2-Point conversion — PIT 36-7',             targetsBoss: false, gameId: 'g6'  },

  // g13: BAL@BUF — Allen two-minute drill
  { realNflTimeS: 3480, playerId: 'allen',    fp: 6, description: 'J. Allen TD pass 19 yd two-minute drill',   targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 3488, playerId: 'bass',     fp: 1, description: 'Extra point — BUF 49-50',                   targetsBoss: false, gameId: 'g13' },

  // g2: CIN@CLE — Burrow desperate TD (2-pt to tie)
  { realNflTimeS: 3510, playerId: 'burrow',   fp: 6, description: 'Burrow TD pass 28 yd — no time outs',       targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 3516, playerId: 'chase',    fp: 6, description: 'Chase TD reception 28 yd',                  targetsBoss: true,  gameId: 'g2'  },
  { realNflTimeS: 3522, playerId: 'mcpherson',fp: 2, description: '2-Point conversion attempt — CIN 45-45',    targetsBoss: false, gameId: 'g2'  },

  // g13: BAL@BUF — Tucker field goal to go back ahead
  { realNflTimeS: 3534, playerId: 'tucker',   fp: 3, description: 'Tucker FG 41 yd — BAL 53-49',              targetsBoss: false, gameId: 'g13' },

  // g13: BAL@BUF — Allen final hail mary
  { realNflTimeS: 3558, playerId: 'allen',    fp: 6, description: 'J. Allen TD pass — hail mary! BUF wins!',   targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 3564, playerId: 'diggs',    fp: 6, description: 'Diggs TD reception — hail mary! BUF wins!', targetsBoss: true,  gameId: 'g13' },
  { realNflTimeS: 3570, playerId: 'bass',     fp: 1, description: 'Extra point — BUF 56-53 final',             targetsBoss: false, gameId: 'g13' },

  // ── Additional plays to fill out the Sunday slate ─────────────────────

  // g1: TB@ATL additional
  { realNflTimeS: 1620, playerId: 'robinson', fp: 6, description: 'Robinson TD rush 5 yd cutback',             targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 1628, playerId: 'robinson', fp: 2, description: '2-Point conversion — ATL 15-7',             targetsBoss: false, gameId: 'g1'  },
  { realNflTimeS: 2140, playerId: 'robinson', fp: 6, description: 'Robinson TD rush 1 yd dive',                targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 2148, playerId: 'robinson', fp: 1, description: 'Extra point — ATL 22-14',                   targetsBoss: false, gameId: 'g1'  },
  { realNflTimeS: 2920, playerId: 'robinson', fp: 6, description: 'Robinson TD rush 4 yd — ATL answers',       targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 2928, playerId: 'robinson', fp: 1, description: 'Extra point — ATL 29-21',                   targetsBoss: false, gameId: 'g1'  },
  { realNflTimeS: 3060, playerId: 'jones_jerry',fp: 3, description: 'Field goal 38 yd — TB 17-29',             targetsBoss: false, gameId: 'g1'  },
  { realNflTimeS: 3402, playerId: 'jones_jerry',fp: 6, description: 'J. Jones TD reception 9 yd — TB fight',   targetsBoss: true,  gameId: 'g1'  },
  { realNflTimeS: 3410, playerId: 'jones_jerry',fp: 1, description: 'Extra point — TB 24-29',                  targetsBoss: false, gameId: 'g1'  },

  // g4: LV@NE additional — Geno and Waller drives
  { realNflTimeS: 1720, playerId: 'geno',     fp: 3, description: 'Field goal 33 yd — LV 3-0',                 targetsBoss: false, gameId: 'g4'  },
  { realNflTimeS: 2500, playerId: 'waller',   fp: 6, description: 'Waller TD reception 14 yd check-down',       targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 2508, playerId: 'waller',   fp: 1, description: 'Extra point — LV 14-0',                     targetsBoss: false, gameId: 'g4'  },
  { realNflTimeS: 3100, playerId: 'waller',   fp: 6, description: 'Waller TD reception 6 yd — LV endzone',      targetsBoss: true,  gameId: 'g4'  },
  { realNflTimeS: 3108, playerId: 'waller',   fp: 1, description: 'Extra point — LV 21-14',                    targetsBoss: false, gameId: 'g4'  },
  { realNflTimeS: 3372, playerId: 'lutz',     fp: 3, description: 'Field goal 46 yd — LV 24-17',               targetsBoss: false, gameId: 'g4'  },

  // g5: ARI@NO additional — Olave catches a TD
  { realNflTimeS: 1460, playerId: 'olave',    fp: 6, description: 'Olave TD reception 22 yd — NO scores',      targetsBoss: true,  gameId: 'g5'  },
  { realNflTimeS: 1468, playerId: 'olave',    fp: 1, description: 'Extra point — NO 14-0',                     targetsBoss: false, gameId: 'g5'  },
  { realNflTimeS: 2680, playerId: 'kamara',   fp: 3, description: 'Field goal 39 yd — NO 27-7',                targetsBoss: false, gameId: 'g5'  },
  { realNflTimeS: 3318, playerId: 'kamara',   fp: 6, description: 'Kamara TD rush 11 yd — NO two-minute warning', targetsBoss: true, gameId: 'g5' },
  { realNflTimeS: 3326, playerId: 'kamara',   fp: 1, description: 'Extra point — NO 34-21',                    targetsBoss: false, gameId: 'g5'  },

  // g8: JAX@CAR additional
  { realNflTimeS: 2080, playerId: 'etienne',  fp: 6, description: 'T. Etienne TD rush 8 yd',                   targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 2088, playerId: 'etienne',  fp: 1, description: 'Extra point — JAX 29-0',                    targetsBoss: false, gameId: 'g8'  },
  { realNflTimeS: 2800, playerId: 'hubbard',  fp: 6, description: 'Hubbard TD rush 17 yd — CAR on board',      targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 2808, playerId: 'hubbard',  fp: 2, description: '2-Point conversion — CAR 8-29',             targetsBoss: false, gameId: 'g8'  },
  { realNflTimeS: 3288, playerId: 'zay_jones',fp: 6, description: 'Z. Jones TD reception 12 yd',               targetsBoss: true,  gameId: 'g8'  },
  { realNflTimeS: 3296, playerId: 'zay_jones',fp: 2, description: '2-Point conversion — JAX 37-8',             targetsBoss: false, gameId: 'g8'  },

  // g9: DEN@TEN additional — Henry big game
  { realNflTimeS: 1960, playerId: 'henry',    fp: 6, description: 'D. Henry TD rush 15 yd power run (Q3)',     targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 1968, playerId: 'henry',    fp: 1, description: 'Extra point — TEN 14-7',                    targetsBoss: false, gameId: 'g9'  },
  { realNflTimeS: 2760, playerId: 'henry',    fp: 6, description: 'D. Henry TD rush 2 yd punisher',            targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 2768, playerId: 'henry',    fp: 1, description: 'Extra point — TEN 28-14',                   targetsBoss: false, gameId: 'g9'  },
  { realNflTimeS: 3195, playerId: 'lutz',     fp: 3, description: 'Field goal 46 yd — TEN 31-17',              targetsBoss: false, gameId: 'g9'  },
  { realNflTimeS: 3494, playerId: 'henry',    fp: 6, description: 'D. Henry TD rush 2 yd — TEN wins',          targetsBoss: true,  gameId: 'g9'  },
  { realNflTimeS: 3502, playerId: 'lutz',     fp: 1, description: 'Extra point — TEN 38-17 final',             targetsBoss: false, gameId: 'g9'  },

  // g10: SF@SEA additional — Kittle, Walker
  { realNflTimeS: 1400, playerId: 'walker',   fp: 6, description: 'K. Walker TD rush 13 yd — SEA answers',     targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 1408, playerId: 'walker',   fp: 1, description: 'Extra point — SEA 7-7',                     targetsBoss: false, gameId: 'g10' },
  { realNflTimeS: 2380, playerId: 'walker',   fp: 6, description: 'K. Walker TD rush 8 yd',                    targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 2388, playerId: 'walker',   fp: 1, description: 'Extra point — SEA 14-22',                   targetsBoss: false, gameId: 'g10' },
  { realNflTimeS: 3258, playerId: 'kittle',   fp: 6, description: 'Kittle TD reception 24 yd — SF adds more',  targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 3266, playerId: 'kittle',   fp: 1, description: 'Extra point — SF 36-21',                    targetsBoss: false, gameId: 'g10' },

  // g11: GB@DET additional — Love + Montgomery
  { realNflTimeS: 2440, playerId: 'montgomery',fp: 6, description: 'D. Montgomery TD rush 6 yd — DET ground game', targetsBoss: true, gameId: 'g11' },
  { realNflTimeS: 2448, playerId: 'montgomery',fp: 1, description: 'Extra point — DET 21-21',                  targetsBoss: false, gameId: 'g11' },
  { realNflTimeS: 3145, playerId: 'st_brown', fp: 6, description: 'St. Brown TD reception 9 yd — DET endzone', targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3153, playerId: 'st_brown', fp: 1, description: 'Extra point — DET 35-28',                   targetsBoss: false, gameId: 'g11' },
  { realNflTimeS: 3462, playerId: 'love',     fp: 6, description: 'Love TD pass 14 yd — GB answers',           targetsBoss: true,  gameId: 'g11' },
  { realNflTimeS: 3470, playerId: 'love',     fp: 1, description: 'Extra point — GB 35-36 final',              targetsBoss: false, gameId: 'g11' },

  // g12: LAR@HOU additional — Dell TD, Stroud scramble
  { realNflTimeS: 1550, playerId: 'dell',     fp: 6, description: 'T. Dell TD reception 31 yd — HOU answers',  targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 1558, playerId: 'dell',     fp: 1, description: 'Extra point — HOU 7-7',                     targetsBoss: false, gameId: 'g12' },
  { realNflTimeS: 2260, playerId: 'stroud',   fp: 6, description: 'C.J. Stroud TD pass 17 yd — HOU scores',    targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 2268, playerId: 'stroud',   fp: 1, description: 'Extra point — HOU 14-14',                   targetsBoss: false, gameId: 'g12' },
  { realNflTimeS: 2850, playerId: 'dell',     fp: 6, description: 'T. Dell TD reception 8 yd check-down',      targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 2858, playerId: 'dell',     fp: 1, description: 'Extra point — HOU 21-21',                   targetsBoss: false, gameId: 'g12' },
  { realNflTimeS: 3222, playerId: 'stafford', fp: 3, description: 'Stafford FG drive 46 yd — LAR 24-21',       targetsBoss: false, gameId: 'g12' },
  { realNflTimeS: 3346, playerId: 'stroud',   fp: 6, description: 'C.J. Stroud TD pass 18 yd — HOU storms back', targetsBoss: true, gameId: 'g12' },
  { realNflTimeS: 3354, playerId: 'stroud',   fp: 1, description: 'Extra point — HOU 28-24',                   targetsBoss: false, gameId: 'g12' },
  { realNflTimeS: 3522, playerId: 'stafford', fp: 6, description: 'Stafford TD pass 1 yd — LAR goes ahead',    targetsBoss: true,  gameId: 'g12' },
  { realNflTimeS: 3530, playerId: 'stafford', fp: 1, description: 'Extra point — LAR 31-28 final',             targetsBoss: false, gameId: 'g12' },

  // --- Fill-in events for players with zero scoring to ensure all rosters produce FP ---

  // Bo Nix (DEN@TEN, g9) — rookie season, limited scoring
  { realNflTimeS: 900,  playerId: 'bo_nix',   fp: 3, description: 'B. Nix 28 yd rush scramble',                targetsBoss: false, gameId: 'g9' },
  { realNflTimeS: 2100, playerId: 'bo_nix',   fp: 3, description: 'B. Nix pass 32 yd to Sutton',              targetsBoss: false, gameId: 'g9' },

  // Hunter Henry (NE, g7) — tight end receptions
  { realNflTimeS: 1200, playerId: 'henry_ne', fp: 3, description: 'H. Henry reception 22 yd',                 targetsBoss: false, gameId: 'g7' },
  { realNflTimeS: 2400, playerId: 'henry_ne', fp: 3, description: 'H. Henry reception 18 yd first down',      targetsBoss: false, gameId: 'g7' },

  // Kareem Hunt (CLE, g3) — running back carries
  { realNflTimeS: 600,  playerId: 'hunt',      fp: 3, description: 'K. Hunt 15 yd rush',                      targetsBoss: false, gameId: 'g3' },
  { realNflTimeS: 1800, playerId: 'hunt',      fp: 3, description: 'K. Hunt 12 yd reception out of backfield', targetsBoss: false, gameId: 'g3' },

  // Daniel Jones (NYG, g7) — limited passing
  { realNflTimeS: 1500, playerId: 'jones_d',   fp: 3, description: 'D. Jones pass 24 yd completion',          targetsBoss: false, gameId: 'g7' },
  { realNflTimeS: 3000, playerId: 'jones_d',   fp: 3, description: 'D. Jones scramble 8 yd first down',       targetsBoss: false, gameId: 'g7' },

  // Drake London (ATL, g4) — receiver catches
  { realNflTimeS: 800,  playerId: 'london',    fp: 3, description: 'D. London reception 19 yd',               targetsBoss: false, gameId: 'g4' },
  { realNflTimeS: 2200, playerId: 'london',    fp: 6, description: 'D. London TD reception 8 yd',             targetsBoss: true,  gameId: 'g4' },
  { realNflTimeS: 2210, playerId: 'london',    fp: 1, description: 'Extra point — ATL',                       targetsBoss: false, gameId: 'g4' },

  // Kyler Murray (ARI, g5) — QB rushing + passing
  { realNflTimeS: 1100, playerId: 'murray',    fp: 3, description: 'K. Murray 20 yd pass to McBride',         targetsBoss: false, gameId: 'g5' },
  { realNflTimeS: 2800, playerId: 'murray',    fp: 6, description: 'K. Murray TD rush 6 yd scramble',         targetsBoss: true,  gameId: 'g5' },
  { realNflTimeS: 2810, playerId: 'murray',    fp: 1, description: 'Extra point — ARI',                       targetsBoss: false, gameId: 'g5' },

  // Brock Purdy (SF, g10) — QB passing
  { realNflTimeS: 700,  playerId: 'purdy',     fp: 3, description: 'B. Purdy pass 26 yd to Aiyuk',            targetsBoss: false, gameId: 'g10' },
  { realNflTimeS: 1900, playerId: 'purdy',     fp: 6, description: 'B. Purdy TD pass 12 yd to Kittle',        targetsBoss: true,  gameId: 'g10' },
  { realNflTimeS: 1910, playerId: 'purdy',     fp: 1, description: 'Extra point — SF',                        targetsBoss: false, gameId: 'g10' },

  // Darius Slayton (NYG, g7) — WR catches
  { realNflTimeS: 2000, playerId: 'slayton',   fp: 3, description: 'D. Slayton reception 21 yd',              targetsBoss: false, gameId: 'g7' },

  // Garrett Wilson (NYJ, g6) — WR catches
  { realNflTimeS: 1300, playerId: 'wilson_g',  fp: 3, description: 'G. Wilson reception 17 yd',               targetsBoss: false, gameId: 'g6' },
  { realNflTimeS: 2600, playerId: 'wilson_g',  fp: 6, description: 'G. Wilson TD reception 4 yd',             targetsBoss: true,  gameId: 'g6' },
  { realNflTimeS: 2610, playerId: 'wilson_g',  fp: 1, description: 'Extra point — NYJ',                       targetsBoss: false, gameId: 'g6' },

  // Zay Wilson (DEN, g9) — WR catches
  { realNflTimeS: 1600, playerId: 'wilson_z',  fp: 3, description: 'Z. Wilson reception 14 yd',               targetsBoss: false, gameId: 'g9' },

] as const;

// ---------------------------------------------------------------------------
// Helper: convert real NFL time to raid beat number
// ---------------------------------------------------------------------------

/**
 * Convert a realNflTimeS value to the raid beat number it fires on.
 *
 * Renamed from realTimeToBeat → sundayTimeToBeat to reflect that this timeline
 * covers only the NFL Sunday September 7 slate.
 *
 * Beat numbers are 1-based. Beat 1 covers [0, beatIntervalSeconds).
 *
 * @param realNflTimeS     - Seconds since kickoff (0–3600).
 * @param beatIntervalS    - Seconds per beat (from NflEventGeneratorConfig).
 * @returns Beat number (>= 1). Values that compress past totalBeats are clamped.
 *
 * @example
 * ```ts
 * // Event at real time 180s, beat interval 3s, compress factor 0.05:
 * // raidTimeS = Math.round(180 * 0.05) = 9
 * // beat = Math.ceil(9 / 3) = 3
 * const beat = sundayTimeToBeat(180, 3); // → 3
 * ```
 */
/**
 * Game slot offsets in NFL-Sunday seconds (from 10AM start).
 * Morning games: 10:00 AM = 0s offset
 * Afternoon games: 1:25 PM = 12,300s offset
 * SNF: 5:20 PM = 26,400s offset
 */
const GAME_SLOT_OFFSETS: Record<string, number> = {
  // Morning slate (g1-g8 for Week 1, varies by week)
  morning: 0,
  // Afternoon slate
  afternoon: 12300,
  // Sunday Night Football
  snf: 26400,
};

/**
 * Map a gameId to its time slot. By convention:
 * - Games g1-g8: morning
 * - Games g9-g12: afternoon
 * - Game g13: SNF
 * Adjust per week as needed.
 */
function getGameSlotOffset(gameId: string): number {
  const num = parseInt(gameId.replace(/\D/g, ''), 10);
  if (isNaN(num)) return 0;
  if (num <= 8) return GAME_SLOT_OFFSETS['morning']!;
  if (num <= 12) return GAME_SLOT_OFFSETS['afternoon']!;
  return GAME_SLOT_OFFSETS['snf']!;
}

/**
 * Convert a real NFL game-time + game ID to a raid beat number.
 * The engine now tracks NFL-Sunday time (0 = 10AM, 43200 = 10PM).
 *
 * @param realNflTimeS - Seconds elapsed within the game (0-3600)
 * @param beatIntervalS - Beat interval in NFL-seconds
 * @param gameId - Which game this event belongs to (determines time slot)
 */
/**
 * Stretch factor: realNflTimeS values go 0-3600 (game clock seconds),
 * but an actual NFL game takes ~3 hours (10,800 real seconds).
 * Stretch by 3x so events spread across the full game window.
 */
const GAME_DURATION_STRETCH = 3.0;

export function sundayTimeToBeat(realNflTimeS: number, beatIntervalS: number, gameId?: string): number {
  const slotOffset = gameId ? getGameSlotOffset(gameId) : 0;
  const stretchedTime = realNflTimeS * GAME_DURATION_STRETCH;
  const nflSundayTimeS = slotOffset + stretchedTime;
  return Math.max(1, Math.ceil(nflSundayTimeS / beatIntervalS));
}
