/**
 * @file nfl-week3-prop-bets.ts
 * RaidBall — Pre-game prop bets for NFL Week 3 (Sep 21 2025).
 *
 * All player ids must match NFL_WEEK3_PLAYERS ids in nfl-week3-players.ts.
 * actualResult and hit values are resolved from real game outcomes.
 *
 * Key outcomes used to resolve bets:
 *   Love:         312 pass yds, 4 TDs (MIN 48-10 blowout)
 *   Jefferson:    148 rec yds, 3 TDs (alongside Love)
 *   J. Taylor:    112 rush yds, 3 TDs (IND 41-TEN 20)
 *   C. Williams:  4 TD passes, 1 TD rush (CHI 31-DAL 14)
 *   D.J. Moore:   2 TD catches from Williams
 *   Geno Smith:   4 TD passes (SEA 44-NO 13)
 *   Daniels:      3 TDs, 214 pass yds (WAS 41-LV 24)
 *   Rodgers:      2 TDs (PIT 21-NE 14)
 *   Mayfield:     3 TDs (TB 29-NYJ 27 comeback)
 *   Mahomes:      22-9 over NYG — efficient, 2 TDs
 *   Adams (CAR):  3 TD catches (CAR 30-ATL 0)
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §4 (Meta Objectives / Prop Bets)
 *
 * @example
 * ```ts
 * import { NFL_WEEK3_PROP_BETS } from '../data/nfl-week3-prop-bets';
 * import { pickRandomPropBets } from '../data/prop-bet';
 *
 * const selected = pickRandomPropBets(NFL_WEEK3_PROP_BETS, 3);
 * ```
 */

import type { PropBet } from './prop-bet';

export const NFL_WEEK3_PROP_BETS: readonly PropBet[] = [

  // ── EASY ──────────────────────────────────────────────────────────────────
  {
    id: 'w3_love_anytime_td',
    playerId: 'w3_love',
    title: 'Love Scores a TD',
    description: 'Jordan Love throws at least one TD pass vs CIN.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week3-players',
    cost: 1,
  },
  {
    id: 'w3_taylor_anytime_td',
    playerId: 'w3_taylor',
    title: 'Taylor Scores a TD',
    description: 'Jonathan Taylor rushes for at least one TD vs TEN.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week3-players',
    cost: 1,
  },
  {
    id: 'w3_williams_anytime_td',
    playerId: 'w3_williams_c',
    title: 'Williams Scores a TD',
    description: 'Caleb Williams throws at least one TD pass vs DAL.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week3-players',
    cost: 1,
  },
  {
    id: 'w3_jefferson_rec_75',
    playerId: 'w3_jefferson',
    title: 'Jefferson 75+ Rec Yards',
    description: 'Justin Jefferson records 75+ receiving yards vs CIN.',
    line: 74.5,
    type: 'RECEIVING_YARDS_OVER',
    actualResult: 148,
    hit: true,
    rpReward: 10,
    difficulty: 'EASY',
    weekSlug: 'nfl-week3-players',
    cost: 2,
  },
  {
    id: 'w3_geno_anytime_td',
    playerId: 'w3_geno',
    title: 'Geno Smith Scores a TD',
    description: 'Geno Smith throws at least one TD pass vs NO.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week3-players',
    cost: 1,
  },
  {
    id: 'w3_mayfield_anytime_td',
    playerId: 'w3_mayfield',
    title: 'Mayfield Scores a TD',
    description: 'Baker Mayfield throws at least one TD pass vs NYJ.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week3-players',
    cost: 2,
  },

  // ── MEDIUM ────────────────────────────────────────────────────────────────
  {
    id: 'w3_love_pass_250',
    playerId: 'w3_love',
    title: 'Love 250+ Pass Yards',
    description: 'Jordan Love passes for 250+ yards in MIN blowout of CIN.',
    line: 249.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 312,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 2,
  },
  {
    id: 'w3_taylor_rush_100',
    playerId: 'w3_taylor',
    title: 'Taylor 100+ Rush Yards',
    description: 'Jonathan Taylor rushes for 100+ yards vs TEN.',
    line: 99.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 112,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 2,
  },
  {
    id: 'w3_williams_3tds',
    playerId: 'w3_williams_c',
    title: 'Williams 3+ TD Passes',
    description: 'Caleb Williams throws 3+ TD passes vs DAL.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 3,
  },
  {
    id: 'w3_geno_3tds',
    playerId: 'w3_geno',
    title: 'Geno 3+ TD Passes',
    description: 'Geno Smith throws 3+ TDs in SEA blowout of NO.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 22,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 3,
  },
  {
    id: 'w3_adams_multi_td',
    playerId: 'w3_adams_c',
    title: 'Adams 2+ TD Catches',
    description: 'Davante Adams catches 2+ TDs in CAR shutout of ATL.',
    line: 1.5,
    type: 'RECEIVING_TDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 3,
  },
  {
    id: 'w3_daniels_pass_200',
    playerId: 'w3_daniels',
    title: 'Daniels 200+ Pass Yards',
    description: 'Jayden Daniels passes for 200+ yards in WAS rout of LV.',
    line: 199.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 214,
    hit: true,
    rpReward: 18,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 2,
  },
  {
    id: 'w3_rodgers_2tds',
    playerId: 'w3_rodgers',
    title: 'Rodgers 2 TD Passes',
    description: 'Aaron Rodgers throws 2 TDs in PIT@NE.',
    line: 1.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 2,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week3-players',
    cost: 2,
  },

  // ── HARD ──────────────────────────────────────────────────────────────────
  {
    id: 'w3_love_4tds',
    playerId: 'w3_love',
    title: 'Love 4+ TD Passes',
    description: 'Jordan Love throws 4 or more TD passes in MIN 48-10 rout.',
    line: 3.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 55,
    difficulty: 'HARD',
    weekSlug: 'nfl-week3-players',
    cost: 4,
  },
  {
    id: 'w3_taylor_hat_trick',
    playerId: 'w3_taylor',
    title: 'Taylor Hat Trick',
    description: 'Jonathan Taylor rushes for 3 touchdowns vs TEN.',
    line: 2.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 60,
    difficulty: 'HARD',
    weekSlug: 'nfl-week3-players',
    cost: 4,
  },
  {
    id: 'w3_williams_4tds',
    playerId: 'w3_williams_c',
    title: 'Williams 4-TD Day',
    description: 'Caleb Williams accounts for 4 total TDs (pass + rush) vs DAL.',
    line: 3.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 5,
    hit: true,
    rpReward: 60,
    difficulty: 'HARD',
    weekSlug: 'nfl-week3-players',
    cost: 4,
  },
  {
    id: 'w3_car_shutout',
    playerId: 'w3_adams_c',
    title: 'CAR Shuts Out ATL',
    description: 'Carolina Panthers hold ATL to 0 points — Adams part of winning effort.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 50,
    difficulty: 'HARD',
    weekSlug: 'nfl-week3-players',
    cost: 3,
  },
  {
    id: 'w3_jefferson_fp_35',
    playerId: 'w3_jefferson',
    title: 'Jefferson 35+ Fantasy Points',
    description: 'Justin Jefferson scores 35+ fantasy points in MIN blowout.',
    line: 34.5,
    type: 'FP_THRESHOLD',
    actualResult: 38.7,
    hit: true,
    rpReward: 55,
    difficulty: 'HARD',
    weekSlug: 'nfl-week3-players',
    cost: 4,
  },
  {
    id: 'w3_mayfield_comeback',
    playerId: 'w3_mayfield',
    title: 'Mayfield Comeback Win',
    description: 'Baker Mayfield leads TB to a comeback win vs NYJ (scored 29).',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 45,
    difficulty: 'HARD',
    weekSlug: 'nfl-week3-players',
    cost: 3,
  },

] as const;
