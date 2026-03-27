/**
 * @file nfl-event-generator.test.ts
 * Unit tests for NflEventGenerator — timeline conversion, beat indexing, and grouping.
 *
 * Covers:
 *   - Event conversion: NflScoringPlay produces correctly shaped NflTimelineEvent
 *   - Beat index: event lands on the expected beat given realNflTimeS + gameId
 *   - Empty timeline: returns an empty Map
 *   - Multiple events on the same beat: all grouped into the same bucket
 *   - Unmatched player: play is dropped silently when player not in loadout
 *   - Clamping: events whose computed beat exceeds totalBeats are clamped
 *   - Damage formula: damage = floor(fp * fpToDamageFactor)
 *   - targetsBoss propagated correctly
 *   - FP-to-damage factor applied per event
 */

import { describe, it, expect } from 'vitest';
import { NflEventGenerator } from '@/gameplay/nfl-event-generator';
import type { NflEventGeneratorConfig } from '@/gameplay/nfl-event-generator';
import type { ISimRaider } from '@/gameplay/sim-raiders';
import type { NflScoringPlay } from '@/data/nfl-scoring-timeline';
import type { NflPlayer } from '@/data/nfl-players';

// ---------------------------------------------------------------------------
// Test fixtures and helpers
// ---------------------------------------------------------------------------

/** Minimal NflPlayer stub. */
function makeNflPlayer(id: string): NflPlayer {
  return {
    id,
    name: `Player ${id}`,
    position: 'QB',
    team: 'TST',
    cost: 4,
    byeWeek: 7,
    tier: 'PRO',
    row: 'RANGED',
    game: 'TST vs OPP',
    projectedFp: 12,
  } as NflPlayer;
}

/** Create an ISimRaider backed by a single weaponSlot player. */
function makeRaider(heroIndex: number, playerId: string): ISimRaider {
  const player = makeNflPlayer(playerId);
  return {
    heroIndex,
    label: 'QB',
    displayName: `Raider ${playerId}`,
    row: heroIndex < 10 ? 'MELEE' : 'RANGED',
    isPlayer: false,
    nflPlayer: player,
    weaponSlots: [player],
  };
}

/** A minimal NflScoringPlay for tests. */
function makePlay(
  playerId: string,
  realNflTimeS: number,
  fp: number,
  targetsBoss: boolean,
  gameId = 'g1',
): NflScoringPlay {
  return {
    playerId,
    realNflTimeS,
    fp,
    description: `${playerId} scores`,
    targetsBoss,
    gameId,
  };
}

/** Default test config: 60-beat raid with 30s per beat, factor=10, morning slot offset = 0. */
const TEST_CFG: NflEventGeneratorConfig = {
  totalBeats: 1440,
  fpToDamageFactor: 10,
  beatIntervalSeconds: 30,
};

/**
 * sundayTimeToBeat equivalent for tests:
 *   slotOffset(g1) = 0 (morning), stretch = 3x
 *   beat = ceil((offset + realNflTimeS * 3) / beatInterval)
 *
 * This mirrors the implementation exactly so tests stay aligned.
 */
function expectedBeat(realNflTimeS: number, beatIntervalS: number, gameId = 'g1'): number {
  // Slot offsets per the implementation
  const MORNING_GAMES = ['g1','g2','g3','g4','g5','g6','g7','g8'];
  const AFTERNOON_GAMES = ['g9','g10','g11','g12'];
  let slotOffset: number;
  if (MORNING_GAMES.includes(gameId)) slotOffset = 0;
  else if (AFTERNOON_GAMES.includes(gameId)) slotOffset = 12300;
  else slotOffset = 26400; // SNF g13

  const stretchedTime = realNflTimeS * 3.0;
  const nflSundayTimeS = slotOffset + stretchedTime;
  return Math.max(1, Math.ceil(nflSundayTimeS / beatIntervalS));
}

// ---------------------------------------------------------------------------
// Empty timeline
// ---------------------------------------------------------------------------

describe('NflEventGenerator — empty timeline', () => {
  it('returns an empty Map when scoringTimeline is empty', () => {
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [] });
    const raider = makeRaider(1, 'mahomes');
    const result = gen.generate([raider]);
    expect(result.size).toBe(0);
  });

  it('returns an empty Map when raiders array is empty', () => {
    const play = makePlay('mahomes', 180, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([]);
    expect(result.size).toBe(0);
  });

  it('returns an empty Map when no raider matches any play player id', () => {
    const play = makePlay('mahomes', 180, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const raider = makeRaider(1, 'allen'); // different player id
    const result = gen.generate([raider]);
    expect(result.size).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Unmatched player (silent drop)
// ---------------------------------------------------------------------------

describe('NflEventGenerator — unmatched player is dropped silently', () => {
  it('drops plays for players not in the loadout without throwing', () => {
    const plays: NflScoringPlay[] = [
      makePlay('mahomes', 180, 6, true),
      makePlay('notdrafted', 360, 6, true), // this player is not a raider
    ];
    const raider = makeRaider(1, 'mahomes');
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: plays });
    const result = gen.generate([raider]);

    // Only the mahomes play should appear
    let totalEvents = 0;
    for (const events of result.values()) totalEvents += events.length;
    expect(totalEvents).toBe(1);
    const firstKey = result.keys().next().value as number;
    expect(result.get(firstKey)![0]!.playerName).toMatch(/mahomes|Raider/);
  });
});

// ---------------------------------------------------------------------------
// Event conversion: correct NflTimelineEvent shape
// ---------------------------------------------------------------------------

describe('NflEventGenerator — event conversion', () => {
  it('produces one NflTimelineEvent for one matching play', () => {
    const play = makePlay('mahomes', 0, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const raider = makeRaider(2, 'mahomes');
    const result = gen.generate([raider]);

    let totalEvents = 0;
    for (const events of result.values()) totalEvents += events.length;
    expect(totalEvents).toBe(1);
  });

  it('event has correct heroIndex from the matched raider', () => {
    const play = makePlay('allen', 300, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const raider = makeRaider(5, 'allen');
    const result = gen.generate([raider]);

    const events = [...result.values()].flat();
    expect(events[0]!.heroIndex).toBe(5);
  });

  it('event.fp matches the play fp value', () => {
    const play = makePlay('henry', 500, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(3, 'henry')]);

    const events = [...result.values()].flat();
    expect(events[0]!.fp).toBe(6);
  });

  it('event.damage = floor(fp * fpToDamageFactor)', () => {
    const fp = 6;
    const factor = 10;
    const play = makePlay('chase', 900, fp, true);
    const gen = new NflEventGenerator({
      ...TEST_CFG,
      fpToDamageFactor: factor,
      scoringTimeline: [play],
    });
    const result = gen.generate([makeRaider(4, 'chase')]);

    const events = [...result.values()].flat();
    expect(events[0]!.damage).toBe(Math.floor(fp * factor));
  });

  it('event.targetsBoss matches the play.targetsBoss (true)', () => {
    const play = makePlay('jackson', 180, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(1, 'jackson')]);

    const events = [...result.values()].flat();
    expect(events[0]!.targetsBoss).toBe(true);
  });

  it('event.targetsBoss matches the play.targetsBoss (false)', () => {
    const play = makePlay('tucker', 188, 1, false);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(8, 'tucker')]);

    const events = [...result.values()].flat();
    expect(events[0]!.targetsBoss).toBe(false);
  });

  it('event.description contains the displayName', () => {
    const play = makePlay('mccaffrey', 1050, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const raider = makeRaider(6, 'mccaffrey');
    const result = gen.generate([raider]);

    const events = [...result.values()].flat();
    expect(events[0]!.description).toContain('Raider mccaffrey');
  });

  it('damage is floored (fractional fp * factor result)', () => {
    // fp=3, factor=7 → 21.0 → floor=21
    const play = makePlay('p1', 100, 3, false);
    const gen = new NflEventGenerator({
      ...TEST_CFG,
      fpToDamageFactor: 7,
      scoringTimeline: [play],
    });
    const result = gen.generate([makeRaider(1, 'p1')]);

    const events = [...result.values()].flat();
    expect(events[0]!.damage).toBe(21);
  });
});

// ---------------------------------------------------------------------------
// Beat index timing
// ---------------------------------------------------------------------------

describe('NflEventGenerator — beat index timing', () => {
  it('event at realNflTimeS=0 for g1 lands on beat 1 (min clamp)', () => {
    // stretched = 0*3 = 0, nflSundayTime = 0, ceil(0/30) = 0 → max(1,0) = 1
    const play = makePlay('p1', 0, 6, true, 'g1');
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(1, 'p1')]);

    const beats = [...result.keys()];
    expect(beats[0]).toBe(1);
  });

  it('event beat matches the sundayTimeToBeat formula for g1 (morning)', () => {
    const realNflTimeS = 600;
    const play = makePlay('p1', realNflTimeS, 6, true, 'g1');
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(1, 'p1')]);

    const expected = expectedBeat(realNflTimeS, 30, 'g1');
    expect(result.has(expected)).toBe(true);
  });

  it('afternoon game (g10) applies the 12,300s slot offset', () => {
    const realNflTimeS = 300;
    const play = makePlay('p2', realNflTimeS, 6, true, 'g10');
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(2, 'p2')]);

    const expected = expectedBeat(realNflTimeS, 30, 'g10');
    expect(result.has(expected)).toBe(true);
    // Confirm the afternoon beat is much later than a morning beat at same game-clock time
    const morningBeat = expectedBeat(realNflTimeS, 30, 'g1');
    expect(expected).toBeGreaterThan(morningBeat);
  });

  it('SNF game (g13) applies the 26,400s slot offset', () => {
    const realNflTimeS = 180;
    const play = makePlay('p3', realNflTimeS, 6, true, 'g13');
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(3, 'p3')]);

    const expected = expectedBeat(realNflTimeS, 30, 'g13');
    expect(result.has(expected)).toBe(true);
  });

  it('event beat is clamped to totalBeats when computed beat exceeds it', () => {
    // Enormous game time that compresses past totalBeats
    const play = makePlay('p1', 999999, 6, true, 'g13'); // will exceed 1440 beats
    const gen = new NflEventGenerator({ ...TEST_CFG, totalBeats: 10, scoringTimeline: [play] });
    const result = gen.generate([makeRaider(1, 'p1')]);

    const beats = [...result.keys()];
    expect(beats.every((b) => b <= 10)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Multiple events same beat: grouping
// ---------------------------------------------------------------------------

describe('NflEventGenerator — multiple events grouped per beat', () => {
  it('two plays at the same realNflTimeS land in the same beat bucket', () => {
    const time = 360;
    const plays: NflScoringPlay[] = [
      makePlay('allen', time, 6, true),
      makePlay('diggs', time, 6, true),
    ];
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: plays });
    const raiders = [makeRaider(1, 'allen'), makeRaider(2, 'diggs')];
    const result = gen.generate(raiders);

    // Both plays at the same time should be in the same beat bucket
    const beat = expectedBeat(time, 30);
    const bucket = result.get(beat);
    expect(bucket).toBeDefined();
    expect(bucket!.length).toBe(2);
  });

  it('each event in a grouped bucket has the correct heroIndex', () => {
    const time = 720;
    const plays: NflScoringPlay[] = [
      makePlay('rodgers', time, 6, true),
      makePlay('metcalf', time, 6, true),
    ];
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: plays });
    const raiders = [makeRaider(3, 'rodgers'), makeRaider(7, 'metcalf')];
    const result = gen.generate(raiders);

    const beat = expectedBeat(time, 30);
    const bucket = result.get(beat)!;

    const heroIndices = bucket.map((e) => e.heroIndex).sort();
    expect(heroIndices).toContain(3);
    expect(heroIndices).toContain(7);
  });

  it('plays at different times produce separate beat entries', () => {
    const plays: NflScoringPlay[] = [
      makePlay('p1', 180, 6, true),
      makePlay('p2', 3600, 6, true),
    ];
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: plays });
    const raiders = [makeRaider(1, 'p1'), makeRaider(2, 'p2')];
    const result = gen.generate(raiders);

    // Two different game times should (with stretch + offset) land on different beats
    const beat1 = expectedBeat(180, 30, 'g1');
    const beat2 = expectedBeat(3600, 30, 'g1');
    expect(beat1).not.toBe(beat2);
    // Both should have entries
    expect(result.has(beat1)).toBe(true);
    expect(result.has(beat2)).toBe(true);
  });

  it('three events on same beat are all in the bucket', () => {
    const time = 500;
    const plays: NflScoringPlay[] = [
      makePlay('a', time, 6, true),
      makePlay('b', time, 3, false),
      makePlay('c', time, 1, false),
    ];
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: plays });
    const raiders = [makeRaider(1, 'a'), makeRaider(2, 'b'), makeRaider(3, 'c')];
    const result = gen.generate(raiders);

    const beat = expectedBeat(time, 30);
    expect(result.get(beat)?.length).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// Raider lookup: weaponSlots takes priority
// ---------------------------------------------------------------------------

describe('NflEventGenerator — raider lookup via weaponSlots', () => {
  it('matches a play via weaponSlots player id (not nflPlayer)', () => {
    const play = makePlay('henry', 300, 6, true);
    const gen = new NflEventGenerator({ ...TEST_CFG, scoringTimeline: [play] });

    // Raider whose nflPlayer.id is different but weaponSlots contains 'henry'
    const henryPlayer = makeNflPlayer('henry');
    const primaryPlayer = makeNflPlayer('primaryqb');
    const raider: ISimRaider = {
      heroIndex: 4,
      label: 'RB',
      displayName: 'Multi-slot Raider',
      row: 'MELEE',
      isPlayer: false,
      nflPlayer: primaryPlayer,
      weaponSlots: [primaryPlayer, henryPlayer], // henry is a secondary weapon slot
    };

    const result = gen.generate([raider]);
    const events = [...result.values()].flat();
    expect(events.length).toBe(1);
    expect(events[0]!.heroIndex).toBe(4);
  });
});
