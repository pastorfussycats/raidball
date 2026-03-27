/**
 * @file raid-engine.ts
 * RaidBall — Pure simulation engine for the Raid Arena.
 *
 * Implements the core combat loop described in:
 *   design/gdd/raid-arena.md §3.2 (Mob Wave System)
 *   design/gdd/raid-arena.md §3.3 (Scoring Cadence — The 20–30 Second Beat)
 *   design/gdd/raid-arena.md §3.4 (Dual Point System)
 *   design/gdd/raid-arena.md §3.5 (Death and Respawn)
 *   design/gdd/raidball-hero-system.md §3.3 (20-Hero Roster)
 *   design/gdd/raidball-hero-system.md §4 (Meta Objectives / Quest Hooks + Prop Bets)
 *
 * Design contract:
 *   - ZERO PixiJS imports. Pure TypeScript simulation only.
 *   - All gameplay values loaded from config (passed in via RaidEngineConfig).
 *   - All output is via typed callbacks — the scene subscribes and handles visuals.
 *   - The engine advances time internally; callers pass raw deltaSeconds and the
 *     engine applies speedMultiplier before resolving beats.
 *
 * @example
 * ```ts
 * const engine = new RaidEngine(config);
 * engine.onHeroDamaged = (e) => { ... };
 * engine.onBossDamaged = (e) => { ... };
 * engine.update(deltaSeconds); // called each frame from scene
 * ```
 */

import type { QuestDefinition } from '../data/quest-pool';
import type { PropBet } from '../data/prop-bet';

// ---------------------------------------------------------------------------
// Config types
// ---------------------------------------------------------------------------

/** Configuration for a single hero slot (one of 20 raiders). */
export interface HeroConfig {
  /** Global slot index 0–19. 0–9 = melee (front row), 10–19 = ranged (back row). */
  readonly index: number;
  /** Display label used by the scene. */
  readonly label: string;
  /** Max HP. Warrior=200, Mage=100, Cleric=150, Rogue=130, Hybrid=160. */
  readonly maxHp: number;
  /**
   * Damage multiplier applied when this hero attacks.
   * Derived from FP_weight and class role.
   */
  readonly attackMultiplier: number;
  /** Whether this slot is the player-controlled hero. */
  readonly isPlayer: boolean;
}

/** Configuration for a single mob wave. */
/**
 * Configuration for a single wave in the raid sequence.
 * Each wave specifies a mob type and count. When all mobs die, next wave spawns.
 *
 * Rules per type:
 *   SMALL    — up to 16 mobs, low HP, attacks front row only
 *   MEDIUM   — up to 12 mobs, med HP, attacks front row only
 *   LARGE    — up to 4 mobs, high HP, attacks both rows
 *   MINI_BOSS — 1-2 mobs, very high HP, attacks both rows + stuns random hero
 *   BOSS_MOB  — always 1, triggers boss entrance + rage phase (no MobState)
 */
export interface WaveConfig {
  /** What type of mobs in this wave. */
  readonly mobType: MobType;
  /** How many mobs to spawn. BOSS_MOB ignores this (always triggers boss). */
  readonly count: number;
  /** Optional label shown in event feed when wave spawns. */
  readonly label?: string;
}

/** Top-level configuration injected into RaidEngine at construction. */
export interface RaidEngineConfig {
  /** Per-hero configs for all 20 slots. */
  readonly heroes: readonly HeroConfig[];
  /** Ordered wave definitions. */
  readonly waves: readonly WaveConfig[];
  /** Boss max HP. */
  readonly bossMaxHp: number;
  /**
   * Display name for the boss shown in the HUD HP bar and entrance animation.
   * Defaults to 'THE WARDEN' if omitted.
   * spec: data-driven boss identity (approved Q1)
   */
  readonly bossName?: string;
  /**
   * Seconds between each "beat" at 1x speed.
   * spec: BEAT_INTERVAL_S = 3 (tunable, design/gdd/raid-arena.md §7)
   */
  readonly beatIntervalSeconds: number;
  /** Seconds between mob attack ticks at 1x speed. */
  readonly mobAttackIntervalSeconds: number;
  /**
   * Base damage each hero deals per beat (before multipliers).
   * In the prototype these are uniform across heroes; tuned per class in future.
   */
  readonly heroBaseDamage: number;
  /** Damage a small mob deals per tick. */
  readonly smallMobDamage: number;
  /** Damage a medium mob deals per tick. */
  readonly mediumDamage: number;
  /** Boss damage per tick (rage phase). */
  readonly bossDamagePerTick: number;
  /** HP of a small mob. */
  readonly smallMobHp: number;
  /** HP of a medium mob. */
  readonly mediumMobHp: number;
  /**
   * HP of a mini-boss mob.
   * spec: approved Q1 — mini-boss is a high-HP mob with stun capability.
   */
  /** HP of a large mob. */
  readonly largeMobHp: number;
  readonly miniBossHp: number;
  /**
   * Damage a mini-boss deals per tick.
   * spec: approved Q1 — mini-boss attack mechanic.
   */
  /** Damage a large mob deals per tick. */
  readonly largeDamage: number;
  readonly miniBossDamage: number;
  /** RP awarded for killing a small mob (kill shot). */
  readonly rpKillSmall: number;
  /** RP awarded for killing a medium mob (kill shot). */
  readonly rpKillMedium: number;
  /**
   * RP awarded for killing a mini-boss (kill shot).
   * spec: approved Q1 — mini-boss kill awards more RP than a medium mob.
   */
  /** RP awarded for killing a large mob. */
  readonly rpKillLarge: number;
  readonly rpKillMiniBoss: number;
  /** RP bonus for a 3-kill streak. */
  readonly rpKillStreak: number;
  /** RP awarded per beat survived. */
  readonly rpSurvivalPerBeat: number;
  /** RP bonus per beat when boss is below 50% HP. */
  readonly rpBossLowHpBonus: number;
  /** Respawn beats for first death. */
  readonly respawnBeatsFirst: number;
  /** Respawn beats for subsequent deaths. */
  readonly respawnBeatsSubsequent: number;
  /**
   * HP percentage restored on respawn (0–1).
   * spec: 0.5 (design/gdd/raid-arena.md §3.5)
   */
  readonly respawnHpFraction: number;
  /**
   * Flat bonus damage applied to the boss when a quest or prop bet resolves as
   * a hit during _resolveBeat(). Sourced from config so designers can tune it.
   * spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives)
   * Defaults to 0 when omitted (no bonus damage).
   */
  readonly questBonusDamage?: number;
  /**
   * Active quests for this raid session. Evaluated each beat once their
   * conditions can be checked. Optional — omit when no quests are active.
   * spec: design/gdd/raidball-hero-system.md §4 (Quest Hooks)
   */
  readonly activeQuests?: readonly QuestDefinition[];
  /**
   * Active prop bets for this raid session. Evaluated each beat by checking
   * PropBet.hit (pre-resolved from real-world data). Optional — omit when no
   * bets are selected on the loadout screen.
   * spec: design/gdd/raidball-hero-system.md §4 (Prop Bets)
   */
  readonly activePropBets?: readonly PropBet[];
}

// ---------------------------------------------------------------------------
// Internal state types
// ---------------------------------------------------------------------------

/** Mob type classification. */
export type MobType = 'SMALL' | 'MEDIUM' | 'LARGE' | 'MINI_BOSS' | 'BOSS_MOB';

/** Live state of a single mob. */
export interface MobState {
  /** Unique id assigned on spawn. */
  readonly id: number;
  readonly type: MobType;
  maxHp: number;
  hp: number;
  /** Column index (0-based, maps to hero index within row for targeting). */
  column: number;
}

/** Live state of a single hero. */
export interface HeroState {
  readonly index: number;
  readonly label: string;
  readonly maxHp: number;
  hp: number;
  alive: boolean;
  /** Number of deaths this raid. */
  deathCount: number;
  /**
   * Remaining beats before respawn (0 = alive or just respawned,
   * > 0 = counting down, -1 = unused sentinel).
   */
  respawnBeatsRemaining: number;
  fightPoints: number;
  raidPoints: number;
  /** Consecutive kill shots for streak tracking. */
  killStreak: number;
  /** Total kill shots landed across the entire raid (approved Q6). */
  killShotsTotal: number;
  readonly isPlayer: boolean;
  readonly attackMultiplier: number;
  /**
   * Beats remaining before this hero can attack again.
   * 0 = normal (can attack this beat).
   * > 0 = stunned; hero skips attacking and this is decremented each beat.
   *
   * spec: approved Q1 — MINI_BOSS attack sets stunBeatsRemaining = 1 on a
   * random alive hero. Initialized to 0. Decremented at beat resolution
   * before the hero's attack is considered.
   */
  stunBeatsRemaining: number;
}

/** Raid outcome once the simulation ends. */
export type RaidOutcome = 'BOSS_DEFEATED' | 'ALL_HEROES_DEAD' | 'IN_PROGRESS';

// ---------------------------------------------------------------------------
// Event payloads emitted by RaidEngine
// ---------------------------------------------------------------------------

/** Emitted when a hero takes damage from a mob or boss. */
export interface HeroDamagedEvent {
  heroIndex: number;
  damage: number;
  source: 'MOB' | 'BOSS';
}

/** Emitted when a hero dies. */
export interface HeroDeathEvent {
  heroIndex: number;
  /** Beat count before respawn. */
  respawnBeats: number;
}

/** Emitted when a hero respawns. */
export interface HeroRespawnEvent {
  heroIndex: number;
  hpRestored: number;
}

/** Emitted when a hero attacks (beat resolution). */
export interface HeroAttackEvent {
  heroIndex: number;
  /** Hero deals to mob or boss directly if no mobs alive. */
  target: 'MOB' | 'BOSS';
  damage: number;
  /** Mob id if target = MOB. */
  mobId?: number;
}

/** Emitted when the boss takes damage from the hero group collectively. */
export interface BossDamagedEvent {
  totalDamage: number;
  newHp: number;
}

/** Emitted when a mob takes damage. */
export interface MobDamagedEvent {
  mobId: number;
  damage: number;
  newHp: number;
}

/** Emitted when a mob dies (kill shot). */
export interface MobDeathEvent {
  mobId: number;
  type: MobType;
  /** Hero index that landed the kill shot. */
  killerHeroIndex: number;
  rpAwarded: number;
}

/** Emitted when a new wave spawns. */
export interface WaveSpawnEvent {
  waveIndex: number;
  mobs: readonly MobState[];
  /** Optional label from WaveConfig (e.g., "Goblins skitter through the gate!") */
  label?: string;
}

/** Emitted each beat with scoring context for the event feed. */
export interface BeatEvent {
  beatNumber: number;
  heroAttacks: readonly HeroAttackEvent[];
  totalDamageDealt: number;
}

/** Emitted when the raid ends. */
export interface RaidEndEvent {
  outcome: 'BOSS_DEFEATED' | 'ALL_HEROES_DEAD';
  elapsedSeconds: number;
  totalFp: number;
  totalRp: number;
  /**
   * IDs of all quests that were completed during this raid.
   * Empty array when no quests were active or none were completed.
   * spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives)
   */
  completedQuestIds: readonly string[];
}

/** Emitted each beat with a human-readable scoring description. */
export interface ScoreEvent {
  description: string;
}

/**
 * Emitted when a LARGE or MINI_BOSS mob performs a zone attack.
 * Zone: 0=LEFT, 1=CENTER, 2=RIGHT.
 * spec: combat-tuning sprint — zone attack visuals
 */
export interface MobZoneAttackEvent {
  mobId: number;
  zone: 0 | 1 | 2;
  targetHeroIndex: number;
}

/**
 * Emitted when the boss performs a row wave attack during rage phase.
 * spec: combat-tuning sprint — boss row wave attacks
 */
export interface BossRowAttackEvent {
  row: 'MELEE' | 'RANGED';
  heroCount: number;
}

/**
 * Emitted when the final wave triggers — the boss makes their dramatic entrance.
 * Scene subscribes to play the entrance animation.
 * spec: design/gdd/raid-arena.md §3.2 (final wave = boss enters)
 */
export interface BossEnterEvent {
  /** Boss display name from RaidEngineConfig.bossName. */
  bossName: string;
}

/**
 * Emitted when a quest or prop bet resolves as a hit during _resolveBeat().
 * Scene subscribes to push a celebratory feed line and apply bonus damage.
 *
 * Quests and prop bets share this single event type — both award bonus damage
 * and surface the same feed line treatment. The `source` field lets the scene
 * differentiate if needed (e.g., for different colours or icons).
 *
 * spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives / Quest Hooks + Prop Bets)
 */
export interface QuestCompleteEvent {
  /** Quest or prop bet id. */
  id: string;
  /** Short display title (e.g. "Triple Threat" or "Allen 250+ pass yds"). */
  title: string;
  /** Flat bonus damage applied to the boss at the moment of resolution. */
  bonusDamage: number;
  /** RP bonus awarded to the player hero on resolution. */
  rpReward: number;
  /** Whether this came from a quest or a prop bet. */
  source: 'QUEST' | 'PROP_BET';
}

// ---------------------------------------------------------------------------
// RaidEngine
// ---------------------------------------------------------------------------

/**
 * Pure simulation engine for the Raid Arena.
 *
 * No PixiJS — no rendering concerns. All output through typed callbacks.
 *
 * @example
 * ```ts
 * const cfg: RaidEngineConfig = { ... };
 * const engine = new RaidEngine(cfg);
 * engine.onBeat = (e) => updateEventFeed(e);
 * engine.onBossDamaged = (e) => updateHpBar(e.newHp);
 * // In scene update:
 * engine.update(ticker.deltaMS / 1000);
 * ```
 */
export class RaidEngine {
  // -------------------------------------------------------------------------
  // Config
  // -------------------------------------------------------------------------

  private readonly _cfg: RaidEngineConfig;

  // -------------------------------------------------------------------------
  // Simulation time
  // -------------------------------------------------------------------------

  /** Raw elapsed seconds (unscaled). */
  private _elapsedSeconds: number = 0;

  /** Current speed multiplier (1x, 2x, 4x). Changed by scene via setSpeed(). */
  private _speedMultiplier: number = 1;

  /**
   * Game activity multiplier (0.0–1.0). Controls how fast beats accumulate.
   * Set by the scene based on active NFL games:
   *   0.0 = no games (dead hour, combat paused)
   *   0.57 = 4 games (afternoon)
   *   1.0 = 7 games (morning, full speed)
   *   0.14 = 1 game (SNF, slow trickle)
   */
  private _gameActivityMultiplier: number = 1.0;

  /** Scaled seconds accumulated since last beat. */
  private _beatAccumulator: number = 0;

  /** Scaled seconds accumulated since last mob attack tick. */
  private _mobTickAccumulator: number = 0;

  /** Total beats fired so far. */
  private _beatCount: number = 0;

  // -------------------------------------------------------------------------
  // Entity state
  // -------------------------------------------------------------------------

  private readonly _heroes: HeroState[];
  private readonly _activeMobs: MobState[] = [];
  private _bossHp: number;
  private _currentWaveIndex: number = 0;
  private _outcome: RaidOutcome = 'IN_PROGRESS';
  private _nextMobId: number = 1;

  /** Whether the boss rage phase has started (no new waves, boss attacks heroes). */
  private _bossRageActive: boolean = false;

  // -------------------------------------------------------------------------
  // Quest / prop-bet tracking
  // -------------------------------------------------------------------------

  /**
   * Prop bets that have not yet been evaluated (still pending resolution).
   * Populated from config.activePropBets at construction. Each bet is removed
   * from this set once it fires (hit=true) or is ruled out (hit=false and
   * evaluated). Because PropBet.hit is pre-resolved from real-world data, we
   * fire hits as soon as the bet is evaluated on the first qualifying beat.
   * spec: design/gdd/raidball-hero-system.md §4 (Prop Bets)
   */
  private _unresolvedPropBets: PropBet[];

  /**
   * Quest ids that have not yet been completed. Used to guard against
   * double-firing the same quest multiple times across beats.
   * spec: design/gdd/raidball-hero-system.md §4 (Quest Hooks)
   */
  private _unresolvedQuestIds: Set<string>;

  /**
   * Quest ids that completed during this raid. Included in RaidEndEvent so
   * the results screen can surface them.
   * spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives)
   */
  private _completedQuestIds: string[] = [];

  // -------------------------------------------------------------------------
  // Callbacks (scene subscribes)
  // -------------------------------------------------------------------------

  /** Called each time a beat resolves (hero attack phase). */
  public onBeat: ((e: BeatEvent) => void) | undefined;

  /** Called when a hero takes damage. */
  public onHeroDamaged: ((e: HeroDamagedEvent) => void) | undefined;

  /** Called when a hero dies. */
  public onHeroDeath: ((e: HeroDeathEvent) => void) | undefined;

  /** Called when a hero respawns. */
  public onHeroRespawn: ((e: HeroRespawnEvent) => void) | undefined;

  /** Called when the boss takes aggregate damage in a beat. */
  public onBossDamaged: ((e: BossDamagedEvent) => void) | undefined;

  /** Called when a mob takes damage. */
  public onMobDamaged: ((e: MobDamagedEvent) => void) | undefined;

  /** Called when a mob dies (kill shot). */
  public onMobDeath: ((e: MobDeathEvent) => void) | undefined;

  /** Called when a new wave spawns. */
  public onWaveSpawn: ((e: WaveSpawnEvent) => void) | undefined;

  /** Called when the raid ends. */
  public onRaidEnd: ((e: RaidEndEvent) => void) | undefined;

  /** Called each beat with a human-readable event description for the feed. */
  public onScoreEvent: ((e: ScoreEvent) => void) | undefined;

  /**
   * Called when a hero attacks (driven by FP events, not beats).
   * Scene subscribes to fire projectile visuals.
   * spec: combat-tuning sprint — FP-event-driven combat
   */
  public onHeroAttack: ((e: HeroAttackEvent) => void) | undefined;

  /**
   * Called when a LARGE/MINI_BOSS mob performs a zone attack.
   * Scene subscribes to flash the affected zone.
   */
  public onMobZoneAttack: ((e: MobZoneAttackEvent) => void) | undefined;

  /**
   * Called when the boss performs a row wave attack during rage.
   * Scene subscribes to flash the affected row.
   */
  public onBossRowAttack: ((e: BossRowAttackEvent) => void) | undefined;

  /**
   * Called when the final wave spawns — the boss enters the arena.
   * Fired once per raid, immediately before onWaveSpawn for the last wave.
   * spec: approved Q4 — engine emits, scene handles dramatic entrance.
   */
  public onBossEnter: ((e: BossEnterEvent) => void) | undefined;

  /**
   * Called when a quest or prop bet resolves as a hit during _resolveBeat().
   * Scene subscribes to push a celebratory feed line.
   * spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives)
   */
  public onQuestComplete: ((e: QuestCompleteEvent) => void) | undefined;

  // -------------------------------------------------------------------------
  // Construction
  // -------------------------------------------------------------------------

  /**
   * @param config - All tunable values. No gameplay values are hardcoded here.
   *
   * @example
   * ```ts
   * const engine = new RaidEngine(DEFAULT_RAID_CONFIG);
   * ```
   */
  constructor(config: RaidEngineConfig) {
    this._cfg = config;
    this._bossHp = config.bossMaxHp;

    // Initialise quest / prop-bet tracking from config
    this._unresolvedPropBets = config.activePropBets ? [...config.activePropBets] : [];
    this._unresolvedQuestIds = new Set(config.activeQuests?.map((q) => q.id) ?? []);
    this._completedQuestIds = [];

    // Build hero state from config
    this._heroes = config.heroes.map((h) => ({
      index: h.index,
      label: h.label,
      maxHp: h.maxHp,
      hp: h.maxHp,
      alive: true,
      deathCount: 0,
      respawnBeatsRemaining: 0,
      fightPoints: 0,
      raidPoints: 0,
      killStreak: 0,
      killShotsTotal: 0,
      stunBeatsRemaining: 0,
      isPlayer: h.isPlayer,
      attackMultiplier: h.attackMultiplier,
    }));

    // Spawn the first wave immediately
    this._spawnWave();
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Change simulation speed. Values outside [1, 2, 4] are clamped but allowed.
   *
   * @example
   * ```ts
   * engine.setSpeed(2); // 2x fast-forward
   * ```
   */
  setSpeed(multiplier: number): void {
    this._speedMultiplier = Math.max(1, multiplier);
  }

  /**
   * Inject a single NFL timeline event into the simulation.
   *
   * Called by the scene each beat after receiving onBeat, using the pre-built
   * NflTimelineEvent map from NflEventGenerator. The event awards FP to the
   * relevant hero and deals damage to the current target (mob or boss).
   *
   * spec: design/gdd/raid-arena.md §3.4 (Dual Point System — FP as weapon damage)
   * spec: approved Q2 — public method on RaidEngine, scene feeds events.
   *
   * @param heroIndex   - Engine hero index (0–19).
   * @param fp          - Fantasy points to award (added to hero.fightPoints).
   * @param damage      - Damage to deal to current target (mob or boss).
   * @param targetsBoss - If true, damage bypasses mobs and hits boss directly.
   *
   * @example
   * ```ts
   * // In scene onBeat handler:
   * const events = timeline.get(e.beatNumber) ?? [];
   * for (const ev of events) {
   *   engine.applyTimelineEvent(ev.heroIndex, ev.fp, ev.damage, ev.targetsBoss);
   * }
   * ```
   */
  applyTimelineEvent(
    heroIndex: number,
    fp: number,
    damage: number,
    targetsBoss: boolean,
  ): void {
    if (this._outcome !== 'IN_PROGRESS') return;

    const hero = this._heroes[heroIndex];
    if (hero === undefined || !hero.alive) return;

    // Award FP to the hero (FP is ALWAYS awarded even if stunned)
    hero.fightPoints += fp;

    // Stunned heroes receive FP but cannot attack
    if (hero.stunBeatsRemaining > 0) return;

    // Deal damage to boss directly, or to a random mob otherwise
    if (targetsBoss || this._activeMobs.length === 0) {
      this._applyDamageToBoss(damage);
      this.onHeroAttack?.({
        heroIndex,
        target: 'BOSS',
        damage,
      });
    } else {
      const target = this._pickMobTarget(heroIndex);
      if (target !== undefined) {
        const killed = this._applyDamageToMob(target, damage, heroIndex);
        if (!killed) {
          this.onMobDamaged?.({ mobId: target.id, damage, newHp: target.hp });
        }
        this.onHeroAttack?.({
          heroIndex,
          target: 'MOB',
          damage,
          mobId: target.id,
        });
      }
    }
  }

  /** Current speed multiplier. */
  get speedMultiplier(): number {
    return this._speedMultiplier;
  }

  /** Boss current HP (0–maxBossHp). */
  get bossHp(): number {
    return this._bossHp;
  }

  /** Boss max HP. */
  get bossMaxHp(): number {
    return this._cfg.bossMaxHp;
  }

  /**
   * Boss display name (data-driven from RaidEngineConfig.bossName).
   * Defaults to 'THE WARDEN' when not set in config.
   */
  get bossName(): string {
    return this._cfg.bossName ?? 'THE WARDEN';
  }

  /** Expose config for wave generator to read base values. */
  get config(): Readonly<RaidEngineConfig> {
    return this._cfg;
  }

  /**
   * Replace the wave sequence at runtime (before combat starts).
   * Used by dynamic wave generator after NFL timeline is known.
   */
  replaceWaves(newWaves: readonly WaveConfig[]): void {
    (this._cfg as { waves: readonly WaveConfig[] }).waves = newWaves;
    this._currentWaveIndex = 0;
    this._activeMobs.length = 0;
    this._spawnWave();
  }

  /** Elapsed real-time seconds (unscaled). */
  get elapsedSeconds(): number {
    return this._elapsedSeconds;
  }

  /** Current raid outcome. */
  get outcome(): RaidOutcome {
    return this._outcome;
  }

  /** Read-only snapshot of all hero states. */
  get heroes(): readonly HeroState[] {
    return this._heroes;
  }

  /** Read-only snapshot of active mobs. */
  get activeMobs(): readonly MobState[] {
    return this._activeMobs;
  }

  /** Total FP for the player hero (index resolved from config). */
  get playerFp(): number {
    return this._playerHero()?.fightPoints ?? 0;
  }

  /** Total RP for the player hero. */
  get playerRp(): number {
    return this._playerHero()?.raidPoints ?? 0;
  }

  /**
   * Advance the simulation by deltaSeconds (real time, unscaled).
   * Call this from scene.update() every frame.
   *
   * @param deltaSeconds - Frame time in real seconds (ticker.deltaMS / 1000).
   */
  update(deltaSeconds: number): void {
    if (this._outcome !== 'IN_PROGRESS') return;

    const scaled = deltaSeconds * this._speedMultiplier;
    this._elapsedSeconds += scaled; // NFL-time always advances (clock keeps ticking)

    // Combat pacing: scale beat accumulation by game activity.
    // During dead hour (multiplier = 0), no beats fire — combat is paused.
    // During morning (multiplier = 1.0), beats fire at full rate.
    // During SNF (multiplier ~0.14), beats fire slowly.
    const combatScaled = scaled * this._gameActivityMultiplier;

    // Beat accumulator — only advances when games are active
    this._beatAccumulator += combatScaled;
    if (this._beatAccumulator >= this._cfg.beatIntervalSeconds) {
      this._beatAccumulator -= this._cfg.beatIntervalSeconds;
      this._resolveBeat();
      if (this._outcome !== 'IN_PROGRESS') return;
    }

    // Mob attack tick accumulator — also paused when no games
    this._mobTickAccumulator += combatScaled;
    if (this._mobTickAccumulator >= this._cfg.mobAttackIntervalSeconds) {
      this._mobTickAccumulator -= this._cfg.mobAttackIntervalSeconds;
      this._resolveMobAttacks();
      if (this._outcome !== 'IN_PROGRESS') return;
    }

    // Check time-based end condition
    this._checkEndCondition();
  }

  // -------------------------------------------------------------------------
  // Beat resolution (hero attack phase)
  // -------------------------------------------------------------------------

  /**
   * Fire a full beat:
   *   1. Decrement stun timers.
   *   2. Decrement respawn timers; heroes respawn if timer hits 0.
   *   3. RP survival bonus awarded.
   *   4. Wave advance check.
   *   5. Boss rage check.
   *   6. End condition check.
   *
   * NOTE: Heroes do NOT attack on beats. Hero attacks are driven exclusively
   * by NFL FP events via applyTimelineEvent(). The beat exists for bookkeeping
   * (respawns, RP, waves) and as the clock tick for the scene to inject
   * timeline events.
   *
   * spec: combat-tuning sprint — FP-event-driven combat
   */
  private _resolveBeat(): void {
    this._beatCount++;

    // Decrement stun timers (stunned heroes miss FP attacks this beat)
    for (const hero of this._heroes) {
      if (hero.alive && hero.stunBeatsRemaining > 0) {
        hero.stunBeatsRemaining--;
      }
    }

    // Decrement respawn timers
    for (const hero of this._heroes) {
      if (!hero.alive && hero.respawnBeatsRemaining > 0) {
        hero.respawnBeatsRemaining--;
        if (hero.respawnBeatsRemaining === 0) {
          this._respawnHero(hero);
        }
      }
    }

    // RP survival bonus for alive heroes (stops after boss defeated)
    if (!this._bossDefeated) {
      for (const hero of this._heroes) {
        if (hero.alive) {
          hero.raidPoints += this._cfg.rpSurvivalPerBeat;
          if (this._bossHp < this._cfg.bossMaxHp * 0.5) {
            hero.raidPoints += this._cfg.rpBossLowHpBonus;
          }
        }
      }
    }

    // ── Quest / prop-bet evaluation ─────────────────────────────────────────
    // Evaluate each beat so hits surface as soon as their condition is met.
    // spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives)

    const bonusDmg = this._cfg.questBonusDamage ?? 0;

    // Prop bets: pre-resolved from real-world data (PropBet.hit). Fire every
    // pending bet that has hit=true on its first evaluated beat, then remove it.
    const stillPendingBets: PropBet[] = [];
    for (const bet of this._unresolvedPropBets) {
      if (bet.hit) {
        // Award RP to the player hero
        const player = this._playerHero();
        if (player !== undefined) {
          player.raidPoints += bet.rpReward;
        }
        // Apply bonus damage to the boss
        if (bonusDmg > 0) {
          this._applyDamageToBoss(bonusDmg);
        }
        this._completedQuestIds.push(bet.id);
        this.onQuestComplete?.({
          id: bet.id,
          title: bet.title,
          bonusDamage: bonusDmg,
          rpReward: bet.rpReward,
          source: 'PROP_BET',
        });
        this.onScoreEvent?.({
          description: `PROP BET HIT: ${bet.title} +${bet.rpReward} RP`,
        });
        // Consumed — do not add back to pending list
      } else {
        stillPendingBets.push(bet);
      }
    }
    this._unresolvedPropBets = stillPendingBets;

    // Quests: evaluate known condition-based quests each beat.
    // Quests whose conditions cannot be checked at runtime are skipped here
    // and must be resolved externally (e.g., no_respawn resolved in _endRaid).
    if (this._unresolvedQuestIds.size > 0 && this._cfg.activeQuests !== undefined) {
      for (const quest of this._cfg.activeQuests) {
        if (!this._unresolvedQuestIds.has(quest.id)) continue;

        const hit = this._evaluateQuest(quest.id);
        if (hit) {
          this._unresolvedQuestIds.delete(quest.id);
          const player = this._playerHero();
          if (player !== undefined) {
            player.raidPoints += quest.rpReward;
          }
          if (bonusDmg > 0) {
            this._applyDamageToBoss(bonusDmg);
          }
          this._completedQuestIds.push(quest.id);
          this.onQuestComplete?.({
            id: quest.id,
            title: quest.title,
            bonusDamage: bonusDmg,
            rpReward: quest.rpReward,
            source: 'QUEST',
          });
          this.onScoreEvent?.({
            description: `QUEST COMPLETE: ${quest.title} +${quest.rpReward} RP`,
          });
        }
      }
    }
    // ────────────────────────────────────────────────────────────────────────

    // Check if we need to spawn next wave
    if (this._activeMobs.length === 0 && !this._bossRageActive) {
      this._advanceWave();
    }

    // Boss rage at 50% HP
    if (!this._bossRageActive && this._bossHp <= this._cfg.bossMaxHp * 0.5) {
      this._bossRageActive = true;
      this.onScoreEvent?.({ description: 'BOSS RAGE ACTIVATED!' });
    }

    // Emit beat event (no hero attacks — those come from FP events now)
    this.onBeat?.({
      beatNumber: this._beatCount,
      heroAttacks: [],
      totalDamageDealt: 0,
    });

    // Build score event description
    const aliveHeroes = this._heroes.filter((h) => h.alive).length;
    this.onScoreEvent?.({
      description: `Beat ${this._beatCount}: ${aliveHeroes} heroes, ${this._activeMobs.length} mobs remain`,
    });

    this._checkEndCondition();
  }

  // -------------------------------------------------------------------------
  // Mob attack tick
  // -------------------------------------------------------------------------

  /**
   * Fire mob attacks against heroes.
   *
   * Attack patterns by mob type:
   *   SMALL    — random individual hero (any row)
   *   MEDIUM   — random individual hero (any row)
   *   LARGE    — zone attack: pick LEFT/CENTER/RIGHT, hit 1 random hero in zone
   *   MINI_BOSS — zone attack + 30% stun chance on target
   *   BOSS (rage) — row wave: pick MELEE or RANGED row, hit ALL alive in row
   *
   * Zone mapping: LEFT = slots 0–3,10–13 | CENTER = 4–6,14–16 | RIGHT = 7–9,17–19
   *
   * spec: combat-tuning sprint — dynamic mob targeting
   */
  private _resolveMobAttacks(): void {
    const aliveHeroes = this._heroes.filter((h) => h.alive);
    if (aliveHeroes.length === 0) { this._checkEndCondition(); return; }

    for (const mob of this._activeMobs) {
      let dmg: number;
      switch (mob.type) {
        case 'SMALL':
          dmg = this._cfg.smallMobDamage;
          break;
        case 'MEDIUM':
          dmg = this._cfg.mediumDamage;
          break;
        case 'LARGE':
          dmg = this._cfg.largeDamage;
          break;
        case 'MINI_BOSS':
          dmg = this._cfg.miniBossDamage;
          break;
        default:
          dmg = this._cfg.smallMobDamage;
      }

      if (mob.type === 'LARGE' || mob.type === 'MINI_BOSS') {
        // Zone attack: pick a random zone (LEFT/CENTER/RIGHT)
        const zone = Math.floor(Math.random() * 3) as 0 | 1 | 2;
        const zoneHeroes = aliveHeroes.filter((h) => this._heroZone(h.index) === zone);
        if (zoneHeroes.length > 0) {
          const target = zoneHeroes[Math.floor(Math.random() * zoneHeroes.length)]!;
          this._applyDamageToHero(target, dmg, 'MOB');
          this.onMobZoneAttack?.({ mobId: mob.id, zone, targetHeroIndex: target.index });
        } else {
          // Fallback: hit any random alive hero if zone is empty
          const target = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)]!;
          this._applyDamageToHero(target, dmg, 'MOB');
        }

        // MINI_BOSS stun: 30% chance to stun the target
        if (mob.type === 'MINI_BOSS' && Math.random() < 0.3) {
          const stunTarget = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
          if (stunTarget !== undefined && stunTarget.stunBeatsRemaining === 0) {
            stunTarget.stunBeatsRemaining = 1;
            this.onScoreEvent?.({
              description: `⚡ ${stunTarget.label} STUNNED by Mini-Boss!`,
            });
          }
        }
      } else {
        // SMALL & MEDIUM: random individual hero (any row)
        const target = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)]!;
        this._applyDamageToHero(target, dmg, 'MOB');
      }
    }

    // Boss rage: row wave attack — pick MELEE or RANGED, hit ALL alive in that row
    if (this._bossRageActive) {
      const targetRow = Math.random() < 0.5 ? 'MELEE' : 'RANGED';
      const rowHeroes = aliveHeroes.filter((h) =>
        targetRow === 'MELEE' ? h.index < 10 : h.index >= 10,
      );
      if (rowHeroes.length > 0) {
        for (const hero of rowHeroes) {
          this._applyDamageToHero(hero, this._cfg.bossDamagePerTick, 'BOSS');
        }
        this.onBossRowAttack?.({ row: targetRow, heroCount: rowHeroes.length });
        this.onScoreEvent?.({
          description: `💀 BOSS wave attack hits ${rowHeroes.length} ${targetRow} heroes!`,
        });
      } else {
        // If chosen row is empty, hit the other row
        const otherRow = aliveHeroes.filter((h) =>
          targetRow === 'MELEE' ? h.index >= 10 : h.index < 10,
        );
        for (const hero of otherRow) {
          this._applyDamageToHero(hero, this._cfg.bossDamagePerTick, 'BOSS');
        }
      }
    }

    this._checkEndCondition();
  }

  /**
   * Determine which zone a hero belongs to.
   * LEFT=0 (slots 0–3, 10–13), CENTER=1 (4–6, 14–16), RIGHT=2 (7–9, 17–19)
   */
  private _heroZone(index: number): 0 | 1 | 2 {
    const slot = index % 10;
    if (slot <= 3) return 0; // LEFT
    if (slot <= 6) return 1; // CENTER
    return 2;                // RIGHT
  }

  // -------------------------------------------------------------------------
  // Damage application helpers
  // -------------------------------------------------------------------------

  /**
   * Apply damage to a hero. Emits HeroDamagedEvent and HeroDeathEvent if killed.
   */
  private _applyDamageToHero(
    hero: HeroState,
    damage: number,
    source: 'MOB' | 'BOSS',
  ): void {
    if (!hero.alive) return;

    hero.hp = Math.max(0, hero.hp - damage);
    this.onHeroDamaged?.({ heroIndex: hero.index, damage, source });

    if (hero.hp === 0) {
      this._killHero(hero);
    }
  }

  /**
   * Apply damage to a mob. Returns true if the mob died.
   * Emits MobDamagedEvent and MobDeathEvent (kill shot) on death.
   */
  private _applyDamageToMob(mob: MobState, damage: number, attackerIndex: number): boolean {
    mob.hp = Math.max(0, mob.hp - damage);

    if (mob.hp === 0) {
      // Kill shot!
      let rpBase: number;
      switch (mob.type) {
        case 'SMALL': rpBase = this._cfg.rpKillSmall; break;
        case 'MEDIUM': rpBase = this._cfg.rpKillMedium; break;
        case 'LARGE': rpBase = this._cfg.rpKillLarge; break;
        case 'MINI_BOSS': rpBase = this._cfg.rpKillMiniBoss; break;
        default: rpBase = this._cfg.rpKillSmall;
      }
      const attacker = this._heroes[attackerIndex];
      // RP stops accumulating after boss is defeated
      let rpAwarded = this._bossDefeated ? 0 : rpBase;

      if (attacker !== undefined) {
        attacker.killStreak++;
        attacker.killShotsTotal++;
        if (!this._bossDefeated && attacker.killStreak > 0 && attacker.killStreak % 3 === 0) {
          rpAwarded += this._cfg.rpKillStreak;
          this.onScoreEvent?.({
            description: `${attacker.label} KILL STREAK x${attacker.killStreak}! +${this._cfg.rpKillStreak} RP`,
          });
        }
        attacker.raidPoints += rpAwarded;
      }

      this.onMobDeath?.({
        mobId: mob.id,
        type: mob.type,
        killerHeroIndex: attackerIndex,
        rpAwarded,
      });

      this.onScoreEvent?.({
        description: `Kill Shot! ${attacker?.label ?? '?'} slays ${mob.type} mob (+${rpAwarded} RP)`,
      });

      // Remove from active mobs
      const idx = this._activeMobs.indexOf(mob);
      if (idx !== -1) {
        this._activeMobs.splice(idx, 1);
      }

      // Apply damage to boss if was last mob
      if (this._activeMobs.length === 0 && !this._bossRageActive) {
        // Overflow damage hits boss
        this._applyDamageToBoss(damage);
      }

      return true;
    }

    return false;
  }

  /**
   * Apply damage to the boss. Emits BossDamagedEvent.
   */
  private _applyDamageToBoss(damage: number): void {
    if (this._bossHp <= 0) return;
    this._bossHp = Math.max(0, this._bossHp - damage);
    this.onBossDamaged?.({ totalDamage: damage, newHp: this._bossHp });

    if (this._bossHp === 0 && !this._bossDefeated) {
      // Boss dies but raid CONTINUES — FP keeps counting, RP stops
      this._bossDefeated = true;
      this._bossRageActive = false;
      this.onScoreEvent?.({ description: '🏆 BOSS DEFEATED! FP continues until time expires...' });
    }
  }

  // -------------------------------------------------------------------------
  // Hero lifecycle
  // -------------------------------------------------------------------------

  private _killHero(hero: HeroState): void {
    hero.alive = false;
    hero.deathCount++;
    hero.killStreak = 0; // reset streak on death

    const beatsUntilRespawn = hero.deathCount === 1
      ? this._cfg.respawnBeatsFirst
      : this._cfg.respawnBeatsSubsequent;

    hero.respawnBeatsRemaining = beatsUntilRespawn;

    this.onHeroDeath?.({ heroIndex: hero.index, respawnBeats: beatsUntilRespawn });
    this.onScoreEvent?.({ description: `${hero.label} has fallen! Respawn in ${beatsUntilRespawn} beats` });
  }

  private _respawnHero(hero: HeroState): void {
    hero.alive = true;
    hero.hp = Math.round(hero.maxHp * this._cfg.respawnHpFraction);
    hero.respawnBeatsRemaining = 0;

    this.onHeroRespawn?.({ heroIndex: hero.index, hpRestored: hero.hp });
    this.onScoreEvent?.({ description: `${hero.label} respawns with ${hero.hp} HP!` });
  }

  // -------------------------------------------------------------------------
  // Wave management
  // -------------------------------------------------------------------------

  private _spawnWave(): void {
    const waveCfg = this._cfg.waves[this._currentWaveIndex];
    if (waveCfg === undefined) return;

    // BOSS_MOB wave — triggers boss entrance and rage phase, no MobState
    if (waveCfg.mobType === 'BOSS_MOB') {
      this._bossRageActive = true;
      this.onBossEnter?.({ bossName: this.bossName });
      this.onScoreEvent?.({
        description: waveCfg.label ?? `${this.bossName} descends!`,
      });
      return;
    }

    // Resolve HP per mob type
    const hpForType: Record<string, number> = {
      SMALL: this._cfg.smallMobHp,
      MEDIUM: this._cfg.mediumMobHp,
      LARGE: this._cfg.largeMobHp,
      MINI_BOSS: this._cfg.miniBossHp,
    };
    const mobHp = hpForType[waveCfg.mobType] ?? this._cfg.smallMobHp;

    const newMobs: MobState[] = [];
    for (let i = 0; i < waveCfg.count; i++) {
      const mob: MobState = {
        id: this._nextMobId++,
        type: waveCfg.mobType,
        maxHp: mobHp,
        hp: mobHp,
        column: i % 10,
      };
      newMobs.push(mob);
      this._activeMobs.push(mob);
    }

    this.onWaveSpawn?.({
      waveIndex: this._currentWaveIndex,
      mobs: newMobs,
      label: waveCfg.label,
    });

    this.onScoreEvent?.({
      description: waveCfg.label ?? `Wave ${this._currentWaveIndex + 1} incoming! (${newMobs.length} mobs)`,
    });
  }

  private _advanceWave(): void {
    this._currentWaveIndex++;
    if (this._currentWaveIndex < this._cfg.waves.length) {
      this._spawnWave();
    }
    // If all waves exhausted and no mobs, hero attacks go straight to boss
  }

  // -------------------------------------------------------------------------
  // Targeting helpers
  // -------------------------------------------------------------------------

  /**
   * Pick a random mob target for a hero.
   * spec: combat-tuning sprint — random targeting feels more dynamic.
   */
  private _pickMobTarget(_heroIndex: number): MobState | undefined {
    if (this._activeMobs.length === 0) return undefined;
    return this._activeMobs[Math.floor(Math.random() * this._activeMobs.length)];
  }

  // _pickHeroTarget removed — mobs now use random/zone/row targeting
  // spec: combat-tuning sprint

  // -------------------------------------------------------------------------
  // End conditions
  // -------------------------------------------------------------------------

  /** Optional max duration in NFL-seconds. Raid auto-ends when reached. */
  private _maxDurationSeconds: number = 43200; // 12 hours default

  /** Set max duration (called by scene when wiring up the 12hr NFL window). */
  setMaxDuration(seconds: number): void {
    this._maxDurationSeconds = seconds;
  }

  /**
   * Set the game activity multiplier. Called by the scene each frame
   * based on how many NFL games are currently active.
   * 0.0 = paused (dead hour), 1.0 = full speed (morning slate).
   */
  setGameActivity(multiplier: number): void {
    this._gameActivityMultiplier = Math.max(0, Math.min(1, multiplier));
  }

  /** Whether combat is currently paused due to no active games. */
  get isCombatPaused(): boolean {
    return this._gameActivityMultiplier <= 0.001;
  }

  /** Whether the boss has been defeated (FP continues, RP stops). */
  private _bossDefeated: boolean = false;

  /** Whether the boss is defeated (for external queries). */
  get bossDefeated(): boolean {
    return this._bossDefeated;
  }

  private _checkEndCondition(): void {
    if (this._outcome !== 'IN_PROGRESS') return;

    // Boss defeated — mark it but DON'T end the raid yet.
    // FP continues counting until time expires. RP stops.
    if (this._bossHp <= 0 && !this._bossDefeated) {
      this._bossDefeated = true;
      this._bossRageActive = false;
      this.onScoreEvent?.({ description: '🏆 BOSS DEFEATED! FP continues until time expires...' });
    }

    const allDead = this._heroes.every((h) => !h.alive);
    if (allDead && !this._bossDefeated) {
      this._endRaid('ALL_HEROES_DEAD');
      return;
    }

    // Time-based end: when NFL clock expires, finalize the raid
    if (this._elapsedSeconds >= this._maxDurationSeconds) {
      this._endRaid(this._bossDefeated ? 'BOSS_DEFEATED' : 'ALL_HEROES_DEAD');
    }
  }

  private _endRaid(outcome: 'BOSS_DEFEATED' | 'ALL_HEROES_DEAD'): void {
    if (this._outcome !== 'IN_PROGRESS') return;
    this._outcome = outcome;

    // ── End-of-raid quest resolution ────────────────────────────────────────
    // Evaluate quests that can only be checked once the raid is fully over.
    // spec: design/gdd/raidball-hero-system.md §4 (Meta Objectives)

    const bonusDmg = this._cfg.questBonusDamage ?? 0;

    if (this._cfg.activeQuests !== undefined) {
      // no_respawn: complete the raid with zero hero respawns (deathCount = 0 for all)
      if (
        this._unresolvedQuestIds.has('no_respawn') &&
        outcome === 'BOSS_DEFEATED' &&
        this._heroes.every((h) => h.deathCount === 0)
      ) {
        const quest = this._cfg.activeQuests.find((q) => q.id === 'no_respawn');
        if (quest !== undefined) {
          this._unresolvedQuestIds.delete('no_respawn');
          const player = this._playerHero();
          if (player !== undefined) {
            player.raidPoints += quest.rpReward;
          }
          this._completedQuestIds.push(quest.id);
          this.onQuestComplete?.({
            id: quest.id,
            title: quest.title,
            bonusDamage: bonusDmg,
            rpReward: quest.rpReward,
            source: 'QUEST',
          });
          this.onScoreEvent?.({
            description: `QUEST COMPLETE: ${quest.title} +${quest.rpReward} RP`,
          });
        }
      }

      // speed_run: boss defeated in under 3 minutes (180 seconds)
      if (
        this._unresolvedQuestIds.has('speed_run') &&
        outcome === 'BOSS_DEFEATED' &&
        this._elapsedSeconds < 180
      ) {
        const quest = this._cfg.activeQuests.find((q) => q.id === 'speed_run');
        if (quest !== undefined) {
          this._unresolvedQuestIds.delete('speed_run');
          const player = this._playerHero();
          if (player !== undefined) {
            player.raidPoints += quest.rpReward;
          }
          this._completedQuestIds.push(quest.id);
          this.onQuestComplete?.({
            id: quest.id,
            title: quest.title,
            bonusDamage: bonusDmg,
            rpReward: quest.rpReward,
            source: 'QUEST',
          });
          this.onScoreEvent?.({
            description: `QUEST COMPLETE: ${quest.title} +${quest.rpReward} RP`,
          });
        }
      }
    }
    // ────────────────────────────────────────────────────────────────────────

    const player = this._playerHero();
    this.onRaidEnd?.({
      outcome,
      elapsedSeconds: this._elapsedSeconds,
      totalFp: player?.fightPoints ?? 0,
      totalRp: player?.raidPoints ?? 0,
      completedQuestIds: [...this._completedQuestIds],
    });
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private _playerHero(): HeroState | undefined {
    return this._heroes.find((h) => h.isPlayer);
  }

  // -------------------------------------------------------------------------
  // Quest condition evaluator
  // -------------------------------------------------------------------------

  /**
   * Evaluate whether a single quest condition is currently satisfied.
   *
   * Only quests whose conditions can be checked at runtime (from engine state)
   * are handled here. Quests that depend on loadout configuration (full_team,
   * budget_20, five_stars, etc.) should be pre-resolved by the scene before
   * the raid starts, or resolved in _endRaid for end-of-raid checks.
   *
   * Returns true when the condition is met for the first time, false otherwise.
   *
   * spec: design/gdd/raidball-hero-system.md §4 (Quest Hooks)
   */
  private _evaluateQuest(questId: string): boolean {
    switch (questId) {
      case 'survive_wave1':
        // Wave 1 survived = we are on wave index >= 1 and at least one hero is alive
        return (
          this._currentWaveIndex >= 1 &&
          this._heroes.some((h) => h.alive)
        );

      case 'kill_streak_3':
        // Any hero has achieved a kill streak of 3+
        return this._heroes.some((h) => h.killStreak >= 3);

      case 'no_deaths_wave2':
        // On wave 3+ (index >= 2) with zero hero deaths across the team
        return (
          this._currentWaveIndex >= 2 &&
          this._heroes.every((h) => h.deathCount === 0)
        );

      case 'boss_half_hp':
        // Boss is at or below 50% HP before wave 3 ends (wave index <= 2)
        return (
          this._currentWaveIndex <= 2 &&
          this._bossHp <= this._cfg.bossMaxHp * 0.5
        );

      // Quests below depend on loadout data not visible to the engine.
      // They are intentionally not evaluated here — the scene or results screen
      // resolves them using LoadoutData before or after the raid.
      case 'full_team':
      case 'budget_20':
      case 'five_stars':
      case 'mixed_roster':
      case 'no_rookies':
      case 'speed_run':    // resolved in _endRaid via elapsed time
      case 'no_respawn':   // resolved in _endRaid
      case 'budget_run':   // loadout-only
        return false;

      default:
        return false;
    }
  }
}
