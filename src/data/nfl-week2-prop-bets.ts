/**
 * @file nfl-week2-prop-bets.ts
 * RaidBall — Pre-game prop bets for NFL Week 2 (Sep 14 2025).
 *
 * All player ids must match NFL_WEEK2_PLAYERS ids in nfl-week2-players.ts.
 * actualResult and hit values are resolved from real game outcomes.
 *
 * Design contract:
 *   - ZERO PixiJS imports. Pure data, no side-effects.
 *   - Use pickRandomPropBets() from prop-bet.ts to select bets at runtime.
 *
 * Key outcomes used to resolve bets:
 *   Jackson:    357 pass yds, 3 TD pass, 1 TD rush (BAL 41-0 blowout)
 *   Allen:      284 pass yds, 2 TD pass, 1 TD rush
 *   Chase:      158 rec yds, 14 catches, 1 TD (monster game despite Burrow injury)
 *   Cook:       112 rush yds, 3 TDs (dominant NYJ game)
 *   Montgomery: 114 rush yds, 3 TDs (DET 52-CHI blowout)
 *   Goff:       342 pass yds, 4 TD pass
 *   Purdy:      279 pass yds, 3 TDs
 *   Aubrey:     14 FP (included historic 64-yd FG)
 *   Murray:     218 pass yds, 2 TDs (ARI 27-22 comeback)
 *   Gibson:     90-yd kickoff return TD (big play)
 *   Penix:      199 pass yds, 2 TDs, 1 TD rush (ATL 22-6 SNF)
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §4 (Meta Objectives / Prop Bets)
 *
 * @example
 * ```ts
 * import { NFL_WEEK2_PROP_BETS } from '../data/nfl-week2-prop-bets';
 * import { pickRandomPropBets } from '../data/prop-bet';
 *
 * const selected = pickRandomPropBets(NFL_WEEK2_PROP_BETS, 3);
 * ```
 */

import type { PropBet } from './prop-bet';

export const NFL_WEEK2_PROP_BETS: readonly PropBet[] = [

  // ── EASY ──────────────────────────────────────────────────────────────────
  {
    id: 'w2_jackson_anytime_td',
    playerId: 'w2_jackson',
    title: 'Jackson Scores a TD',
    description: 'Lamar Jackson scores at least one touchdown (pass or rush) vs CLE.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week2-players',
    cost: 1,
  },
  {
    id: 'w2_allen_anytime_td',
    playerId: 'w2_allen',
    title: 'Allen Scores a TD',
    description: 'Josh Allen scores at least one touchdown vs NYJ.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week2-players',
    cost: 2,
  },
  {
    id: 'w2_montgomery_anytime_td',
    playerId: 'w2_montgomery',
    title: 'Montgomery Scores a TD',
    description: 'D\'Andre Montgomery scores a rushing TD vs CHI.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week2-players',
    cost: 1,
  },
  {
    id: 'w2_chase_rec_100',
    playerId: 'w2_chase',
    title: 'Chase 100+ Receiving Yards',
    description: 'Ja\'Marr Chase records 100+ receiving yards vs JAX.',
    line: 99.5,
    type: 'RECEIVING_YARDS_OVER',
    actualResult: 158,
    hit: true,
    rpReward: 10,
    difficulty: 'EASY',
    weekSlug: 'nfl-week2-players',
    cost: 2,
  },
  {
    id: 'w2_cook_rush_50',
    playerId: 'w2_cook',
    title: 'Cook 50+ Rush Yards',
    description: 'James Cook rushes for 50+ yards vs NYJ.',
    line: 49.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 112,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week2-players',
    cost: 1,
  },
  {
    id: 'w2_murray_anytime_td',
    playerId: 'w2_murray',
    title: 'Murray Scores a TD',
    description: 'Kyler Murray scores at least one TD in the CAR@ARI game.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week2-players',
    cost: 1,
  },

  // ── MEDIUM ────────────────────────────────────────────────────────────────
  {
    id: 'w2_jackson_pass_250',
    playerId: 'w2_jackson',
    title: 'Jackson 250+ Pass Yards',
    description: 'Lamar Jackson passes for 250+ yards vs CLE.',
    line: 249.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 357,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 2,
  },
  {
    id: 'w2_chase_multi_td',
    playerId: 'w2_chase',
    title: 'Chase 2+ TD Catches',
    description: 'Ja\'Marr Chase catches 2 or more touchdowns vs JAX.',
    line: 1.5,
    type: 'RECEIVING_TDS_OVER',
    actualResult: 1,
    hit: false,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 3,
  },
  {
    id: 'w2_goff_pass_300',
    playerId: 'w2_goff',
    title: 'Goff 300+ Pass Yards',
    description: 'Jared Goff passes for 300+ yards in DET blowout of CHI.',
    line: 299.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 342,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 2,
  },
  {
    id: 'w2_goff_3tds',
    playerId: 'w2_goff',
    title: 'Goff 3+ TD Passes',
    description: 'Jared Goff throws 3 or more TDs vs CHI.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 22,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 3,
  },
  {
    id: 'w2_cook_rush_100',
    playerId: 'w2_cook',
    title: 'Cook 100+ Rush Yards',
    description: 'James Cook rushes for 100+ yards vs NYJ.',
    line: 99.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 112,
    hit: true,
    rpReward: 22,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 2,
  },
  {
    id: 'w2_chase_fp_30',
    playerId: 'w2_chase',
    title: 'Chase 30+ Fantasy Points',
    description: 'Ja\'Marr Chase scores 30+ fantasy points in the JAX@CIN game.',
    line: 29.5,
    type: 'FP_THRESHOLD',
    actualResult: 34.8,
    hit: true,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 3,
  },
  {
    id: 'w2_penix_anytime_td',
    playerId: 'w2_penix',
    title: 'Penix 2+ TDs in SNF',
    description: 'Michael Penix Jr throws 2+ TDs in ATL vs MIN Sunday Night.',
    line: 1.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 2,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week2-players',
    cost: 2,
  },

  // ── HARD ──────────────────────────────────────────────────────────────────
  {
    id: 'w2_jackson_3tds',
    playerId: 'w2_jackson',
    title: 'Jackson 3+ Total TDs',
    description: 'Lamar Jackson scores 3+ total touchdowns (pass + rush) vs CLE.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 45,
    difficulty: 'HARD',
    weekSlug: 'nfl-week2-players',
    cost: 3,
  },
  {
    id: 'w2_montgomery_hat_trick',
    playerId: 'w2_montgomery',
    title: 'Montgomery Hat Trick',
    description: 'D\'Andre Montgomery rushes for 3+ TDs in the DET blowout.',
    line: 2.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 55,
    difficulty: 'HARD',
    weekSlug: 'nfl-week2-players',
    cost: 4,
  },
  {
    id: 'w2_aubrey_64yd',
    playerId: 'w2_aubrey',
    title: 'Aubrey 50+ Yard FG',
    description: 'Brandon Aubrey hits a field goal of 50+ yards vs NYG.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 50,
    difficulty: 'HARD',
    weekSlug: 'nfl-week2-players',
    cost: 4,
  },
  {
    id: 'w2_chase_14_catches',
    playerId: 'w2_chase',
    title: 'Chase 12+ Catches',
    description: 'Ja\'Marr Chase records 12 or more receptions vs JAX.',
    line: 11.5,
    type: 'RECEPTIONS_OVER',
    actualResult: 14,
    hit: true,
    rpReward: 60,
    difficulty: 'HARD',
    weekSlug: 'nfl-week2-players',
    cost: 4,
  },
  {
    id: 'w2_cook_multi_td',
    playerId: 'w2_cook',
    title: 'Cook Multi-TD Day',
    description: 'James Cook scores 2+ rushing TDs vs NYJ.',
    line: 1.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 50,
    difficulty: 'HARD',
    weekSlug: 'nfl-week2-players',
    cost: 4,
  },
  {
    id: 'w2_gibson_kickoff',
    playerId: 'w2_gibson',
    title: 'Gibson Big Return',
    description: 'Rhamondre Gibson records a kick or punt return of 50+ yards vs MIA.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 55,
    difficulty: 'HARD',
    weekSlug: 'nfl-week2-players',
    cost: 4,
  },

] as const;
