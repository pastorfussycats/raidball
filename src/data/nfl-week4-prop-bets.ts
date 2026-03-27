/**
 * @file nfl-week4-prop-bets.ts
 * RaidBall — Pre-game prop bets for NFL Week 4 (Sep 28 2025).
 *
 * All player ids must match NFL_WEEK4_PLAYERS ids in nfl-week4-players.ts.
 * actualResult and hit values are resolved from real game outcomes.
 *
 * Key outcomes used to resolve bets:
 *   Mahomes:    4 TD passes (KC 37-BAL 20)
 *   Stafford:   375 pass yds, 3 TDs (LAR 27-IND 20)
 *   Nacua:      170 rec yds, 2 TDs (alongside Stafford)
 *   Allen:      3 TD passes (BUF 31-NO 19)
 *   Love:       3 TDs (GB@DAL 40-40 TIE)
 *   Prescott:   3 TDs (GB@DAL 40-40 TIE)
 *   Maye:       2 TDs, 1 TD rush (NE 42-CAR 13)
 *   Stroud:     2 TDs (HOU 26-TEN 0 shutout)
 *   Lawrence:   3 TDs (JAX 26-SF 21 upset)
 *   Rodgers:    3 TDs (PIT 24-MIN 21 Dublin)
 *   Carlson:    key FG to tie at 40-40 (HISTORIC)
 *   Aubrey:     key FG in GB@DAL tie
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §4 (Meta Objectives / Prop Bets)
 *
 * @example
 * ```ts
 * import { NFL_WEEK4_PROP_BETS } from '../data/nfl-week4-prop-bets';
 * import { pickRandomPropBets } from '../data/prop-bet';
 *
 * const selected = pickRandomPropBets(NFL_WEEK4_PROP_BETS, 3);
 * ```
 */

import type { PropBet } from './prop-bet';

export const NFL_WEEK4_PROP_BETS: readonly PropBet[] = [

  // ── EASY ──────────────────────────────────────────────────────────────────
  {
    id: 'w4_mahomes_anytime_td',
    playerId: 'w4_mahomes',
    title: 'Mahomes Scores a TD',
    description: 'Patrick Mahomes throws at least one TD pass vs BAL.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week4-players',
    cost: 1,
  },
  {
    id: 'w4_allen_anytime_td',
    playerId: 'w4_allen',
    title: 'Allen Scores a TD',
    description: 'Josh Allen throws at least one TD pass vs NO.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week4-players',
    cost: 1,
  },
  {
    id: 'w4_stafford_anytime_td',
    playerId: 'w4_stafford',
    title: 'Stafford Scores a TD',
    description: 'Matthew Stafford throws at least one TD pass vs IND.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week4-players',
    cost: 1,
  },
  {
    id: 'w4_nacua_rec_75',
    playerId: 'w4_nacua',
    title: 'Nacua 75+ Receiving Yards',
    description: 'Puka Nacua records 75+ receiving yards vs IND.',
    line: 74.5,
    type: 'RECEIVING_YARDS_OVER',
    actualResult: 170,
    hit: true,
    rpReward: 10,
    difficulty: 'EASY',
    weekSlug: 'nfl-week4-players',
    cost: 2,
  },
  {
    id: 'w4_maye_anytime_td',
    playerId: 'w4_maye',
    title: 'Maye Scores a TD',
    description: 'Drake Maye throws at least one TD pass vs CAR.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week4-players',
    cost: 1,
  },
  {
    id: 'w4_stroud_anytime_td',
    playerId: 'w4_stroud',
    title: 'Stroud Scores a TD',
    description: 'C.J. Stroud scores at least one TD vs TEN.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week4-players',
    cost: 1,
  },

  // ── MEDIUM ────────────────────────────────────────────────────────────────
  {
    id: 'w4_stafford_pass_300',
    playerId: 'w4_stafford',
    title: 'Stafford 300+ Pass Yards',
    description: 'Matthew Stafford passes for 300+ yards vs IND.',
    line: 299.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 375,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 2,
  },
  {
    id: 'w4_mahomes_3tds',
    playerId: 'w4_mahomes',
    title: 'Mahomes 3+ TD Passes',
    description: 'Patrick Mahomes throws 3+ TDs vs BAL.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 3,
  },
  {
    id: 'w4_nacua_rec_100',
    playerId: 'w4_nacua',
    title: 'Nacua 100+ Receiving Yards',
    description: 'Puka Nacua records 100+ receiving yards vs IND.',
    line: 99.5,
    type: 'RECEIVING_YARDS_OVER',
    actualResult: 170,
    hit: true,
    rpReward: 22,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 3,
  },
  {
    id: 'w4_love_2tds',
    playerId: 'w4_love',
    title: 'Love 2+ TD Passes',
    description: 'Jordan Love throws 2+ TDs in the GB@DAL battle.',
    line: 1.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 2,
  },
  {
    id: 'w4_allen_3tds',
    playerId: 'w4_allen',
    title: 'Allen 3 TD Passes',
    description: 'Josh Allen throws 3 TD passes vs NO.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 3,
  },
  {
    id: 'w4_lawrence_upset',
    playerId: 'w4_lawrence',
    title: 'Lawrence Beats SF',
    description: 'Trevor Lawrence leads JAX to an upset win over SF.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 22,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 2,
  },
  {
    id: 'w4_stroud_shutout',
    playerId: 'w4_stroud',
    title: 'Stroud Leads Shutout',
    description: 'C.J. Stroud leads HOU to a shutout win vs TEN.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week4-players',
    cost: 2,
  },

  // ── HARD ──────────────────────────────────────────────────────────────────
  {
    id: 'w4_mahomes_4tds',
    playerId: 'w4_mahomes',
    title: 'Mahomes 4-TD Day',
    description: 'Patrick Mahomes throws 4 TD passes vs BAL.',
    line: 3.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 60,
    difficulty: 'HARD',
    weekSlug: 'nfl-week4-players',
    cost: 4,
  },
  {
    id: 'w4_stafford_375yds',
    playerId: 'w4_stafford',
    title: 'Stafford 350+ Pass Yards',
    description: 'Matthew Stafford passes for 350+ yards vs IND.',
    line: 349.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 375,
    hit: true,
    rpReward: 55,
    difficulty: 'HARD',
    weekSlug: 'nfl-week4-players',
    cost: 4,
  },
  {
    id: 'w4_gb_dal_tie',
    playerId: 'w4_carlson',
    title: 'Historic GB@DAL Tie',
    description: 'Carlson kicks the tying FG to end the GB@DAL 40-40 tie.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 65,
    difficulty: 'HARD',
    weekSlug: 'nfl-week4-players',
    cost: 4,
  },
  {
    id: 'w4_rodgers_dublin',
    playerId: 'w4_rodgers',
    title: 'Rodgers Wins in Dublin',
    description: 'Aaron Rodgers leads PIT to a win in the Dublin International game.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 50,
    difficulty: 'HARD',
    weekSlug: 'nfl-week4-players',
    cost: 3,
  },
  {
    id: 'w4_nacua_multi_td',
    playerId: 'w4_nacua',
    title: 'Nacua 2+ TD Catches',
    description: 'Puka Nacua catches 2+ TDs from Stafford vs IND.',
    line: 1.5,
    type: 'RECEIVING_TDS_OVER',
    actualResult: 2,
    hit: true,
    rpReward: 55,
    difficulty: 'HARD',
    weekSlug: 'nfl-week4-players',
    cost: 4,
  },
  {
    id: 'w4_maye_ne_blowout',
    playerId: 'w4_maye',
    title: 'Maye Leads NE Blowout',
    description: 'Drake Maye throws 2+ TDs as NE wins 42-13.',
    line: 1.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 2,
    hit: true,
    rpReward: 45,
    difficulty: 'HARD',
    weekSlug: 'nfl-week4-players',
    cost: 3,
  },

] as const;
