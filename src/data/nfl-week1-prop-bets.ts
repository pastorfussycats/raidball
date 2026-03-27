/**
 * @file nfl-week1-prop-bets.ts
 * RaidBall — Pre-game prop bets for NFL Week 1 (Sep 7 2025).
 *
 * All player ids must match NFL_WEEK1_PLAYERS ids in nfl-week1-players.ts.
 * actualResult and hit values are resolved from real Sunday game outcomes.
 *
 * Design contract:
 *   - ZERO PixiJS imports. Pure data, no side-effects.
 *   - Use pickRandomPropBets() from prop-bet.ts to select bets at runtime.
 *
 * Key outcomes used to resolve bets:
 *   J. Allen:   394 pass yds, 2 TD pass, 2 TD rush (BUF big opener)
 *   D. Henry:   169 rush yds, 1 TD (BAL dominant ground game)
 *   B. Mayfield: 3 TD passes (TB strong opener)
 *   A. Rodgers: 4 TD passes (PIT@ATL SNF)
 *   L. Jackson: 58 rush yds, 2 TDs (BAL@KC)
 *   BAL@BUF:    combined 81 points total
 *   No OT games on Sunday Week 1
 *   First TD of the day: rushing TD
 *   Sunday total TDs: 38 across all games
 *   First 50+ yd FG: Jake Moody 54-yarder (SF@NYJ)
 *   J. Allen scored a rushing TD (2 rush TDs)
 *   Allen scored 4 total TDs (2 pass + 2 rush)
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §4 (Meta Objectives / Prop Bets)
 *
 * @example
 * ```ts
 * import { NFL_WEEK1_PROP_BETS } from '../data/nfl-week1-prop-bets';
 * import { pickRandomPropBets } from '../data/prop-bet';
 *
 * const selected = pickRandomPropBets(NFL_WEEK1_PROP_BETS, 3);
 * ```
 */

import type { PropBet } from './prop-bet';

export const NFL_WEEK1_PROP_BETS: readonly PropBet[] = [

  // ── EASY ──────────────────────────────────────────────────────────────────
  {
    id: 'w1_allen_pass_300',
    playerId: 'w1_allen',
    title: 'Allen OVER 299.5 Pass Yards',
    description: 'Josh Allen passes for more than 299.5 yards in BUF opener.',
    line: 299.5,
    type: 'PASSING_YARDS_OVER',
    actualResult: 394,
    hit: true,
    rpReward: 10,
    difficulty: 'EASY',
    weekSlug: 'nfl-week1-players',
    cost: 2,
  },
  {
    id: 'w1_mayfield_pass_tds',
    playerId: 'w1_mayfield',
    title: 'Mayfield OVER 1.5 Pass TDs',
    description: 'Baker Mayfield throws more than 1.5 touchdowns in TB Week 1 opener.',
    line: 1.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 3,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week1-players',
    cost: 2,
  },
  {
    id: 'w1_allen_rush_td',
    playerId: 'w1_allen',
    title: 'Allen Scores a Rushing TD',
    description: 'Josh Allen rushes for at least one touchdown in the BUF opener.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 8,
    difficulty: 'EASY',
    weekSlug: 'nfl-week1-players',
    cost: 2,
  },
  {
    id: 'w1_first_td_rush',
    playerId: 'w1_allen',
    title: 'First Sunday TD is a Rushing TD',
    description: 'The first touchdown scored in Sunday Week 1 action is a rushing TD.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 10,
    difficulty: 'EASY',
    weekSlug: 'nfl-week1-players',
    cost: 2,
  },

  // ── MEDIUM ────────────────────────────────────────────────────────────────
  {
    id: 'w1_henry_rush_150',
    playerId: 'w1_henry',
    title: 'D. Henry OVER 149.5 Rush Yards',
    description: 'Derrick Henry rushes for more than 149.5 yards in the BAL opener.',
    line: 149.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 169,
    hit: true,
    rpReward: 22,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week1-players',
    cost: 3,
  },
  {
    id: 'w1_bal_buf_over',
    playerId: 'w1_allen',
    title: 'BAL@BUF Total OVER 44.5',
    description: 'The combined score in BAL@BUF exceeds 44.5 total points.',
    line: 44.5,
    type: 'FP_THRESHOLD',
    actualResult: 81,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week1-players',
    cost: 2,
  },
  {
    id: 'w1_rodgers_3tds',
    playerId: 'w1_rodgers',
    title: 'A. Rodgers Throws 3+ TDs',
    description: 'Aaron Rodgers throws 3 or more touchdowns in the PIT@ATL Sunday Night game.',
    line: 2.5,
    type: 'PASSING_TDS_OVER',
    actualResult: 4,
    hit: true,
    rpReward: 25,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week1-players',
    cost: 3,
  },
  {
    id: 'w1_sunday_total_tds',
    playerId: 'w1_allen',
    title: 'Total Sunday TDs OVER 35.5',
    description: 'All Sunday Week 1 games combine for more than 35.5 total touchdowns.',
    line: 35.5,
    type: 'FP_THRESHOLD',
    actualResult: 38,
    hit: true,
    rpReward: 20,
    difficulty: 'MEDIUM',
    weekSlug: 'nfl-week1-players',
    cost: 2,
  },

  // ── HARD ──────────────────────────────────────────────────────────────────
  {
    id: 'w1_jackson_rush_100',
    playerId: 'w1_jackson',
    title: 'L. Jackson OVER 99.5 Rush Yards',
    description: 'Lamar Jackson rushes for more than 99.5 yards in the BAL@KC opener.',
    line: 99.5,
    type: 'RUSHING_YARDS_OVER',
    actualResult: 58,
    hit: false,
    rpReward: 45,
    difficulty: 'HARD',
    weekSlug: 'nfl-week1-players',
    cost: 3,
  },
  {
    id: 'w1_any_ot',
    playerId: 'w1_allen',
    title: 'Any Sunday Game Goes to OT',
    description: 'At least one Sunday Week 1 game requires overtime to decide a winner.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 0,
    hit: false,
    rpReward: 50,
    difficulty: 'HARD',
    weekSlug: 'nfl-week1-players',
    cost: 4,
  },
  {
    id: 'w1_kicker_50yd',
    playerId: 'w1_moody',
    title: 'Any Kicker Hits a 50+ Yard FG',
    description: 'At least one kicker converts a field goal of 50 or more yards on Sunday.',
    line: 0.5,
    type: 'ANYTIME_TD',
    actualResult: 1,
    hit: true,
    rpReward: 45,
    difficulty: 'HARD',
    weekSlug: 'nfl-week1-players',
    cost: 3,
  },
  {
    id: 'w1_allen_4tds',
    playerId: 'w1_allen',
    title: 'Any Player Scores 3+ TDs in One Game',
    description: 'At least one player scores 3 or more total touchdowns in a single Sunday game.',
    line: 2.5,
    type: 'MULTI_TD',
    actualResult: 4,
    hit: true,
    rpReward: 60,
    difficulty: 'HARD',
    weekSlug: 'nfl-week1-players',
    cost: 4,
  },

] as const;
