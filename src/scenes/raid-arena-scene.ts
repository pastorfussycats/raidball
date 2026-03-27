/**
 * @file raid-arena-scene.ts
 * RaidBall — Raid Arena Scene.
 *
 * Renders the isometric diorama arena and its HUD overlay, and wires all
 * visual feedback to the pure-simulation RaidEngine.
 *
 * Architecture:
 *   - RaidEngine (src/gameplay/raid-engine.ts) runs the simulation. It has
 *     ZERO PixiJS imports. All output is through typed callbacks.
 *   - This scene subscribes to those callbacks and handles all rendering:
 *     projectiles, damage numbers, death effects, wave transitions, end-state
 *     overlays, HP bar updates, event log entries.
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.2 (Mob Wave System)
 *   - design/gdd/raid-arena.md §3.3 (Scoring Cadence)
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System)
 *   - design/gdd/raid-arena.md §3.5 (Death and Respawn)
 *   - design/gdd/raid-arena.md §3.12 (Fast Forward Speed Control)
 *
 * The diorama contains:
 *   - A tiled floor with a subtle grid
 *   - 10 melee hero slots in a front-arc
 *   - 10 ranged hero slots in a back-arc
 *   - A center mob platform with animated mob sprites
 *   - An entry archway (dark arch) behind the mob platform
 *   - Two display panels flanking the archway
 *   - A boss area behind the arch
 *   - A King Orc throne at the top
 *   - Goblin stands on the left and right sides
 *
 * HUD overlay (rendered above the diorama):
 *   - Boss HP bar (top-center)
 *   - Timer + speed controls (top-right)
 *   - FP / RP counters (bottom-left)
 *   - Event feed panel (right side)
 *
 * @example
 * ```ts
 * // Transition from main menu:
 * manager.replace(new RaidArenaScene(app));
 * ```
 */

import {
  Application,
  Container,
  Graphics,
  Text,
  TextStyle,
} from 'pixi.js';
import type { IScene, ISceneManager, HeroSlotDescriptor } from '../core/types';
import { RaidEngine } from '../gameplay/raid-engine';
import type {
  HeroDamagedEvent,
  HeroDeathEvent,
  HeroRespawnEvent,
  HeroAttackEvent,
  BossDamagedEvent,
  MobDeathEvent,
  WaveSpawnEvent,
  RaidEndEvent,
  ScoreEvent,
  BeatEvent,
  MobDamagedEvent,
  MobZoneAttackEvent,
  BossRowAttackEvent,
} from '../gameplay/raid-engine';
import { DEFAULT_RAID_CONFIG } from '../gameplay/test-timeline';
import { generateWaveSequence, calculateTotalFp } from '../gameplay/wave-generator';
import { NflEventGenerator, DEFAULT_NFL_GENERATOR_CONFIG } from '../gameplay/nfl-event-generator';
import type { NflTimelineEvent } from '../gameplay/nfl-event-generator';
import { makeHeroSimRaider, makeNflSimRaider } from '../gameplay/sim-raiders';
import type { ISimRaider } from '../gameplay/sim-raiders';
import type { LoadoutData } from '../data/hero-roster';
import { NFL_PLAYERS, nflPlayerById } from '../data/nfl-players';
import { NFL_WEEK2_PLAYERS } from '../data/nfl-week2-players';
import { NFL_WEEK3_PLAYERS } from '../data/nfl-week3-players';
import { NFL_WEEK4_PLAYERS } from '../data/nfl-week4-players';
import type { NflPlayer } from '../data/nfl-players';
import { NFL_SCORING_TIMELINE, sundayTimeToBeat } from '../data/nfl-scoring-timeline';
import type { NflScoringPlay } from '../data/nfl-scoring-timeline';
import { NFL_WEEK2_TIMELINE } from '../data/nfl-week2-timeline';
import { NFL_WEEK3_TIMELINE } from '../data/nfl-week3-timeline';
import { NFL_WEEK4_TIMELINE } from '../data/nfl-week4-timeline';
import type { BossEnterEvent, QuestCompleteEvent } from '../gameplay/raid-engine';
import { playHit, playQuestComplete, playBossRage, playBossDefeat } from '../audio/audio-manager';
import { ResultsScene } from './results-scene';
import type { RaidResults, RaiderResult } from './results-scene';
import { deductEntryFee } from '../data/wallet';

/** Get the player roster for the given week number. */
function getPlayersForWeek(week: number): readonly NflPlayer[] {
  switch (week) {
    case 2: return NFL_WEEK2_PLAYERS;
    case 3: return NFL_WEEK3_PLAYERS;
    case 4: return NFL_WEEK4_PLAYERS;
    default: return NFL_PLAYERS;
  }
}

function getTimelineForWeek(week: number): readonly NflScoringPlay[] {
  switch (week) {
    case 2: return NFL_WEEK2_TIMELINE;
    case 3: return NFL_WEEK3_TIMELINE;
    case 4: return NFL_WEEK4_TIMELINE;
    default: return NFL_SCORING_TIMELINE;
  }
}

// ---------------------------------------------------------------------------
// Layout / geometry constants
// ---------------------------------------------------------------------------

/** Dark background fill. */
const BG_COLOR = 0x0a0a0f;

/** Primary gold accent. */
const GOLD = 0xffd700;

/** Dim gold for borders / secondary elements. */
const GOLD_DIM = 0xb8960c;

/** Floor tile base color. */
const FLOOR_COLOR = 0x12121e;

/** Floor grid line color. */
const GRID_COLOR = 0x1e1e30;

/** Number of melee hero slots. */
const MELEE_SLOT_COUNT = 10;

/** Number of ranged hero slots. */
const RANGED_SLOT_COUNT = 10;

/** Radius of the melee arc in logical pixels. */
const MELEE_ARC_RADIUS = 210;

/** Radius of the ranged arc in logical pixels. */
const RANGED_ARC_RADIUS = 310;

/** Angular sweep of each hero arc (radians, centred on PI/2 pointing down). */
const ARC_SPREAD_RAD = Math.PI * 0.8;

/** Hero slot sprite side length in pixels. */
const HERO_SPRITE_SIZE = 28;

/** Border thickness for the player hero highlight. */
const PLAYER_BORDER_W = 3;

/** Gold border color for player hero. */
const PLAYER_BORDER_COLOR = GOLD;

/** Mob platform color. */
const MOB_PLATFORM_COLOR = 0x1a0a0a;

/** Mob platform width — wide enough for large mob formations. */
const MOB_PLATFORM_W = 280;

/** Mob platform height — shorter, acts as an elevated stage. */
const MOB_PLATFORM_H = 45;

/** Mob sprite size. */
const MOB_SIZE = 22;

/** Mob color (placeholder red). */
const MOB_COLOR = 0xcc2222;

/** Archway width. */
const ARCH_W = 100;

/** Archway height. */
const ARCH_H = 130;

/** Archway fill (very dark). */
const ARCH_COLOR = 0x060606;

/** Archway border color. */
const ARCH_BORDER_COLOR = 0x443344;

/** Display panel width — large TV screens flanking the gate. */
const PANEL_W = 220;

/** Display panel height — tall enough for 12+ lines of feed text. */
const PANEL_H = 190;

/** Display panel fill. */
const PANEL_COLOR = 0x0d0d1a;

/** Display panel border. */
const PANEL_BORDER_COLOR = GOLD_DIM;

/** Boss area background color. */
const BOSS_AREA_COLOR = 0x1a0000;

/** Boss area width. */
const BOSS_AREA_W = 200;

/** Boss area height. */
const BOSS_AREA_H = 80;

/** King Orc placeholder size. */
const KING_ORC_SIZE = 48;

/** King Orc color. */
const KING_ORC_COLOR = 0x228833;

/** Goblin stand width. */
const GOBLIN_STAND_W = 50;

/** Goblin stand height. */
const GOBLIN_STAND_H = 70;

/** Goblin stand color. */
const GOBLIN_STAND_COLOR = 0x1a2a1a;

/** Goblin sprite size. */
const GOBLIN_SIZE = 20;

/** Goblin color. */
const GOBLIN_COLOR = 0x44aa44;

/** Number of goblin stands per side. */
const GOBLIN_STANDS_PER_SIDE = 3;

// ---------------------------------------------------------------------------
// HUD constants
// ---------------------------------------------------------------------------

/** Boss HP bar width. */
const HP_BAR_W = 340;

/** Boss HP bar height. */
const HP_BAR_H = 22;

/** HP bar full color. */
const HP_BAR_COLOR = 0xcc2222;

/** HP bar empty color. */
const HP_BAR_EMPTY = 0x331111;

/** HP bar border color. */
const HP_BAR_BORDER = GOLD_DIM;

/** Event feed panel width. */
const EVENT_FEED_W = 500;

/** Event feed panel height. */
const EVENT_FEED_H = 140;

/** Event feed background color. */
const EVENT_FEED_BG = 0x0a0a18;

/** Event feed border color. */
const EVENT_FEED_BORDER = 0x222244;

/** Maximum number of events displayed. */
const EVENT_FEED_MAX = 6;

/** FP/RP counter text size. */
const COUNTER_FONT_SIZE = 16;

/** HUD label font size. */
const HUD_LABEL_FONT_SIZE = 13;

/** HUD value font size. */
const HUD_VALUE_FONT_SIZE = 16;

/** HP bar top margin. */
const HP_BAR_TOP = 14;

/** Event feed right margin. */
const EVENT_FEED_RIGHT_MARGIN = 14;

/** Event feed top offset from top of screen. */
const EVENT_FEED_TOP = 60;

/** Speed button width. */
const SPEED_BTN_W = 36;

/** Speed button height. */
const SPEED_BTN_H = 24;

/** Available speed multipliers (AUTO = 100x to drain instantly). */
const SPEED_OPTIONS = [1, 8, 20, 100, 1000, 5000] as const;

/** Labels shown on speed buttons. */
const SPEED_LABELS = ['1x', '8x', '20x', '100x', '1Kx', '5Kx'] as const;

// ---------------------------------------------------------------------------
// Pre-raid phase constants
// ---------------------------------------------------------------------------

/** Duration of the slot-select phase before countdown. */
const SLOT_SELECT_SHOW_MS = 0; // shown until player confirms

/** Duration of the AI fill countdown in seconds. */
const COUNTDOWN_DURATION_S = 10;

/** NFL clock range (real time) — 10:00 AM to 10:00 PM = 12 hours mapped onto raid. */
const NFL_CLOCK_START_HOUR = 10; // 10 AM
const NFL_CLOCK_END_HOUR = 22;   // 10 PM
const NFL_CLOCK_SPAN_HOURS = NFL_CLOCK_END_HOUR - NFL_CLOCK_START_HOUR; // 12h

/**
 * Total raid duration in "NFL seconds" — 12 hours = 43,200 seconds.
 * At 1x speed, 1 real second = 1 NFL second (real-time second screen).
 * At 20x speed, 1 real second = 20 NFL seconds (~36 min to complete).
 * At 100x (AUTO), 1 real second = 100 NFL seconds (~7 min to complete).
 *
 * The engine tracks elapsed NFL-time, and beats fire based on NFL-time intervals.
 */
const NFL_CLOCK_RAID_DURATION_S = 43200; // 12 hours in seconds

// ---------------------------------------------------------------------------
// Animation constants
// ---------------------------------------------------------------------------

/** Lifetime of a damage number float-up (seconds). */
const DMG_NUMBER_LIFETIME = 1.0;

/** Pixels a damage number travels upward over its lifetime. */
const DMG_NUMBER_RISE = 32;

/** Lifetime of a projectile (seconds). */
const PROJECTILE_LIFETIME = 0.3;

/** Lifetime of a death flash effect (seconds). */
const DEATH_FLASH_LIFETIME = 0.5;

/** Hero dim alpha when dead. */
const HERO_DEAD_ALPHA = 0.3;

// ---------------------------------------------------------------------------
// Hero slot color palette
// ---------------------------------------------------------------------------

const HERO_COLORS: readonly number[] = [
  0x4488ff, // blue
  0x44bbff, // cyan
  0x44ddaa, // teal
  0x88ff44, // green
  0xffaa44, // orange
  0xff6644, // coral
  0xaa44ff, // purple
  0xff44aa, // pink
  0x44aaff, // sky
  0xffdd44, // yellow
];

const HERO_LABELS: readonly string[] = [
  'K', 'W', 'P', 'A', 'B', 'C', 'D', 'E', 'F', 'G',
];

// ---------------------------------------------------------------------------
// Active animation types (pre-allocated pools avoided via short lifetimes)
// ---------------------------------------------------------------------------

interface DamageNumber {
  container: Container;
  text: Text;
  age: number;
  lifetime: number;
  startY: number;
}

interface Projectile {
  gfx: Graphics;
  age: number;
  lifetime: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface DeathFlash {
  gfx: Graphics;
  age: number;
  lifetime: number;
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/**
 * Pre-raid phases:
 *   SLOT_SELECT  — player picks melee or ranged slot; diorama visible.
 *   COUNTDOWN    — 10-second countdown while AI fills the other slots.
 *   COMBAT       — engine running, full HUD active.
 *   ENDED        — raid finished; VIEW RESULTS button shown.
 */
type RaidPhase = 'SLOT_SELECT' | 'COUNTDOWN' | 'COMBAT' | 'ENDED';

export class RaidArenaScene implements IScene {
  readonly name = 'RaidArenaScene';
  readonly container: Container;

  private readonly _app: Application;

  /** Back-reference to the scene manager (stored in init). */
  private _manager: ISceneManager | undefined;

  /** Diorama layer — drawn below the HUD. */
  private readonly _diorama: Container;

  /** Effects layer — projectiles + damage numbers (above diorama, below HUD). */
  private readonly _effects: Container;

  /** HUD layer — drawn on top of everything. */
  private readonly _hud: Container;

  /** Current raid phase (state machine). */
  private _phase: RaidPhase = 'SLOT_SELECT';

  /** Countdown seconds remaining (COUNTDOWN phase). */
  private _countdownRemaining: number = COUNTDOWN_DURATION_S;

  /** Slot selection overlay container (removed on COUNTDOWN start). */
  private _slotSelectOverlay: Container | undefined;

  /** Countdown overlay container (removed on COMBAT start). */
  private _countdownOverlay: Container | undefined;

  /** Countdown text node (updated each frame). */
  private _countdownText: Text | undefined;

  /** NFL clock label node (updated each frame in COMBAT/ENDED). */
  private _nflClockLabel: Text | undefined;

  /** Active games count label (updated each frame based on NFL clock time). */
  private _activeGamesLabel: Text | undefined;

  /** Current speed multiplier index into SPEED_OPTIONS. */
  private _speedIndex: number = 0;

  // HUD dynamic nodes updated each frame
  private _bossHpFill: Graphics | undefined;
  private _bossHpLabel: Text | undefined;
  private _timerLabel: Text | undefined;
  private _fpLabel: Text | undefined;
  private _rpLabel: Text | undefined;
  private _eventFeedTexts: Text[] = [];
  private _eventFeedLines: string[] = [];
  private _speedBtns: Array<{ gfx: Graphics; label: Text }> = [];

  // Hero slot graphics (indexed by hero slot index 0–19)
  private _heroContainers: Array<Container | undefined> = [];
  // Per-hero position cache (world coords)
  private _heroPositions: Array<{ x: number; y: number } | undefined> = [];

  // Mob graphics indexed by mob id
  private readonly _mobGraphics = new Map<number, Graphics>();
  /** HP bar containers per mob (track + fill). */
  private readonly _mobHpBars = new Map<number, { container: Container; fill: Graphics; maxHp: number; fadeTimer: number }>();
  /** HP bar containers per hero (track + fill). */
  private readonly _heroHpBars = new Map<number, { container: Container; fill: Graphics; fadeTimer: number }>();
  // Mob positions indexed by mob id (for projectile targeting)
  private readonly _mobPositions = new Map<number, { x: number; y: number }>();

  // Active animations
  private readonly _damageNumbers: DamageNumber[] = [];
  private readonly _projectiles: Projectile[] = [];
  private readonly _deathFlashes: DeathFlash[] = [];
  /** Active zone/row flash overlays (semi-transparent rectangles that fade out). */
  private readonly _zoneFlashes: Array<{ gfx: Graphics; age: number; lifetime: number }> = [];

  // Boss position cache
  private _bossPosition: { x: number; y: number } = { x: 0, y: 0 };

  // Raid engine
  private readonly _engine: RaidEngine;

  // Loadout from the loadout scene (null = use defaults)
  private readonly _loadout: LoadoutData | null;

  // NFL event timeline (beat number → events for that beat)
  private _nflTimeline: Map<number, NflTimelineEvent[]>;
  /** All sim raiders for this raid (player + 19 AI). Used for ownership % calc. */
  private _allSimRaiders: ISimRaider[] = [];
  /** ALL scoring plays mapped by beat number (for Sports Feed). */
  private _allScoringByBeat: Map<number, NflScoringPlay[]> = new Map();

  // Screen shake timer
  private _shakeTimer: number = 0;

  // End state overlay
  private _endOverlay: Container | undefined;

  /**
   * @param app     - The PixiJS Application instance.
   * @param loadout - Optional loadout from the LoadoutScene. When provided,
   *                  slot 0 uses the player hero's color and label. AI slots
   *                  1–19 display the assigned NFL player's position abbreviation
   *                  when filled. When absent, the default test config is used.
   */
  constructor(app: Application, loadout?: LoadoutData) {
    this._app = app;
    this._loadout = loadout ?? null;
    this.container = new Container();
    this._diorama = new Container();
    this._effects = new Container();
    this._hud = new Container();
    this.container.addChild(this._diorama);
    this.container.addChild(this._effects);
    this.container.addChild(this._hud);

    // Engine and timeline are deferred until after slot selection.
    // _initEngineWithSlot() is called when the player confirms their slot.
    const config = { ...DEFAULT_RAID_CONFIG, bossName: 'THE WARDEN' };
    this._engine = new RaidEngine(config);
    this._engine.setMaxDuration(NFL_CLOCK_RAID_DURATION_S);
    this._nflTimeline = new Map();
    this._wireEngineCallbacks();
  }

  // -------------------------------------------------------------------------
  // IScene lifecycle
  // -------------------------------------------------------------------------

  /** Build diorama and HUD. Called once by SceneManager. */
  init(manager: ISceneManager): void {
    this._manager = manager;
    this._buildDiorama();
    this._buildHud();
    this._buildSlotSelectOverlay();
    this._refreshHud();
  }

  /**
   * Advance simulation and refresh all visuals.
   * @param deltaSeconds - Frame time in seconds (real time, unscaled).
   */
  update(deltaSeconds: number): void {
    switch (this._phase) {
      case 'SLOT_SELECT':
        // Waiting for player input — no engine tick.
        break;

      case 'COUNTDOWN':
        this._countdownRemaining -= deltaSeconds;
        this._refreshCountdownText();
        if (this._countdownRemaining <= 0) {
          this._startCombat();
        }
        break;

      case 'COMBAT':
        if (this._engine.outcome === 'IN_PROGRESS') {
          // Set game activity multiplier based on active NFL games
          const activeGames = this._getActiveGamesCount(this._engine.elapsedSeconds);
          const activityMult = activeGames >= 7 ? 1.0
            : activeGames >= 4 ? 0.57
            : activeGames >= 1 ? 0.14
            : 0.0; // dead hour
          this._engine.setGameActivity(activityMult);

          this._engine.update(deltaSeconds);

          // Show/hide raid break overlay during dead hour
          this._updateRaidBreakOverlay(activeGames);
        }
        this._refreshHud();
        this._tickAnimations(deltaSeconds);
        this._refreshNflClock();
        break;

      case 'ENDED':
        this._tickAnimations(deltaSeconds);
        break;
    }
  }

  /** Release resources. */
  destroy(): void {
    this.container.destroy({ children: true });
  }

  // -------------------------------------------------------------------------
  // Engine callback wiring
  // -------------------------------------------------------------------------

  private _wireEngineCallbacks(): void {
    this._engine.onHeroDamaged = (e: HeroDamagedEvent) => {
      this._onHeroDamaged(e);
    };
    this._engine.onHeroDeath = (e: HeroDeathEvent) => {
      this._onHeroDeath(e);
    };
    this._engine.onHeroRespawn = (e: HeroRespawnEvent) => {
      this._onHeroRespawn(e);
    };
    this._engine.onBossDamaged = (e: BossDamagedEvent) => {
      this._onBossDamaged(e);
    };
    this._engine.onMobDamaged = (e: MobDamagedEvent) => {
      this._onMobDamaged(e);
    };
    this._engine.onMobDeath = (e: MobDeathEvent) => {
      this._onMobDeath(e);
    };
    this._engine.onWaveSpawn = (e: WaveSpawnEvent) => {
      this._onWaveSpawn(e);
    };
    this._engine.onRaidEnd = (e: RaidEndEvent) => {
      this._onRaidEnd(e);
    };
    this._engine.onScoreEvent = (e: ScoreEvent) => {
      this._pushEventFeedLine(e.description);
    };
    this._engine.onBeat = (e: BeatEvent) => {
      this._onBeat(e);
      // Feed NFL timeline events for this beat (player-drafted only)
      const nflEvents = this._nflTimeline.get(e.beatNumber) ?? [];
      for (const ev of nflEvents) {
        this._engine.applyTimelineEvent(ev.heroIndex, ev.fp, ev.damage, ev.targetsBoss);
        // Add dramatic feed entry
        const prefix = ev.fp >= 6 ? '⚡ ' : ev.fp >= 3 ? '🏈 ' : '';
        const dmgText = `${ev.damage} DMG`;
        this._pushEventFeedLine(`${prefix}${ev.description} — ${dmgText}`);

        // Push to Sports Feed — scoring + ownership % in compact format
        const fpLabel = ev.fp >= 6 ? '⚡TD' : ev.fp >= 3 ? '🏈FG' : `+${ev.fp}`;
        const ownPct = this._calcOwnershipPct(ev.playerName);
        // Format: "⚡TD P. Mahomes 6fp [15%]"
        const ownTag = ownPct > 0 ? ` [${ownPct}%]` : '';
        this.pushRedZoneLine(`${fpLabel} ${ev.playerName} ${ev.fp}fp${ownTag}`);

        // Screen shake on TDs
        if (ev.fp >= 6) {
          this._shakeTimer = 0.3;
        }
      }

      // Push ALL scoring plays for this beat to Sports Feed (regardless of roster)
      const allPlays = this._allScoringByBeat.get(e.beatNumber) ?? [];
      for (const play of allPlays) {
        // Skip plays already shown via the raider feed (avoid duplicates)
        const alreadyShown = nflEvents.some((ev) => ev.description.includes(play.description.slice(0, 20)));
        if (!alreadyShown && play.fp >= 3) {
          const playLabel = play.fp >= 6 ? '⚡TD' : '🏈FG';
          this.pushRedZoneLine(`${playLabel} ${play.description.slice(0, 30)}`);
        }
      }
    };
    // Quest / prop-bet completion
    this._engine.onQuestComplete = (e: QuestCompleteEvent) => {
      playQuestComplete();
      this._pushEventFeedLine(`⚡ QUEST: ${e.title} — +${e.bonusDamage} DMG!`);
    };
    // FP-event-driven hero attacks — fire projectile when hero attacks via NFL event
    this._engine.onHeroAttack = (e: HeroAttackEvent) => {
      playHit();
      this._onHeroAttack(e);
    };
    // Zone flash when LARGE/MINI_BOSS attacks a zone
    this._engine.onMobZoneAttack = (e: MobZoneAttackEvent) => {
      this._onMobZoneAttack(e);
    };
    // Row flash when boss does a wave attack
    this._engine.onBossRowAttack = (e: BossRowAttackEvent) => {
      this._onBossRowAttack(e);
    };
    this._engine.onBossEnter = (e: BossEnterEvent) => {
      playBossRage();
      this._pushEventFeedLine(`⚠️ ${e.bossName} APPROACHES!`);
      this.pushMobFeedLine(`🔥 BOSS INCOMING! 🔥`);
      this.pushMobFeedLine(`💀 ${e.bossName} enters!`);
      this.pushMobFeedLine(`👑 "My champion will destroy you all!"`);
      this.pushMobFeedLine(`⚠️ PREPARE FOR BATTLE!`);

      // Spawn a HUGE boss visual on the mob platform
      this._spawnBossVisual(e.bossName);
    };
  }

  // -------------------------------------------------------------------------
  // Engine event handlers → visual effects
  // -------------------------------------------------------------------------

  private _onBeat(_e: BeatEvent): void {
    // Heroes no longer attack on beats — attacks are driven by FP events.
    // Beat still fires for timeline injection (handled in _wireEngineCallbacks).
  }

  /**
   * Visual handler for FP-event-driven hero attacks.
   * Fires a projectile from the attacking hero to their target mob/boss.
   * spec: combat-tuning sprint — FP-event-driven combat
   */
  private _onHeroAttack(e: HeroAttackEvent): void {
    const heroPos = this._heroPositions[e.heroIndex];
    if (heroPos === undefined) return;

    let targetPos: { x: number; y: number };
    if (e.target === 'MOB' && e.mobId !== undefined) {
      targetPos = this._mobPositions.get(e.mobId) ?? this._bossPosition;
    } else {
      targetPos = this._bossPosition;
    }

    this._spawnProjectile(
      heroPos.x,
      heroPos.y,
      targetPos.x,
      targetPos.y,
      e.heroIndex < 10 ? 0xff6644 : 0x4488ff, // melee = orange, ranged = blue
    );
  }

  /** Visual flash when a mob attacks a zone. */
  private _onMobZoneAttack(e: MobZoneAttackEvent): void {
    const { width, height } = this._app.screen;
    const ox = width / 2;
    const oy = height * 0.52;
    const platY = oy - 110;
    const zoneW = MOB_PLATFORM_W / 3;
    const zoneX = ox - MOB_PLATFORM_W / 2 + e.zone * zoneW;
    const gfx = new Graphics();
    gfx.rect(zoneX, platY - 30, zoneW, MOB_PLATFORM_H + 30).fill({ color: 0xff2222, alpha: 0.45 });
    this._effects.addChild(gfx);
    this._zoneFlashes.push({ gfx, age: 0, lifetime: 0.3 });
  }

  /** Visual flash when the boss does a row wave attack. */
  private _onBossRowAttack(e: BossRowAttackEvent): void {
    const { width, height } = this._app.screen;
    const ox = width / 2;
    const oy = height * 0.52;
    const radius = e.row === 'MELEE' ? MELEE_ARC_RADIUS : RANGED_ARC_RADIUS;
    const halfH = radius * 0.45;
    const gfx = new Graphics();
    gfx.rect(ox - radius, oy - halfH, radius * 2, halfH * 2).fill({ color: 0xff2222, alpha: 0.3 });
    this._effects.addChild(gfx);
    this._zoneFlashes.push({ gfx, age: 0, lifetime: 0.4 });
  }

  private _onHeroDamaged(e: HeroDamagedEvent): void {
    const pos = this._heroPositions[e.heroIndex];
    if (pos === undefined) return;

    // Orange damage numbers for mob hits
    this._spawnDamageNumber(pos.x, pos.y - 30, `-${e.damage}`, 0xff8844); // Above hero cylinder top

    // Update hero HP bar
    const hero = this._engine.heroes[e.heroIndex];
    const hpBar = this._heroHpBars.get(e.heroIndex);
    if (hpBar !== undefined && hero !== undefined) {
      const ratio = Math.max(0, hero.hp / hero.maxHp);
      const barW = HERO_SPRITE_SIZE + 4;
      hpBar.fill.clear();
      const fillColor = ratio > 0.5 ? 0x55ff88 : ratio > 0.25 ? 0xffaa44 : 0xff4444;
      hpBar.fill.roundRect(0, 0, barW * ratio, 3, 1).fill(fillColor);
      hpBar.container.alpha = 1.0;
      hpBar.fadeTimer = 2.0;
    }

    // Mob attack projectile: pick a random alive mob and fire from it to the hero
    const activeMobs = this._engine.activeMobs;
    if (activeMobs.length > 0) {
      const rndMob = activeMobs[Math.floor(Math.random() * activeMobs.length)]!;
      const mobPos = this._mobPositions.get(rndMob.id);
      if (mobPos !== undefined) {
        // Determine quadrant (left/center/right) based on hero's x position
        const { width } = this._app.screen;
        const thirdW = width / 3;
        const quadrant = pos.x < thirdW ? 'LEFT' : pos.x < thirdW * 2 ? 'CENTER' : 'RIGHT';

        // Color varies by attack source
        const attackColor = e.source === 'BOSS' ? 0xff2222 : 0xff6644;
        this._spawnProjectile(mobPos.x, mobPos.y, pos.x, pos.y, attackColor);
      }
    } else if (e.source === 'BOSS') {
      // Boss attack comes from the top center (door area)
      const { width, height } = this._app.screen;
      const bossX = width / 2;
      const bossY = height * 0.52 - 140;
      this._spawnProjectile(bossX, bossY, pos.x, pos.y, 0xff2222);
    }
  }

  private _onHeroDeath(e: HeroDeathEvent): void {
    const container = this._heroContainers[e.heroIndex];
    if (container !== undefined) {
      container.alpha = HERO_DEAD_ALPHA;
    }
    const pos = this._heroPositions[e.heroIndex];
    if (pos !== undefined) {
      this._spawnDeathFlash(pos.x, pos.y);
      this._spawnDamageNumber(pos.x, pos.y - 35, 'DEAD', 0xff2222);
    }
  }

  private _onHeroRespawn(e: HeroRespawnEvent): void {
    const container = this._heroContainers[e.heroIndex];
    if (container !== undefined) {
      container.alpha = 1.0;
    }
    const pos = this._heroPositions[e.heroIndex];
    if (pos !== undefined) {
      this._spawnDamageNumber(pos.x, pos.y - 35, `+${e.hpRestored}`, 0x44ff88);
    }
  }

  private _onBossDamaged(e: BossDamagedEvent): void {
    // Gold damage numbers on boss visual (if present) or boss area
    const bossX = this._bossVisual !== undefined ? this._app.screen.width / 2 : this._bossPosition.x;
    // Boss cylinder is 120px tall, position damage above its top cap + HP bar
    const bossY = this._bossVisual !== undefined ? this._app.screen.height * 0.52 - 110 - 140 : this._bossPosition.y - KING_ORC_SIZE / 2;
    this._spawnDamageNumber(bossX, bossY, `-${e.totalDamage}`, GOLD);

    // Boss defeated — celebration!
    if (e.newHp <= 0 && this._bossVisual !== undefined) {
      this._pushEventFeedLine('🏆 BOSS DEFEATED! RAID WON!');
      this.pushMobFeedLine('🎉 VICTORY!');
      this.pushMobFeedLine('👑 "Impossible! My champion..!"');
      this.pushMobFeedLine('🎭 2 goblins come out to dance!');
      this.pushMobFeedLine('🕺 The crowd goes wild!');

      // Clear boss HP bar reference BEFORE destroying visual
      this._bossHpBarGfx = undefined;

      // Remove the boss visual
      this._bossVisual.destroy({ children: true });
      this._bossVisual = undefined;
    }
  }

  private _onMobDamaged(e: MobDamagedEvent): void {
    const pos = this._mobPositions.get(e.mobId);
    if (pos === undefined) return;
    // Find the mob's cylinder height to position damage number above it
    const mobState = this._engine.activeMobs.find((m) => m.id === e.mobId);
    const mobType = mobState?.type ?? 'SMALL';
    const mobCylH = mobType === 'MINI_BOSS' ? 65 : mobType === 'LARGE' ? 52 : mobType === 'MEDIUM' ? 38 : 28;
    this._spawnDamageNumber(pos.x, pos.y - mobCylH, `-${e.damage}`, 0xffffff);

    // Update mob HP bar
    const hpBar = this._mobHpBars.get(e.mobId);
    if (hpBar !== undefined) {
      const ratio = Math.max(0, e.newHp / hpBar.maxHp);
      const barW = hpBar.fill.width > 0 ? hpBar.container.width : 20;
      hpBar.fill.clear();
      const fillColor = ratio > 0.5 ? 0xff4444 : ratio > 0.25 ? 0xff8800 : 0xff2222;
      hpBar.fill.roundRect(0, 0, barW * ratio, 3, 1).fill(fillColor);
      hpBar.container.alpha = 1.0; // Show on hit
      hpBar.fadeTimer = 2.0; // Fade out after 2 seconds
    }
  }

  private _onMobDeath(e: MobDeathEvent): void {
    const gfx = this._mobGraphics.get(e.mobId);
    if (gfx !== undefined) {
      const pos = this._mobPositions.get(e.mobId);
      if (pos !== undefined) {
        this._spawnDeathFlash(pos.x, pos.y);
        this._spawnDamageNumber(pos.x, pos.y - 50, `+${e.rpAwarded} RP`, 0xffdd44);
      }
      gfx.destroy();
      this._mobGraphics.delete(e.mobId);
      this._mobPositions.delete(e.mobId);
    }
    // Clean up HP bar
    const hpBar = this._mobHpBars.get(e.mobId);
    if (hpBar !== undefined) {
      hpBar.container.destroy({ children: true });
      this._mobHpBars.delete(e.mobId);
    }
  }

  private _onWaveSpawn(e: WaveSpawnEvent): void {
    const { width, height } = this._app.screen;
    const ox = width / 2;
    const oy = height * 0.52;
    const platY = oy - 110;

    // Mob visual properties per type
    const MOB_VISUALS: Record<string, { size: number; color: number; icon: string; iconSize: number; strokeColor: number; strokeWidth: number }> = {
      SMALL:     { size: 14, color: 0x661111, icon: '✦', iconSize: 12, strokeColor: 0xff4444, strokeWidth: 1 },
      MEDIUM:    { size: 18, color: 0x882222, icon: '☠', iconSize: 16, strokeColor: 0xff6644, strokeWidth: 1 },
      LARGE:     { size: 26, color: 0x442266, icon: '👹', iconSize: 22, strokeColor: 0xaa44ff, strokeWidth: 2 },
      MINI_BOSS: { size: 34, color: 0x550011, icon: '💀', iconSize: 28, strokeColor: 0xff2222, strokeWidth: 2 },
      BOSS_MOB:  { size: 44, color: 0x111111, icon: '👑', iconSize: 34, strokeColor: GOLD, strokeWidth: 3 },
    };

    // Lay out new mobs on the platform
    const totalMobs = e.mobs.length;
    for (let i = 0; i < totalMobs; i++) {
      const mob = e.mobs[i];
      if (mob === undefined) continue;

      const vis = MOB_VISUALS[mob.type] ?? MOB_VISUALS['SMALL']!;
      const spacing = MOB_PLATFORM_W / (totalMobs + 1);
      const mobX = ox - MOB_PLATFORM_W / 2 + spacing * (i + 1);
      // Bigger mobs sit slightly higher (closer to door)
      const yOffset = mob.type === 'LARGE' ? -15 : mob.type === 'MINI_BOSS' ? -20 : mob.type === 'MEDIUM' ? -8 : 0;
      const mobY = platY + yOffset;

      const gfx = new Graphics();
      const mRadius = vis.size / 2;
      const mEllipseY = mRadius * 0.4; // flattened for isometric
      // Taller cylinders for bigger mobs — imposing heights
      const mTubeH = mob.type === 'MINI_BOSS' ? 55 : mob.type === 'LARGE' ? 42 : mob.type === 'MEDIUM' ? 28 : 18;

      // Color shading
      const mr = (vis.color >> 16) & 0xff;
      const mg = (vis.color >> 8) & 0xff;
      const mb2 = vis.color & 0xff;
      const mBodyColor = vis.color;
      const mDarkColor = ((mr * 0.45) << 16) | ((mg * 0.45) << 8) | (mb2 * 0.45);
      const mLightColor = Math.min(0xff, mr + 30) << 16 | Math.min(0xff, mg + 30) << 8 | Math.min(0xff, mb2 + 30);

      // Glow for mini-boss / boss
      if (mob.type === 'MINI_BOSS' || mob.type === 'BOSS_MOB') {
        gfx
          .ellipse(mobX, mobY + 3, mRadius + 6, (mRadius + 6) * 0.4)
          .fill({ color: vis.strokeColor, alpha: 0.2 });
      }

      // Cylinder body
      gfx
        .rect(mobX - mRadius, mobY - mTubeH, mRadius * 2, mTubeH)
        .fill(mBodyColor);

      // Left shadow
      gfx.rect(mobX - mRadius, mobY - mTubeH, 3, mTubeH).fill({ color: mDarkColor, alpha: 0.6 });
      // Right highlight
      gfx.rect(mobX + mRadius - 3, mobY - mTubeH, 3, mTubeH).fill({ color: mLightColor, alpha: 0.3 });

      // Bottom ellipse (base)
      gfx
        .ellipse(mobX, mobY, mRadius, mEllipseY)
        .fill(mDarkColor)
        .stroke({ color: 0x000000, width: 1, alpha: 0.3 });

      // Top ellipse (cap)
      gfx
        .ellipse(mobX, mobY - mTubeH, mRadius, mEllipseY)
        .fill(mLightColor)
        .stroke({ color: vis.strokeColor, width: vis.strokeWidth, alpha: 0.5 });

      // Cylinder edges
      gfx.moveTo(mobX - mRadius, mobY).lineTo(mobX - mRadius, mobY - mTubeH);
      gfx.moveTo(mobX + mRadius, mobY).lineTo(mobX + mRadius, mobY - mTubeH);
      gfx.stroke({ color: 0x000000, width: 1, alpha: 0.2 });

      // Red eyes on the body for medium+ mobs
      if (mob.type !== 'SMALL') {
        const eyeY = mobY - mTubeH * 0.6;
        const eyeSpacing = mRadius * 0.4;
        gfx
          .circle(mobX - eyeSpacing, eyeY, mob.type === 'MINI_BOSS' ? 3 : 2).fill(0xff0000)
          .circle(mobX + eyeSpacing, eyeY, mob.type === 'MINI_BOSS' ? 3 : 2).fill(0xff0000);
      }
      this._diorama.addChild(gfx);

      const lbl = new Text({
        text: vis.icon,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: vis.iconSize, fill: 0xff8888 }),
      });
      const mTubeHForLabel = mob.type === 'MINI_BOSS' ? 55 : mob.type === 'LARGE' ? 42 : mob.type === 'MEDIUM' ? 28 : 18;
      lbl.anchor.set(0.5, 0.5);
      lbl.x = mobX;
      lbl.y = mobY - mTubeHForLabel; // On top cap of cylinder
      gfx.addChild(lbl);

      this._mobGraphics.set(mob.id, gfx);
      this._mobPositions.set(mob.id, { x: mobX, y: mobY });

      // HP bar above mob
      const hpBarW = vis.size + 4;
      const hpBarH = 3;
      const hpCont = new Container();
      const mTubeHForHp = mob.type === 'MINI_BOSS' ? 55 : mob.type === 'LARGE' ? 42 : mob.type === 'MEDIUM' ? 28 : 18;
      hpCont.x = mobX - hpBarW / 2;
      hpCont.y = mobY - mTubeHForHp - 10; // Above the cylinder top cap
      hpCont.alpha = 0.7; // Always visible, brightens on damage

      const hpTrack = new Graphics();
      hpTrack.roundRect(0, 0, hpBarW, hpBarH, 1).fill(0x111111).stroke({ color: 0x333333, width: 0.5 });
      hpCont.addChild(hpTrack);

      const hpFill = new Graphics();
      hpFill.roundRect(0, 0, hpBarW, hpBarH, 1).fill(0xff4444);
      hpCont.addChild(hpFill);

      this._diorama.addChild(hpCont);
      this._mobHpBars.set(mob.id, { container: hpCont, fill: hpFill, maxHp: mob.maxHp, fadeTimer: 0 });
    }

    const waveLabel = e.label ?? `Wave ${e.waveIndex + 1} spawned`;
    this._pushEventFeedLine(waveLabel);

    // Push to mob announcements panel with emojis per type
    const mobCount = e.mobs.length;
    const mobType = e.mobs[0]?.type ?? 'SMALL';
    const mobEmoji = mobType === 'SMALL' ? '👹' : mobType === 'MEDIUM' ? '⚔️' : mobType === 'LARGE' ? '🐉' : mobType === 'MINI_BOSS' ? '💀' : '🔥';
    this.pushMobFeedLine(`${mobEmoji} ${waveLabel}`);

    // Orc King flavor text — random commentary
    const orcKingLines = [
      '👑 "Crush them, my pets!"',
      '👑 "They won\'t last long..."',
      '👑 "More! Send more!"',
      '👑 "Feast on their bones!"',
      '👑 "Pathetic adventurers..."',
      '👑 "This amuses me."',
      '👑 "Bring out the next wave!"',
      '👑 "Try harder, heroes!"',
    ];
    if (Math.random() < 0.6) {
      const orcLine = orcKingLines[Math.floor(Math.random() * orcKingLines.length)] ?? '';
      this.pushMobFeedLine(orcLine);
    }

    // Forecast next attack timing
    this.pushMobFeedLine(`⏱ ${mobCount}× ${mobType} attacking`);
  }

  private _onRaidEnd(e: RaidEndEvent): void {
    if (this._phase === 'ENDED') return; // Guard against double-fire
    this._phase = 'ENDED';
    if (e.outcome === 'BOSS_DEFEATED') playBossDefeat();

    // Clean up boss visual if still present
    if (this._bossVisual !== undefined) {
      this._bossHpBarGfx = undefined;
      this._bossVisual.destroy({ children: true });
      this._bossVisual = undefined;
    }

    this._showEndOverlay(e);
  }

  // -------------------------------------------------------------------------
  // Animation factory helpers
  // -------------------------------------------------------------------------

  /** Spawn a floating damage number at world position (x, y). */
  private _spawnDamageNumber(x: number, y: number, text: string, color: number): void {
    const cont = new Container();
    cont.x = x;
    cont.y = y;

    const txt = new Text({
      text,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: color,
        dropShadow: true,
      }),
    });
    txt.anchor.set(0.5, 1.0);
    cont.addChild(txt);
    this._effects.addChild(cont);

    this._damageNumbers.push({
      container: cont,
      text: txt,
      age: 0,
      lifetime: DMG_NUMBER_LIFETIME,
      startY: y,
    });
  }

  /** Spawn a projectile arc from (sx, sy) to (ex, ey). */
  private _spawnProjectile(
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    color: number,
  ): void {
    const gfx = new Graphics();
    gfx.circle(0, 0, 4).fill(color);
    gfx.x = sx;
    gfx.y = sy;
    this._effects.addChild(gfx);

    this._projectiles.push({
      gfx,
      age: 0,
      lifetime: PROJECTILE_LIFETIME,
      startX: sx,
      startY: sy,
      endX: ex,
      endY: ey,
    });
  }

  /** Spawn a white death flash at world position (x, y). */
  private _spawnDeathFlash(x: number, y: number): void {
    const gfx = new Graphics();
    gfx
      .circle(x, y, HERO_SPRITE_SIZE)
      .fill({ color: 0xffffff, alpha: 0.8 });
    this._effects.addChild(gfx);

    this._deathFlashes.push({
      gfx,
      age: 0,
      lifetime: DEATH_FLASH_LIFETIME,
    });
  }

  // -------------------------------------------------------------------------
  // Animation tick
  // -------------------------------------------------------------------------

  /** Advance all active animations by deltaSeconds. */
  private _tickAnimations(deltaSeconds: number): void {
    // Damage numbers
    for (let i = this._damageNumbers.length - 1; i >= 0; i--) {
      const dn = this._damageNumbers[i];
      if (dn === undefined) continue;
      dn.age += deltaSeconds;
      const t = Math.min(1, dn.age / dn.lifetime);
      dn.container.y = dn.startY - DMG_NUMBER_RISE * t;
      dn.container.alpha = 1 - t;
      if (dn.age >= dn.lifetime) {
        dn.container.destroy({ children: true });
        this._damageNumbers.splice(i, 1);
      }
    }

    // Projectiles — linear interpolation
    for (let i = this._projectiles.length - 1; i >= 0; i--) {
      const p = this._projectiles[i];
      if (p === undefined) continue;
      p.age += deltaSeconds;
      const t = Math.min(1, p.age / p.lifetime);
      p.gfx.x = p.startX + (p.endX - p.startX) * t;
      p.gfx.y = p.startY + (p.endY - p.startY) * t;
      if (p.age >= p.lifetime) {
        p.gfx.destroy();
        this._projectiles.splice(i, 1);
      }
    }

    // Death flashes — fade out
    for (let i = this._deathFlashes.length - 1; i >= 0; i--) {
      const df = this._deathFlashes[i];
      if (df === undefined) continue;
      df.age += deltaSeconds;
      df.gfx.alpha = 1 - df.age / df.lifetime;
      if (df.age >= df.lifetime) {
        df.gfx.destroy();
        this._deathFlashes.splice(i, 1);
      }
    }

    // Zone and row flashes — fade out
    for (let i = this._zoneFlashes.length - 1; i >= 0; i--) {
      const zf = this._zoneFlashes[i];
      if (zf === undefined) continue;
      zf.age += deltaSeconds;
      zf.gfx.alpha = 1 - zf.age / zf.lifetime;
      if (zf.age >= zf.lifetime) {
        zf.gfx.destroy();
        this._zoneFlashes.splice(i, 1);
      }
    }

    // Screen shake on TDs
    if (this._shakeTimer > 0) {
      this._shakeTimer -= deltaSeconds;
      const intensity = 4 * (this._shakeTimer / 0.3);
      this._diorama.x = (Math.random() - 0.5) * intensity * 2;
      if (this._shakeTimer <= 0) {
        this._diorama.x = 0;
        this._shakeTimer = 0;
      }
    }

    // HP bar fade-out for mobs
    for (const [, hpBar] of this._mobHpBars) {
      if (hpBar.fadeTimer > 0) {
        hpBar.fadeTimer -= deltaSeconds;
        if (hpBar.fadeTimer <= 0) {
          hpBar.container.alpha = Math.max(0, hpBar.container.alpha - deltaSeconds * 2);
        }
      }
    }

    // HP bar fade-out for heroes
    for (const [, hpBar] of this._heroHpBars) {
      if (hpBar.fadeTimer > 0) {
        hpBar.fadeTimer -= deltaSeconds;
        if (hpBar.fadeTimer <= 0) {
          hpBar.container.alpha = Math.max(0, hpBar.container.alpha - deltaSeconds * 2);
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // End state overlay
  // -------------------------------------------------------------------------

  private _showEndOverlay(e: RaidEndEvent): void {
    if (this._endOverlay !== undefined) return;

    const { width, height } = this._app.screen;
    const overlay = new Container();
    this._endOverlay = overlay;

    // Semi-transparent backdrop
    const bg = new Graphics();
    bg
      .rect(0, 0, width, height)
      .fill({ color: 0x000000, alpha: 0.65 });
    overlay.addChild(bg);

    const win = e.outcome === 'BOSS_DEFEATED';
    const titleText = win ? 'RAID COMPLETE' : 'RAID FAILED';
    const titleColor = win ? GOLD : 0xff2222;

    const title = new Text({
      text: titleText,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 48,
        fontWeight: 'bold',
        fill: titleColor,
        dropShadow: true,
      }),
    });
    title.anchor.set(0.5, 0.5);
    title.x = width / 2;
    title.y = height / 2 - 70;
    overlay.addChild(title);

    const secs = Math.floor(e.elapsedSeconds);
    const mm = Math.floor(secs / 60).toString().padStart(1, '0');
    const ss = (secs % 60).toString().padStart(2, '0');

    const stats = new Text({
      text: [
        `Time: ${mm}:${ss}`,
        `FP: ${e.totalFp}`,
        `RP: ${e.totalRp}`,
      ].join('   |   '),
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 20,
        fill: 0xdddddd,
      }),
    });
    stats.anchor.set(0.5, 0.5);
    stats.x = width / 2;
    stats.y = height / 2 - 10;
    overlay.addChild(stats);

    const hint = new Text({
      text: win ? 'Victory! The raid is complete.' : 'All heroes have fallen.',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 16,
        fill: 0x888888,
      }),
    });
    hint.anchor.set(0.5, 0.5);
    hint.x = width / 2;
    hint.y = height / 2 + 28;
    overlay.addChild(hint);

    // VIEW RESULTS button
    const btnW = 240;
    const btnH = 52;
    const btnY = height / 2 + 70;
    const btnX = width / 2 - btnW / 2;

    const btnBg = new Graphics();
    btnBg
      .rect(btnX, btnY, btnW, btnH)
      .fill(0x1a1a2e)
      .stroke({ color: GOLD, width: 2 });
    btnBg.eventMode = 'static';
    btnBg.cursor = 'pointer';
    overlay.addChild(btnBg);

    const btnLabel = new Text({
      text: 'VIEW RESULTS',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 22,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    btnLabel.anchor.set(0.5, 0.5);
    btnLabel.x = width / 2;
    btnLabel.y = btnY + btnH / 2;
    overlay.addChild(btnLabel);

    const raidResults = this._buildRaidResults(e);
    btnBg.on('pointertap', () => {
      if (this._manager !== undefined) {
        this._manager.replace(new ResultsScene(this._app, raidResults));
      }
    });
    btnBg.on('pointerover', () => { btnBg.tint = 0xddbb00; });
    btnBg.on('pointerout', () => { btnBg.tint = 0xffffff; });

    // Lay over the HUD container so it sits on top of everything.
    // eventMode='static' required so the overlay container itself participates
    // in hit-testing, ensuring child buttons receive pointer events.
    overlay.eventMode = 'static';
    this.container.addChild(overlay);

    this._pushEventFeedLine(win ? '*** RAID COMPLETE ***' : '*** RAID FAILED ***');
  }

  /**
   * Build the RaidResults data bag from the engine's final hero states.
   * Called once when the raid ends to capture final scores.
   */
  private _buildRaidResults(e: RaidEndEvent): RaidResults {
    const heroes = this._engine.heroes;
    const raiders: RaiderResult[] = heroes.map((h) => ({
      label: h.label,
      displayName: h.label,
      row: h.index < 10 ? 'MELEE' as const : 'RANGED' as const,
      isPlayer: h.isPlayer,
      fightPoints: h.fightPoints,
      raidPoints: h.raidPoints,
      killShotsTotal: h.killShotsTotal,
      deathCount: h.deathCount,
    }));

    const playerHero = heroes.find((h) => h.isPlayer);

    return {
      outcome: e.outcome,
      elapsedSeconds: e.elapsedSeconds,
      playerFp: playerHero?.fightPoints ?? e.totalFp,
      playerRp: playerHero?.raidPoints ?? e.totalRp,
      raiders,
      heroName: this._loadout?.hero.name ?? 'Warrior',
      heroId: this._loadout?.hero.id ?? 'warrior',
    };
  }

  // =========================================================================
  // Phase state machine helpers
  // =========================================================================

  /** Track which slot the player selected (set during slot selection). */
  private _selectedSlotIndex: number = -1;

  /** Track which AI slots are pre-filled before player chooses. */
  private _aiPrefilledSlots: Set<number> = new Set();

  /**
   * Build the slot-selection overlay shown before the countdown starts.
   * Auto-detects hero type (melee/ranged) from loadout and only shows
   * the correct row of 10 slots. Some slots are already taken by AI.
   *
   * spec: design/gdd/raid-arena.md §3.12 (pre-raid slot selection)
   */
  private _buildSlotSelectOverlay(): void {
    const { width, height } = this._app.screen;
    const overlay = new Container();
    this._slotSelectOverlay = overlay;

    // Semi-opaque background
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.70 });
    overlay.addChild(bg);

    // Determine hero row from loadout
    const isMelee = this._loadout ? this._loadout.hero.type === 'MELEE' : true;
    const rowLabel = isMelee ? 'FRONT ROW (MELEE)' : 'BACK ROW (RANGED)';
    const rowColor = isMelee ? 0xff6644 : 0x4488ff;
    const slotOffset = isMelee ? 0 : 10; // melee = 0-9, ranged = 10-19

    // Pre-fill 3-5 random AI slots in this row before player chooses
    const aiCount = 3 + Math.floor(Math.random() * 3); // 3-5 AI already seated
    this._aiPrefilledSlots = new Set<number>();
    while (this._aiPrefilledSlots.size < aiCount) {
      this._aiPrefilledSlots.add(slotOffset + Math.floor(Math.random() * 10));
    }

    const heroName = this._loadout?.hero.name ?? 'Hero';

    const title = new Text({
      text: 'CHOOSE YOUR SLOT',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 32,
        fontWeight: 'bold',
        fill: GOLD,
        dropShadow: true,
      }),
    });
    title.anchor.set(0.5, 0.5);
    title.x = width / 2;
    title.y = height / 2 - 120;
    overlay.addChild(title);

    const subtitle = new Text({
      text: `${heroName} — ${rowLabel}`,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 16, fill: rowColor }),
    });
    subtitle.anchor.set(0.5, 0.5);
    subtitle.x = width / 2;
    subtitle.y = height / 2 - 80;
    overlay.addChild(subtitle);

    const hint = new Text({
      text: 'Tap an open slot to select your position',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 13, fill: 0x666688 }),
    });
    hint.anchor.set(0.5, 0.5);
    hint.x = width / 2;
    hint.y = height / 2 - 55;
    overlay.addChild(hint);

    // Draw 10 slot boxes in a row
    const slotSize = 48;
    const slotGap = 8;
    const totalW = 10 * slotSize + 9 * slotGap;
    const startX = width / 2 - totalW / 2;
    const slotY = height / 2 - 10;

    // Confirm button (hidden until slot selected)
    const confirmBtn = new Graphics();
    const confirmLabel = new Text({
      text: 'CONFIRM SLOT',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 18,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    confirmLabel.anchor.set(0.5, 0.5);
    confirmBtn.visible = false;
    confirmLabel.visible = false;

    // Track all open slot graphics so we can reset highlights
    const openSlotGfx: Array<{ gfx: Graphics; sx: number; globalIdx: number }> = [];

    for (let i = 0; i < 10; i++) {
      const globalIdx = slotOffset + i;
      const isAiTaken = this._aiPrefilledSlots.has(globalIdx);
      const sx = startX + i * (slotSize + slotGap);

      const slotGfx = new Graphics();
      if (isAiTaken) {
        slotGfx
          .roundRect(sx, slotY, slotSize, slotSize, 4)
          .fill(0x1a1a1a)
          .stroke({ color: 0x333333, width: 1 });
      } else {
        slotGfx
          .roundRect(sx, slotY, slotSize, slotSize, 4)
          .fill(0x12121e)
          .stroke({ color: rowColor, width: 2, alpha: 0.6 });
        slotGfx.eventMode = 'static';
        slotGfx.cursor = 'pointer';
      }
      overlay.addChild(slotGfx);

      // Slot number
      const numLabel = new Text({
        text: `${i + 1}`,
        style: new TextStyle({
          fontFamily: 'Arial',
          fontSize: 14,
          fill: isAiTaken ? 0x444444 : 0x888899,
        }),
      });
      numLabel.anchor.set(0.5, 0);
      numLabel.x = sx + slotSize / 2;
      numLabel.y = slotY + 4;
      overlay.addChild(numLabel);

      if (isAiTaken) {
        const aiTag = new Text({
          text: 'AI',
          style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fill: 0x555555 }),
        });
        aiTag.anchor.set(0.5, 0.5);
        aiTag.x = sx + slotSize / 2;
        aiTag.y = slotY + slotSize / 2 + 6;
        overlay.addChild(aiTag);
      } else {
        // Clickable — select this slot
        const capturedIdx = globalIdx;
        const capturedGfx = slotGfx;
        const capturedSx = sx;
        openSlotGfx.push({ gfx: slotGfx, sx, globalIdx });

        slotGfx.on('pointertap', () => {
          this._selectedSlotIndex = capturedIdx;
          confirmBtn.visible = true;
          confirmLabel.visible = true;

          // Reset ALL open slots to default appearance
          for (const entry of openSlotGfx) {
            entry.gfx.clear();
            entry.gfx
              .roundRect(entry.sx, slotY, slotSize, slotSize, 4)
              .fill(0x12121e)
              .stroke({ color: rowColor, width: 2, alpha: 0.6 });
            entry.gfx.tint = 0xffffff;
          }

          // Highlight ONLY the selected slot
          capturedGfx.clear();
          capturedGfx
            .roundRect(capturedSx, slotY, slotSize, slotSize, 4)
            .fill(0x1a1a0a)
            .stroke({ color: GOLD, width: 3 });
        });
        slotGfx.on('pointerover', () => {
          if (this._selectedSlotIndex !== capturedIdx) {
            slotGfx.tint = 0xccccff;
          }
        });
        slotGfx.on('pointerout', () => {
          if (this._selectedSlotIndex !== capturedIdx) {
            slotGfx.tint = 0xffffff;
          }
        });
      }
    }

    // Confirm button
    const cbtnW = 180;
    const cbtnH = 44;
    const cbtnX = width / 2 - cbtnW / 2;
    const cbtnY = slotY + slotSize + 24;
    confirmBtn
      .roundRect(cbtnX, cbtnY, cbtnW, cbtnH, 6)
      .fill(0x12121e)
      .stroke({ color: GOLD, width: 2 });
    confirmBtn.eventMode = 'static';
    confirmBtn.cursor = 'pointer';
    overlay.addChild(confirmBtn);

    confirmLabel.x = width / 2;
    confirmLabel.y = cbtnY + cbtnH / 2;
    overlay.addChild(confirmLabel);

    confirmBtn.on('pointertap', () => {
      if (this._selectedSlotIndex >= 0) {
        deductEntryFee();
        this._startCountdown();
      }
    });
    confirmBtn.on('pointerover', () => { confirmBtn.tint = 0xddddaa; });
    confirmBtn.on('pointerout', () => { confirmBtn.tint = 0xffffff; });

    this.container.addChild(overlay);
  }

  /**
   * Initialize the raid engine with the player's chosen slot index.
   * Called after slot selection is confirmed. Builds the NFL timeline
   * with the correct hero index for the player.
   */
  private _initEngineWithSlot(slotIndex: number): void {
    if (!this._loadout) return;

    const playerHeroIdx = slotIndex;
    const playerRow = playerHeroIdx < 10 ? 'MELEE' as const : 'RANGED' as const;

    // Clear any default isPlayer flags, then set the correct one
    for (const h of this._engine.heroes) {
      (h as { isPlayer: boolean }).isPlayer = false;
    }
    const playerHero = this._engine.heroes[playerHeroIdx];
    if (playerHero) {
      (playerHero as { isPlayer: boolean }).isPlayer = true;
    }

    // Build the player's ISimRaider with full loadout
    const weekPlayers = getPlayersForWeek(this._loadout.week ?? 1);
    const playerWeaponSlots: NflPlayer[] = [];
    const playerArmorSlots: string[] = [];
    let playerPointsSpent = 0;

    for (const slot of this._loadout.slots) {
      if (slot.kind === 'weapon') {
        const nflP = weekPlayers.find((p) => p.id === slot.entityId);
        if (nflP !== undefined) {
          playerWeaponSlots.push(nflP);
        }
      } else {
        playerArmorSlots.push(slot.entityId);
      }
      playerPointsSpent += slot.costPaid;
    }

    const playerRaider: ISimRaider = {
      heroIndex: playerHeroIdx,
      label: this._loadout.hero.label,
      displayName: this._loadout.hero.name,
      row: playerRow,
      isPlayer: true,
      nflPlayer: playerWeaponSlots[0],
      heroClass: this._loadout.hero.name,
      weaponSlots: playerWeaponSlots,
      armorSlots: playerArmorSlots,
      pointsSpent: playerPointsSpent,
    };

    // Build 19 AI raiders with random NFL player picks
    const simRaiders: ISimRaider[] = [playerRaider];
    const usedIndices = new Set([playerHeroIdx]);
    // Pre-filled slots from slot selection get loadouts too — don't skip them

    // AI raiders build proper loadouts from the week's available players
    // (weekPlayers already declared above for player loadout)
    const heroClasses = ['Warlord', 'Paladin', 'Duelist', 'Cleric', 'Necromancer'];
    // Slot configs per class: [weaponSlots, armorSlots, maxPerSlot[]]
    const classSlotConfigs: Record<string, { weapons: number; armor: number; maxCosts: number[] }> = {
      Warlord:     { weapons: 4, armor: 4, maxCosts: [5, 5, 5, 5] },
      Paladin:     { weapons: 3, armor: 5, maxCosts: [6, 5, 4] },
      Duelist:     { weapons: 5, armor: 3, maxCosts: [4, 4, 4, 4, 4] },
      Cleric:      { weapons: 3, armor: 5, maxCosts: [5, 5, 4] },
      Necromancer: { weapons: 4, armor: 4, maxCosts: [5, 5, 5, 5] },
    };

    for (let i = 0; i < 19; i++) {
      let idx = 0;
      while (usedIndices.has(idx) && idx < 20) idx++;
      if (idx >= 20) break;
      usedIndices.add(idx);

      // Pick a random hero class
      const heroClass = heroClasses[Math.floor(Math.random() * heroClasses.length)] ?? 'Warlord';
      const aiRow = idx < 10 ? 'MELEE' as const : 'RANGED' as const;
      const slotCfg = classSlotConfigs[heroClass] ?? classSlotConfigs['Warlord']!;

      // Build a budget-based loadout: fill weapon slots respecting per-slot caps
      let budget = 20;
      const aiPlayers: NflPlayer[] = [];
      const shuffledPlayers = [...weekPlayers].sort(() => Math.random() - 0.5);

      for (let s = 0; s < slotCfg.weapons; s++) {
        if (budget <= 0) break;
        const maxCost = slotCfg.maxCosts[s] ?? 5;
        // Find a player that fits this slot's cap and remaining budget
        let eligible = shuffledPlayers.filter(
          (p) => p.cost <= Math.min(maxCost, budget) && !aiPlayers.includes(p),
        );
        // Fallback: if no eligible players at this cost cap, try any affordable player
        if (eligible.length === 0) {
          eligible = shuffledPlayers.filter(
            (p) => p.cost <= budget && !aiPlayers.includes(p),
          );
        }
        if (eligible.length > 0) {
          const pick = eligible[Math.floor(Math.random() * eligible.length)]!;
          aiPlayers.push(pick);
          budget -= pick.cost;
        }
      }

      // Generate prop bet names for armor slots
      const propBetNames = ['Q1 Over/Under', 'First TD Scorer', 'Total Points O/U', 'First Turnover', 'Anytime TD'];
      const aiProps: string[] = [];
      for (let s = 0; s < slotCfg.armor && budget > 0; s++) {
        const propCost = Math.min(2, budget);
        budget -= propCost;
        aiProps.push(propBetNames[s % propBetNames.length] ?? 'Prop Bet');
      }

      const pointsSpent = 20 - budget;
      const primaryPlayer = aiPlayers[0] ?? shuffledPlayers[0];
      if (primaryPlayer !== undefined) {
        const raider: ISimRaider = {
          heroIndex: idx,
          label: primaryPlayer.position,
          displayName: `${heroClass} ${i + 1}`,
          row: aiRow,
          isPlayer: false,
          nflPlayer: primaryPlayer,
          heroClass,
          weaponSlots: aiPlayers,
          armorSlots: aiProps,
          pointsSpent,
        };
        simRaiders.push(raider);
      }
    }

    this._allSimRaiders = simRaiders;
    const weekTimeline = getTimelineForWeek(this._loadout.week ?? 1);
    const genConfig = { ...DEFAULT_NFL_GENERATOR_CONFIG, scoringTimeline: weekTimeline };
    const gen = new NflEventGenerator(genConfig);
    this._nflTimeline = gen.generate(simRaiders);

    // Build a map of ALL scoring plays by beat (for Sports Feed — shows every score)
    this._allScoringByBeat = new Map();
    for (const play of weekTimeline) {
      const beat = Math.min(
        sundayTimeToBeat(play.realNflTimeS, genConfig.beatIntervalSeconds, play.gameId),
        genConfig.totalBeats,
      );
      let arr = this._allScoringByBeat.get(beat);
      if (arr === undefined) {
        arr = [];
        this._allScoringByBeat.set(beat, arr);
      }
      arr.push(play);
    }

    // Generate dynamic wave sequence based on this week's total FP
    const totalFp = calculateTotalFp(this._nflTimeline);
    // Week 4 = very easy for testing successful raids / chest rewards
    const weekNum = this._loadout.week ?? 1;
    const difficulty = weekNum === 4 ? 0.3 : weekNum === 1 ? 0.85 : 0.9;
    const dynamicWaves = generateWaveSequence({
      totalExpectedFp: totalFp,
      difficulty,
      heroCount: 20,
      heroBaseDamage: this._engine.config.heroBaseDamage,
      avgAttackMultiplier: 1.1,
      raidDurationSeconds: NFL_CLOCK_RAID_DURATION_S,
      beatIntervalSeconds: this._engine.config.beatIntervalSeconds,
      fpToDamageFactor: DEFAULT_NFL_GENERATOR_CONFIG.fpToDamageFactor,
      bossName: this._engine.bossName,
      seed: `week-${this._loadout.week ?? 1}`,
    });
    this._engine.replaceWaves(dynamicWaves);

    // Update the diorama to highlight the player's actual slot
    this._highlightPlayerSlot(slotIndex);
    this._refreshHud();
  }

  /**
   * Transition SLOT_SELECT → COUNTDOWN.
   * Removes the slot-select overlay and builds the countdown overlay.
   */
  private _startCountdown(): void {
    // Initialize engine with the player's chosen slot
    if (this._selectedSlotIndex >= 0) {
      this._initEngineWithSlot(this._selectedSlotIndex);
    }

    // Remove slot select overlay
    if (this._slotSelectOverlay !== undefined) {
      this._slotSelectOverlay.destroy({ children: true });
      this._slotSelectOverlay = undefined;
    }

    this._phase = 'COUNTDOWN';
    this._countdownRemaining = COUNTDOWN_DURATION_S;
    this._buildCountdownOverlay();
  }

  /**
   * Build the 10-second countdown overlay.
   * AI slots animate into position during this window.
   */
  private _buildCountdownOverlay(): void {
    const { width, height } = this._app.screen;
    const overlay = new Container();
    this._countdownOverlay = overlay;

    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.45 });
    overlay.addChild(bg);

    const label = new Text({
      text: 'RAID STARTS IN',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 18, fill: 0x8888aa, letterSpacing: 2 }),
    });
    label.anchor.set(0.5, 0.5);
    label.x = width / 2;
    label.y = height / 2 - 40;
    overlay.addChild(label);

    const countdownText = new Text({
      text: `${COUNTDOWN_DURATION_S}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 80,
        fontWeight: 'bold',
        fill: GOLD,
        dropShadow: true,
      }),
    });
    countdownText.anchor.set(0.5, 0.5);
    countdownText.x = width / 2;
    countdownText.y = height / 2 + 20;
    this._countdownText = countdownText;
    overlay.addChild(countdownText);

    const aiLabel = new Text({
      text: 'AI raiders filling slots...',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 14, fill: 0x556677 }),
    });
    aiLabel.anchor.set(0.5, 0.5);
    aiLabel.x = width / 2;
    aiLabel.y = height / 2 + 80;
    overlay.addChild(aiLabel);

    this.container.addChild(overlay);
  }

  private _refreshCountdownText(): void {
    if (this._countdownText !== undefined) {
      this._countdownText.text = `${Math.ceil(Math.max(0, this._countdownRemaining))}`;
    }
  }

  /**
   * Transition COUNTDOWN → COMBAT.
   * Removes countdown overlay and starts the engine.
   */
  private _startCombat(): void {
    if (this._countdownOverlay !== undefined) {
      this._countdownOverlay.destroy({ children: true });
      this._countdownOverlay = undefined;
    }
    this._phase = 'COMBAT';
    this._buildNflClock();
  }

  /**
   * Build the NFL real-time clock display in the HUD.
   * Clock maps engine elapsedSeconds (0–NFL_CLOCK_RAID_DURATION_S) to
   * 10:00 AM – 10:00 PM.
   *
   * spec: design/gdd/raid-arena.md §3.12 (NFL clock display)
   */
  private _buildNflClock(): void {
    const { width } = this._app.screen;

    const clockLabel = new Text({
      text: '10:00 AM',
      style: new TextStyle({
        fontFamily: 'Arial, monospace',
        fontSize: 13,
        fill: 0x88aacc,
        letterSpacing: 1,
      }),
    });
    clockLabel.anchor.set(1, 0);
    clockLabel.x = width - 14;
    clockLabel.y = HP_BAR_TOP + HUD_VALUE_FONT_SIZE + 8 + SPEED_BTN_H + 8;
    this._nflClockLabel = clockLabel;
    this._hud.addChild(clockLabel);

    // Active games counter — shows how many NFL games are live right now
    const gamesLabel = new Text({
      text: '🏈 0 games active',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x668899,
      }),
    });
    gamesLabel.anchor.set(1, 0);
    gamesLabel.x = width - 14;
    gamesLabel.y = clockLabel.y + 18;
    this._activeGamesLabel = gamesLabel;
    this._hud.addChild(gamesLabel);
  }

  private _refreshNflClock(): void {
    if (this._nflClockLabel === undefined) return;

    const elapsed = Math.min(this._engine.elapsedSeconds, NFL_CLOCK_RAID_DURATION_S);
    const frac = elapsed / NFL_CLOCK_RAID_DURATION_S;
    const totalMinutes = frac * NFL_CLOCK_SPAN_HOURS * 60;
    const clockHour24 = NFL_CLOCK_START_HOUR + Math.floor(totalMinutes / 60);
    const clockMin = Math.floor(totalMinutes % 60);

    const ampm = clockHour24 < 12 ? 'AM' : 'PM';
    const hour12 = clockHour24 % 12 === 0 ? 12 : clockHour24 % 12;
    const minStr = clockMin.toString().padStart(2, '0');

    this._nflClockLabel.text = `${hour12}:${minStr} ${ampm}`;

    // Active games: derive from actual NFL timeline event timestamps
    if (this._activeGamesLabel !== undefined) {
      const activeCount = this._getActiveGamesCount(elapsed);
      this._activeGamesLabel.text = `🏈 ${activeCount} game${activeCount !== 1 ? 's' : ''} active`;
      this._activeGamesLabel.style.fill = activeCount > 4 ? 0x55ff88 : activeCount > 0 ? 0x88aacc : 0x555566;
    }
  }

  // =========================================================================
  // Diorama construction
  // =========================================================================

  private _buildDiorama(): void {
    const { width, height } = this._app.screen;

    // Full-screen background
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill(BG_COLOR);
    this._diorama.addChild(bg);

    // Origin: center of screen, slightly above mid to leave room for hero arcs
    const ox = width / 2;
    const oy = height * 0.52;

    this._bossPosition = { x: ox, y: oy - 290 };

    this._buildFloor(ox, oy, width, height);
    // Goblin stands removed — arena master decoration only, not gameplay
    // this._buildGoblinStands(ox, oy);
    this._buildBossArea(ox, oy);
    this._buildArchway(ox, oy);
    this._buildDisplayPanels(ox, oy);
    this._buildMobPlatform(ox, oy);
    this._buildHeroSlots(ox, oy);
  }

  // ---------------------------------------------------------------------------
  // Floor
  // ---------------------------------------------------------------------------

  private _buildFloor(ox: number, oy: number, width: number, height: number): void {
    // Dark background fill
    const bgFill = new Graphics();
    bgFill.rect(0, 0, width, height).fill(0x08080e);
    this._diorama.addChild(bgFill);

    // Colosseum arches in the background (spectator stands hint)
    const arches = new Graphics();
    const archCount = 7;
    const archW = width / (archCount + 1);
    for (let i = 0; i < archCount; i++) {
      const ax = archW * (i + 1);
      const ay = 30;
      arches.moveTo(ax - 25, ay + 40);
      arches.arc(ax, ay + 40, 25, Math.PI, 0);
      arches.moveTo(ax - 22, ay + 40);
      arches.lineTo(ax - 22, ay);
      arches.moveTo(ax + 22, ay + 40);
      arches.lineTo(ax + 22, ay);
    }
    arches.stroke({ color: 0x1a1a2a, width: 1.5, alpha: 0.4 });
    this._diorama.addChild(arches);

    // Isometric diamond arena floor
    const diamondW = width * 0.85;
    const diamondH = (height - oy + 80) * 0.9;
    const diamond = new Graphics();
    diamond.poly([
      ox, oy - 100,           // top
      ox + diamondW / 2, oy + diamondH / 3,  // right
      ox, oy + diamondH * 0.7, // bottom
      ox - diamondW / 2, oy + diamondH / 3,  // left
    ]);
    diamond.fill({ color: FLOOR_COLOR, alpha: 0.8 });
    diamond.stroke({ color: 0x222233, width: 2, alpha: 0.6 });
    this._diorama.addChild(diamond);

    // Lighter center combat zone
    const centerDiamond = new Graphics();
    const cScale = 0.35;
    centerDiamond.poly([
      ox, oy - 100 * cScale + oy * (1 - cScale),
      ox + diamondW / 2 * cScale, oy + diamondH / 3 * cScale + oy * (1 - cScale) - 30,
      ox, oy + diamondH * 0.7 * cScale + oy * (1 - cScale) - 60,
      ox - diamondW / 2 * cScale, oy + diamondH / 3 * cScale + oy * (1 - cScale) - 30,
    ]);
    centerDiamond.fill({ color: 0x161622, alpha: 0.5 });
    this._diorama.addChild(centerDiamond);

    // Stone grid lines on the floor
    const grid = new Graphics();
    const gridSpacing = 40;
    const lineCount = Math.ceil(diamondH / gridSpacing) + 3;
    for (let i = 0; i < lineCount; i++) {
      const y = oy - 100 + i * gridSpacing;
      grid.moveTo(ox - diamondW / 2, y).lineTo(ox + diamondW / 2, y);
    }
    const vCount = Math.ceil(diamondW / gridSpacing) + 1;
    for (let i = 0; i < vCount; i++) {
      const x = ox - diamondW / 2 + i * gridSpacing;
      grid.moveTo(x, oy - 100).lineTo(x, oy + diamondH * 0.7);
    }
    grid.stroke({ color: GRID_COLOR, width: 1, alpha: 0.25 });
    this._diorama.addChild(grid);

    // Arena border walls (subtle stone wall edges)
    const walls = new Graphics();
    walls.poly([
      ox, oy - 105,
      ox + diamondW / 2 + 5, oy + diamondH / 3,
      ox, oy + diamondH * 0.7 + 5,
      ox - diamondW / 2 - 5, oy + diamondH / 3,
    ]);
    walls.stroke({ color: 0x2a2a3a, width: 3, alpha: 0.5 });
    this._diorama.addChild(walls);
  }

  // ---------------------------------------------------------------------------
  // Goblin stands
  // ---------------------------------------------------------------------------

  private _buildGoblinStands(ox: number, oy: number): void {
    const sides: Array<'left' | 'right'> = ['left', 'right'];

    for (const side of sides) {
      for (let i = 0; i < GOBLIN_STANDS_PER_SIDE; i++) {
        const sign = side === 'left' ? -1 : 1;
        const standX = ox + sign * (MELEE_ARC_RADIUS + 30 + i * (GOBLIN_STAND_W + 8));
        const standY = oy - 160 - i * 10; // stagger depth

        // Stand base
        const stand = new Graphics();
        stand
          .rect(
            standX - GOBLIN_STAND_W / 2,
            standY - GOBLIN_STAND_H / 2,
            GOBLIN_STAND_W,
            GOBLIN_STAND_H,
          )
          .fill(GOBLIN_STAND_COLOR)
          .stroke({ color: GOLD_DIM, width: 1, alpha: 0.4 });
        this._diorama.addChild(stand);

        // Goblin sprite (placeholder rectangle)
        const goblin = new Graphics();
        goblin
          .rect(
            standX - GOBLIN_SIZE / 2,
            standY - GOBLIN_STAND_H / 2 - GOBLIN_SIZE - 2,
            GOBLIN_SIZE,
            GOBLIN_SIZE,
          )
          .fill(GOBLIN_COLOR);
        this._diorama.addChild(goblin);

        // Goblin label
        const lbl = new Text({
          text: 'g',
          style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fill: 0xffffff }),
        });
        lbl.anchor.set(0.5, 0.5);
        lbl.x = standX;
        lbl.y = standY - GOBLIN_STAND_H / 2 - GOBLIN_SIZE / 2 - 2;
        this._diorama.addChild(lbl);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Boss area + King Orc throne
  // ---------------------------------------------------------------------------

  private _buildBossArea(ox: number, oy: number): void {
    const bossY = oy - 310;

    // Boss area platform
    const bossArea = new Graphics();
    bossArea
      .rect(ox - BOSS_AREA_W / 2, bossY - BOSS_AREA_H / 2, BOSS_AREA_W, BOSS_AREA_H)
      .fill(BOSS_AREA_COLOR)
      .stroke({ color: 0x660000, width: 2 });
    this._diorama.addChild(bossArea);

    // "BOSS AREA" label
    const areaLabel = new Text({
      text: 'BOSS AREA',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: 0x884444, letterSpacing: 2 }),
    });
    areaLabel.anchor.set(0.5, 1);
    areaLabel.x = ox;
    areaLabel.y = bossY - BOSS_AREA_H / 2 - 4;
    this._diorama.addChild(areaLabel);

    // King Orc throne (placeholder)
    const kingOrc = new Graphics();
    kingOrc
      .rect(
        ox - KING_ORC_SIZE / 2,
        bossY - KING_ORC_SIZE / 2,
        KING_ORC_SIZE,
        KING_ORC_SIZE,
      )
      .fill(KING_ORC_COLOR)
      .stroke({ color: GOLD, width: 2 });
    this._diorama.addChild(kingOrc);

    // Crown indicator
    const crownLabel = new Text({
      text: '♛',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 20, fill: GOLD }),
    });
    crownLabel.anchor.set(0.5, 0.5);
    crownLabel.x = ox;
    crownLabel.y = bossY;
    this._diorama.addChild(crownLabel);

    // "KING ORC" label — he's the arena master, NOT the boss
    const nameLabel = new Text({
      text: 'KING ORC',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fill: 0x88cc88, letterSpacing: 1 }),
    });
    nameLabel.anchor.set(0.5, 0);
    nameLabel.x = ox;
    nameLabel.y = bossY + KING_ORC_SIZE / 2 + 4;
    this._diorama.addChild(nameLabel);
  }

  // ---------------------------------------------------------------------------
  // Entry archway
  // ---------------------------------------------------------------------------

  private _buildArchway(ox: number, oy: number): void {
    const archY = oy - 200;

    // --- Shadow pillars (behind, for depth) ---
    const pillarShadow = new Graphics();
    const pillarW = 18;
    pillarShadow
      .rect(ox - ARCH_W / 2 - 6, archY - ARCH_H - 10, pillarW, ARCH_H + 15)
      .fill(0x0a0a12)
      .rect(ox + ARCH_W / 2 - pillarW + 6, archY - ARCH_H - 10, pillarW, ARCH_H + 15)
      .fill(0x0a0a12);
    this._diorama.addChild(pillarShadow);

    // --- Stone pillars (front) ---
    const pillars = new Graphics();
    pillars
      .rect(ox - ARCH_W / 2, archY - ARCH_H, 14, ARCH_H)
      .fill(0x1a1a28)
      .stroke({ color: 0x2a2a3a, width: 1 })
      .rect(ox + ARCH_W / 2 - 14, archY - ARCH_H, 14, ARCH_H)
      .fill(0x1a1a28)
      .stroke({ color: 0x2a2a3a, width: 1 });
    this._diorama.addChild(pillars);

    // --- Outer arch (thick, stone) ---
    const outerArch = new Graphics();
    outerArch
      .arc(ox, archY - ARCH_H, ARCH_W / 2 + 8, Math.PI, 0)
      .fill(0x1a1a28)
      .stroke({ color: ARCH_BORDER_COLOR, width: 2 });
    this._diorama.addChild(outerArch);

    // --- Inner arch (dark void — the opening) ---
    const innerArch = new Graphics();
    innerArch
      .rect(ox - ARCH_W / 2 + 14, archY - ARCH_H + 5, ARCH_W - 28, ARCH_H - 5)
      .fill(ARCH_COLOR);
    innerArch
      .arc(ox, archY - ARCH_H + 5, ARCH_W / 2 - 14, Math.PI, 0)
      .fill(ARCH_COLOR);
    this._diorama.addChild(innerArch);

    // --- Iron bars across the opening ---
    const bars = new Graphics();
    const barCount = 5;
    const barSpacing = (ARCH_W - 28) / (barCount + 1);
    for (let i = 1; i <= barCount; i++) {
      const bx = ox - ARCH_W / 2 + 14 + i * barSpacing;
      bars.moveTo(bx, archY - ARCH_H + 15).lineTo(bx, archY);
    }
    bars.stroke({ color: 0x333344, width: 2, alpha: 0.6 });
    this._diorama.addChild(bars);

    // --- Horizontal iron bar ---
    const hBar = new Graphics();
    hBar.moveTo(ox - ARCH_W / 2 + 16, archY - ARCH_H / 2)
      .lineTo(ox + ARCH_W / 2 - 16, archY - ARCH_H / 2);
    hBar.stroke({ color: 0x333344, width: 2, alpha: 0.5 });
    this._diorama.addChild(hBar);

    // --- Capstone / keystone at top of arch ---
    const keystone = new Graphics();
    keystone
      .roundRect(ox - 12, archY - ARCH_H - 22, 24, 16, 3)
      .fill(0x222233)
      .stroke({ color: GOLD_DIM, width: 1, alpha: 0.6 });
    this._diorama.addChild(keystone);

    // --- ENTRANCE label ---
    const doorLabel = new Text({
      text: 'ENTRANCE',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 9,
        fontWeight: 'bold',
        fill: 0x554455,
        letterSpacing: 3,
      }),
    });
    doorLabel.anchor.set(0.5, 0.5);
    doorLabel.x = ox;
    doorLabel.y = archY - 8;
    this._diorama.addChild(doorLabel);
  }

  // ---------------------------------------------------------------------------
  // Display panels
  // ---------------------------------------------------------------------------

  /** Left panel: mob announcements feed. */
  private _mobFeedLines: string[] = [];
  private _mobFeedText: Text | undefined;

  /** Right panel: NFL Red Zone scoring feed. */
  private _redZoneFeedLines: string[] = [];
  private _redZoneFeedText: Text | undefined;

  /** Max lines shown per display panel. */
  private static readonly PANEL_MAX_LINES = 12;

  private _buildDisplayPanels(ox: number, oy: number): void {
    const panelY = oy - 200;
    const panelOffsetX = ARCH_W / 2 + 10 + PANEL_W / 2;

    // --- LEFT PANEL: Arena Mob Ticker ---
    const leftX = ox - panelOffsetX;
    this._buildPanelFrame(leftX, panelY, '⚔️ ARENA FEED');
    // Text anchored to the BOTTOM of the panel so the newest lines are always
    // visible even on shorter screens where the panel top may be off-screen.
    const mobText = new Text({
      text: '🏟️ The arena awaits...',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 12,
        fill: 0xddcc99,
        wordWrap: true,
        wordWrapWidth: PANEL_W - 16,
        lineHeight: 16,
      }),
    });
    mobText.anchor.set(0, 1);
    mobText.x = leftX - PANEL_W / 2 + 7;
    mobText.y = panelY - 10;
    this._diorama.addChild(mobText);
    this._mobFeedText = mobText;

    // --- RIGHT PANEL: Red Zone Scoring Feed ---
    const rightX = ox + panelOffsetX;
    this._buildPanelFrame(rightX, panelY, '🏈 SPORTS FEED');
    const rzText = new Text({
      text: '📺 Waiting for kickoff...',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 12,
        fill: 0xeecc88,
        wordWrap: true,
        wordWrapWidth: PANEL_W - 16,
        lineHeight: 16,
      }),
    });
    rzText.anchor.set(0, 1);
    rzText.x = rightX - PANEL_W / 2 + 7;
    rzText.y = panelY - 10;
    this._diorama.addChild(rzText);
    this._redZoneFeedText = rzText;
  }

  private _buildPanelFrame(cx: number, panelY: number, label: string): void {
    const px = cx - PANEL_W / 2;
    const py = panelY - PANEL_H;

    // TV outer frame (dark border for depth)
    const outerFrame = new Graphics();
    outerFrame
      .roundRect(px - 4, py - 4, PANEL_W + 8, PANEL_H + 8, 10)
      .fill(0x0d0d18)
      .stroke({ color: 0x222233, width: 3 });
    this._diorama.addChild(outerFrame);

    // TV screen (main panel)
    const panel = new Graphics();
    panel
      .roundRect(px, py, PANEL_W, PANEL_H, 8)
      .fill(PANEL_COLOR)
      .stroke({ color: 0x1a1a2e, width: 2 });
    this._diorama.addChild(panel);

    // Inner glow line (faint cyan/green for "powered on" feel)
    const innerGlow = new Graphics();
    innerGlow
      .roundRect(px + 2, py + 2, PANEL_W - 4, PANEL_H - 4, 6)
      .stroke({ color: 0x224444, width: 1, alpha: 0.4 });
    this._diorama.addChild(innerGlow);

    // Scanlines for CRT TV effect (very subtle)
    const scanlines = new Graphics();
    const lineGap = 6;
    const lineCount = Math.floor(PANEL_H / lineGap);
    for (let i = 0; i < lineCount; i++) {
      const ly = py + i * lineGap + 3;
      scanlines.moveTo(px + 6, ly).lineTo(px + PANEL_W - 6, ly);
    }
    scanlines.stroke({ color: 0x224422, width: 1, alpha: 0.06 });
    this._diorama.addChild(scanlines);

    // TV stand / mount bracket (small rect below the panel)
    const bracket = new Graphics();
    bracket
      .rect(cx - 15, panelY + 2, 30, 6)
      .fill(0x1a1a28)
      .stroke({ color: 0x222233, width: 1 });
    this._diorama.addChild(bracket);

    // Label above panel
    const lbl = new Text({
      text: label,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 10,
        fontWeight: 'bold',
        fill: GOLD_DIM,
        letterSpacing: 2,
      }),
    });
    lbl.anchor.set(0.5, 1);
    lbl.x = cx;
    lbl.y = py - 6;
    this._diorama.addChild(lbl);
  }

  /**
   * Calculate what percentage of raiders in this raid own a given player.
   * Checks all 20 sim raiders' NFL player names.
   */
  private _calcOwnershipPct(playerName: string): number {
    if (this._allSimRaiders.length === 0) return 0;
    const nameLower = playerName.toLowerCase();
    let count = 0;
    for (const raider of this._allSimRaiders) {
      if (raider.nflPlayer !== undefined) {
        if (raider.nflPlayer.name.toLowerCase().includes(nameLower) ||
            nameLower.includes(raider.nflPlayer.name.toLowerCase())) {
          count++;
        }
      }
    }
    return Math.round((count / this._allSimRaiders.length) * 100);
  }

  /** Push a new line to the mob announcements panel. */
  pushMobFeedLine(line: string): void {
    this._mobFeedLines.push(line);
    if (this._mobFeedLines.length > RaidArenaScene.PANEL_MAX_LINES) {
      this._mobFeedLines.shift();
    }
    if (this._mobFeedText !== undefined) {
      this._mobFeedText.text = this._mobFeedLines.join('\n');
    }
  }

  /** Push a new line to the Red Zone scoring panel. */
  pushRedZoneLine(line: string): void {
    this._redZoneFeedLines.push(line);
    if (this._redZoneFeedLines.length > RaidArenaScene.PANEL_MAX_LINES) {
      this._redZoneFeedLines.shift();
    }
    if (this._redZoneFeedText !== undefined) {
      this._redZoneFeedText.text = this._redZoneFeedLines.join('\n');
    }
  }

  // ---------------------------------------------------------------------------
  // Mob platform (static base — dynamic mobs added by engine callbacks)
  // ---------------------------------------------------------------------------

  private _buildMobPlatform(ox: number, oy: number): void {
    const platY = oy - 110;
    const pw = MOB_PLATFORM_W;
    const ph = MOB_PLATFORM_H;
    const depth = 18; // tall front face for elevated stage look

    // Side faces (left and right trapezoids for perspective)
    const leftSide = new Graphics();
    leftSide.poly([
      ox - pw / 2, platY - ph / 2,
      ox - pw / 2, platY + ph / 2 + depth,
      ox - pw / 2 + 10, platY + ph / 2 + depth - 4,
      ox - pw / 2 + 10, platY - ph / 2 + 2,
    ]);
    leftSide.fill(0x0d0404);
    this._diorama.addChild(leftSide);

    const rightSide = new Graphics();
    rightSide.poly([
      ox + pw / 2, platY - ph / 2,
      ox + pw / 2, platY + ph / 2 + depth,
      ox + pw / 2 - 10, platY + ph / 2 + depth - 4,
      ox + pw / 2 - 10, platY - ph / 2 + 2,
    ]);
    rightSide.fill(0x0d0404);
    this._diorama.addChild(rightSide);

    // Front face (elevated stage — most visible)
    const front = new Graphics();
    front
      .rect(ox - pw / 2, platY + ph / 2, pw, depth)
      .fill(0x1a0808)
      .stroke({ color: 0x441111, width: 1 });
    this._diorama.addChild(front);

    // Front face detail — stone block lines
    const stoneLines = new Graphics();
    for (let i = 1; i < 4; i++) {
      const ly = platY + ph / 2 + i * (depth / 4);
      stoneLines.moveTo(ox - pw / 2 + 4, ly).lineTo(ox + pw / 2 - 4, ly);
    }
    stoneLines.stroke({ color: 0x331111, width: 1, alpha: 0.4 });
    this._diorama.addChild(stoneLines);

    // Top face (platform surface where mobs stand)
    const top = new Graphics();
    top
      .rect(ox - pw / 2, platY - ph / 2, pw, ph)
      .fill(MOB_PLATFORM_COLOR)
      .stroke({ color: 0x551111, width: 2 });
    this._diorama.addChild(top);

    // Inner edge detail (arena ring on the platform)
    const ring = new Graphics();
    ring
      .ellipse(ox, platY, pw / 2 - 10, ph / 2 - 5)
      .stroke({ color: 0x441111, width: 1, alpha: 0.5 });
    this._diorama.addChild(ring);

    // "ARENA" text on the platform surface
    const arenaText = new Text({
      text: 'COMBAT ZONE',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 8,
        fontWeight: 'bold',
        fill: 0x331111,
        letterSpacing: 3,
      }),
    });
    arenaText.anchor.set(0.5, 0.5);
    arenaText.x = ox;
    arenaText.y = platY + ph / 2 - 8;
    this._diorama.addChild(arenaText);
  }

  // ---------------------------------------------------------------------------
  // Hero slots
  // ---------------------------------------------------------------------------

  private _buildHeroSlots(ox: number, oy: number): void {
    this._buildHeroArc(ox, oy, 'MELEE');
    this._buildHeroArc(ox, oy, 'RANGED');
  }

  private _buildHeroArc(
    ox: number,
    oy: number,
    row: 'MELEE' | 'RANGED',
  ): void {
    const count = row === 'MELEE' ? MELEE_SLOT_COUNT : RANGED_SLOT_COUNT;
    const radius = row === 'MELEE' ? MELEE_ARC_RADIUS : RANGED_ARC_RADIUS;

    // Arc centred at bottom (pointing down, opening upward so heroes face the mob)
    const startAngle = Math.PI / 2 - ARC_SPREAD_RAD / 2;

    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0.5 : i / (count - 1);
      const angle = startAngle + t * ARC_SPREAD_RAD;

      const hx = ox + Math.cos(angle) * radius;
      const hy = oy + Math.sin(angle) * radius * 0.45; // flatten for isometric feel

      // Global index: melee = i (0–9), ranged = i+10 (10–19)
      const globalIndex = row === 'MELEE' ? i : i + 10;

      const descriptor: HeroSlotDescriptor = {
        slotIndex: i,
        row,
        label: HERO_LABELS[i % HERO_LABELS.length] ?? '?',
        color: HERO_COLORS[i % HERO_COLORS.length] ?? 0x888888,
        isPlayer: false, // Updated after slot selection via _highlightPlayerSlot()
      };

      const heroContainer = this._drawHeroSlot(hx, hy, descriptor);
      this._heroContainers[globalIndex] = heroContainer;
      this._heroPositions[globalIndex] = { x: hx, y: hy };
    }
  }

  /**
   * Draw a single hero slot and return its Container for later manipulation.
   */
  private _drawHeroSlot(x: number, y: number, desc: HeroSlotDescriptor): Container {
    const cont = new Container();
    const half = HERO_SPRITE_SIZE / 2;

    // Player hero gets a gold glow circle behind
    if (desc.isPlayer) {
      const glow = new Graphics();
      glow
        .ellipse(x, y + 2, half + 6, (half + 6) * 0.5)
        .fill({ color: GOLD, alpha: 0.15 })
        .stroke({ color: PLAYER_BORDER_COLOR, width: PLAYER_BORDER_W });
      cont.addChild(glow);
    }

    // Hero body — cylindrical tube with height
    const tubeRadius = half; // horizontal radius
    const tubeEllipseY = tubeRadius * 0.45; // flattened for isometric perspective
    const tubeHeight = 22; // visible cylinder height

    const sprite = new Graphics();

    // Color shading
    const r = (desc.color >> 16) & 0xff;
    const g = (desc.color >> 8) & 0xff;
    const b = desc.color & 0xff;
    const bodyColor = desc.color;
    const darkColor = ((r * 0.5) << 16) | ((g * 0.5) << 8) | (b * 0.5);
    const lightColor = Math.min(0xff, r + 40) << 16 | Math.min(0xff, g + 40) << 8 | Math.min(0xff, b + 40);

    // Cylinder body (rectangle connecting top and bottom ellipses)
    sprite
      .rect(x - tubeRadius, y - tubeHeight, tubeRadius * 2, tubeHeight)
      .fill(bodyColor);

    // Left edge shadow (gradient illusion)
    sprite
      .rect(x - tubeRadius, y - tubeHeight, 4, tubeHeight)
      .fill({ color: darkColor, alpha: 0.6 });

    // Right edge highlight
    sprite
      .rect(x + tubeRadius - 4, y - tubeHeight, 4, tubeHeight)
      .fill({ color: lightColor, alpha: 0.3 });

    // Bottom ellipse (base — darker)
    sprite
      .ellipse(x, y, tubeRadius, tubeEllipseY)
      .fill(darkColor)
      .stroke({ color: 0x000000, width: 1, alpha: 0.3 });

    // Top ellipse (cap — lighter, this is the "head")
    sprite
      .ellipse(x, y - tubeHeight, tubeRadius, tubeEllipseY)
      .fill(lightColor)
      .stroke({ color: 0xffffff, width: 1, alpha: 0.3 });

    // Outline edges of cylinder body
    sprite.moveTo(x - tubeRadius, y).lineTo(x - tubeRadius, y - tubeHeight);
    sprite.moveTo(x + tubeRadius, y).lineTo(x + tubeRadius, y - tubeHeight);
    sprite.stroke({ color: 0x000000, width: 1, alpha: 0.2 });

    cont.addChild(sprite);

    // Label
    const lbl = new Text({
      text: desc.label,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: 0xffffff,
      }),
    });
    lbl.anchor.set(0.5, 0.5);
    lbl.x = x;
    lbl.y = y - 22; // Centered on top cap of cylinder
    cont.addChild(lbl);

    // Row indicator dot beneath cube
    const rowDot = new Graphics();
    const dotColor = desc.row === 'MELEE' ? 0xff6644 : 0x4488ff;
    rowDot.circle(x, y + half + 5, 3).fill(dotColor);
    cont.addChild(rowDot);

    // --- HP bar above hero ---
    const heroHpBarW = HERO_SPRITE_SIZE + 4;
    const heroHpBarH = 3;
    const heroHpCont = new Container();
    heroHpCont.x = x - heroHpBarW / 2;
    heroHpCont.y = y - 30; // Above the cylinder top cap
    heroHpCont.alpha = 0.7; // Always visible, brightens on hit

    const heroHpTrack = new Graphics();
    heroHpTrack.roundRect(0, 0, heroHpBarW, heroHpBarH, 1).fill(0x111111).stroke({ color: 0x333333, width: 0.5 });
    heroHpCont.addChild(heroHpTrack);

    const heroHpFill = new Graphics();
    heroHpFill.roundRect(0, 0, heroHpBarW, heroHpBarH, 1).fill(0x55ff88);
    heroHpCont.addChild(heroHpFill);

    cont.addChild(heroHpCont);

    const globalIdx = desc.row === 'MELEE' ? desc.slotIndex : desc.slotIndex + 10;
    this._heroHpBars.set(globalIdx, { container: heroHpCont, fill: heroHpFill, fadeTimer: 0 });

    // --- Hover hitbox for tooltip ---
    const hitArea = new Graphics();
    hitArea
      .rect(x - half - 4, y - half - 4, HERO_SPRITE_SIZE + 8, HERO_SPRITE_SIZE + 14)
      .fill({ color: 0x000000, alpha: 0.001 }); // invisible hitbox
    hitArea.eventMode = 'static';
    hitArea.cursor = 'pointer';
    cont.addChild(hitArea);

    hitArea.on('pointerover', () => {
      this._showHeroTooltip(globalIdx, x, y - half - 10);
    });
    hitArea.on('pointerout', () => {
      this._hideHeroTooltip();
    });

    this._diorama.addChild(cont);
    return cont;
  }

  /** Boss visual container (spawned on boss entrance). */
  private _bossVisual: Container | undefined;

  /**
   * Spawn a HUGE boss cylinder on the mob platform.
   * The boss is a massive visual centerpiece — much larger than any mob.
   */
  private _spawnBossVisual(bossName: string): void {
    // Clear existing mobs
    for (const [, gfx] of this._mobGraphics) {
      gfx.destroy();
    }
    this._mobGraphics.clear();
    this._mobPositions.clear();
    for (const [, hpBar] of this._mobHpBars) {
      hpBar.container.destroy({ children: true });
    }
    this._mobHpBars.clear();

    const { width, height } = this._app.screen;
    const ox = width / 2;
    const oy = height * 0.52;
    const platY = oy - 110;

    const bossCont = new Container();
    this._bossVisual = bossCont;

    const bossRadius = 55;
    const bossEllipseY = bossRadius * 0.4;
    const bossTubeH = 120; // MASSIVE — nearly fills the gate

    const bossColor = 0x220022;
    const bossDark = 0x110011;
    const bossLight = 0x442244;

    const gfx = new Graphics();

    // Glow aura underneath
    gfx
      .ellipse(ox, platY + 6, bossRadius + 12, (bossRadius + 12) * 0.4)
      .fill({ color: GOLD, alpha: 0.15 });

    // Cylinder body
    gfx
      .rect(ox - bossRadius, platY - bossTubeH, bossRadius * 2, bossTubeH)
      .fill(bossColor);

    // Left shadow
    gfx.rect(ox - bossRadius, platY - bossTubeH, 6, bossTubeH).fill({ color: bossDark, alpha: 0.7 });
    // Right highlight
    gfx.rect(ox + bossRadius - 6, platY - bossTubeH, 6, bossTubeH).fill({ color: bossLight, alpha: 0.4 });

    // Bottom ellipse
    gfx
      .ellipse(ox, platY, bossRadius, bossEllipseY)
      .fill(bossDark)
      .stroke({ color: 0xff2222, width: 2, alpha: 0.6 });

    // Top ellipse
    gfx
      .ellipse(ox, platY - bossTubeH, bossRadius, bossEllipseY)
      .fill(bossLight)
      .stroke({ color: GOLD, width: 2, alpha: 0.6 });

    // Edge lines
    gfx.moveTo(ox - bossRadius, platY).lineTo(ox - bossRadius, platY - bossTubeH);
    gfx.moveTo(ox + bossRadius, platY).lineTo(ox + bossRadius, platY - bossTubeH);
    gfx.stroke({ color: 0x330033, width: 1, alpha: 0.4 });

    // Menacing red eyes — big and glowing
    const eyeY = platY - bossTubeH * 0.55;
    // Eye glow
    gfx
      .circle(ox - 16, eyeY, 8).fill({ color: 0xff0000, alpha: 0.2 })
      .circle(ox + 16, eyeY, 8).fill({ color: 0xff0000, alpha: 0.2 });
    // Eye core
    gfx
      .circle(ox - 16, eyeY, 5).fill(0xff0000)
      .circle(ox + 16, eyeY, 5).fill(0xff0000);
    // Eye pupils
    gfx
      .circle(ox - 16, eyeY, 2).fill(0xffff00)
      .circle(ox + 16, eyeY, 2).fill(0xffff00);

    bossCont.addChild(gfx);

    // Boss name label
    const nameLabel = new Text({
      text: bossName,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: GOLD,
        dropShadow: true,
      }),
    });
    nameLabel.anchor.set(0.5, 0.5);
    nameLabel.x = ox;
    nameLabel.y = platY - bossTubeH - 15;
    bossCont.addChild(nameLabel);

    // Boss icon on top cap — large and imposing
    const bossIcon = new Text({
      text: '👑',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 36 }),
    });
    bossIcon.anchor.set(0.5, 0.5);
    bossIcon.x = ox;
    bossIcon.y = platY - bossTubeH;
    bossCont.addChild(bossIcon);

    // Boss HP bar (wide, above the boss)
    const bossHpW = bossRadius * 2 + 20;
    const bossHpH = 6;
    const bossHpTrack = new Graphics();
    bossHpTrack
      .roundRect(ox - bossHpW / 2, platY - bossTubeH - 28, bossHpW, bossHpH, 2)
      .fill(0x111111)
      .stroke({ color: 0x333333, width: 1 });
    bossCont.addChild(bossHpTrack);

    const bossHpFill = new Graphics();
    bossHpFill.roundRect(ox - bossHpW / 2, platY - bossTubeH - 28, bossHpW, bossHpH, 2).fill(0xff2222);
    bossCont.addChild(bossHpFill);

    // Store for HP updates
    this._bossHpBarGfx = { fill: bossHpFill, x: ox - bossHpW / 2, y: platY - bossTubeH - 28, w: bossHpW, h: bossHpH };

    this._diorama.addChild(bossCont);
  }

  /** Boss HP bar graphics reference for live updates. */
  private _bossHpBarGfx: { fill: Graphics; x: number; y: number; w: number; h: number } | undefined;

  /** Currently visible hero tooltip container. */
  private _heroTooltip: Container | undefined;

  /**
   * Show a floating info card above a hero slot with live stats.
   */
  private _showHeroTooltip(heroIndex: number, anchorX: number, anchorY: number): void {
    this._hideHeroTooltip();

    const hero = this._engine.heroes[heroIndex];
    if (!hero) return;

    const simRaider = this._allSimRaiders.find((r) => r.heroIndex === heroIndex);

    const tooltip = new Container();
    const hasLoadout = simRaider?.weaponSlots !== undefined && simRaider.weaponSlots.length > 0;
    // 3-column: players (left) | profile (center) | props (right)
    const colW = 110;
    const centerW = 120;
    const cardW = hasLoadout ? colW + centerW + colW + 20 : 200;
    const maxSlots = Math.max(simRaider?.weaponSlots?.length ?? 0, simRaider?.armorSlots?.length ?? 0, 4);
    const cardH = hasLoadout ? 80 + maxSlots * 14 : 130;
    const tx = Math.max(4, Math.min(anchorX - cardW / 2, this._app.screen.width - cardW - 4));
    const ty = Math.max(4, anchorY - cardH - 8);

    // Card background
    const bg = new Graphics();
    bg
      .roundRect(tx, ty, cardW, cardH, 6)
      .fill({ color: 0x0a0a14, alpha: 0.94 })
      .stroke({ color: hero.isPlayer ? GOLD : 0x333355, width: hero.isPlayer ? 2 : 1 });
    tooltip.addChild(bg);

    const row = heroIndex < 10 ? 'MELEE' : 'RANGED';
    const rowColorNum = row === 'MELEE' ? 0xff6644 : 0x4488ff;
    const className = simRaider?.heroClass ?? hero.label;

    // Header: class name + YOU tag
    let lineY = ty + 8;
    const header = new Text({
      text: `${className}${hero.isPlayer ? ' ⭐ YOU' : ''}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: hero.isPlayer ? GOLD : 0xddddee,
      }),
    });
    header.anchor.set(0.5, 0);
    header.x = tx + cardW / 2;
    header.y = lineY;
    tooltip.addChild(header);
    lineY += 18;

    // Row + slot
    const rowLine = new Text({
      text: `${row} — Slot ${(heroIndex % 10) + 1}`,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: rowColorNum }),
    });
    rowLine.anchor.set(0.5, 0);
    rowLine.x = tx + cardW / 2;
    rowLine.y = lineY;
    tooltip.addChild(rowLine);
    lineY += 14;

    // Stats line
    const statsLine = new Text({
      text: `HP: ${Math.round(hero.hp)}/${Math.round(hero.maxHp)}  FP: ${hero.fightPoints.toFixed(0)}  RP: ${hero.raidPoints.toFixed(0)}`,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: 0x99aabb }),
    });
    statsLine.anchor.set(0.5, 0);
    statsLine.x = tx + cardW / 2;
    statsLine.y = lineY;
    tooltip.addChild(statsLine);
    lineY += 14;

    // Kills + Deaths
    const combatLine = new Text({
      text: `Kills: ${hero.killShotsTotal}  Deaths: ${hero.deathCount}${hero.hp <= 0 ? '  💀 DEAD' : ''}`,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: hero.hp <= 0 ? 0xff4444 : 0x99aabb }),
    });
    combatLine.anchor.set(0.5, 0);
    combatLine.x = tx + cardW / 2;
    combatLine.y = lineY;
    tooltip.addChild(combatLine);
    lineY += 16;

    // --- 3-Column Loadout: Players (left) | Profile (center) | Props (right) ---
    if (hasLoadout && simRaider !== undefined) {
      const sep = new Graphics();
      sep.moveTo(tx + 10, lineY).lineTo(tx + cardW - 10, lineY);
      sep.stroke({ color: 0x333355, width: 1, alpha: 0.5 });
      tooltip.addChild(sep);
      lineY += 6;

      // Column headers
      const leftX = tx + 8;
      const centerX = tx + colW + 10;
      const rightX = tx + colW + centerW + 12;

      // Left header: PLAYERS
      const playersHeader = new Text({
        text: `⚔ PLAYERS`,
        style: new TextStyle({ fontFamily: 'Arial Black', fontSize: 8, fontWeight: 'bold', fill: 0xccddaa, letterSpacing: 1 }),
      });
      playersHeader.x = leftX;
      playersHeader.y = lineY;
      tooltip.addChild(playersHeader);

      // Center: points spent
      const ptsLabel = new Text({
        text: `${simRaider.pointsSpent ?? 0}/20 pts`,
        style: new TextStyle({ fontFamily: 'Arial Black', fontSize: 9, fontWeight: 'bold', fill: GOLD }),
      });
      ptsLabel.anchor.set(0.5, 0);
      ptsLabel.x = centerX + centerW / 2;
      ptsLabel.y = lineY;
      tooltip.addChild(ptsLabel);

      // Right header: PROP BETS
      const propsHeader = new Text({
        text: `🛡 PROPS`,
        style: new TextStyle({ fontFamily: 'Arial Black', fontSize: 8, fontWeight: 'bold', fill: 0x88aacc, letterSpacing: 1 }),
      });
      propsHeader.x = rightX;
      propsHeader.y = lineY;
      tooltip.addChild(propsHeader);

      lineY += 14;

      // Left column: weapon slots (players)
      const weapons = simRaider.weaponSlots ?? [];
      let leftY = lineY;
      for (let w = 0; w < weapons.length; w++) {
        const p = weapons[w]!;
        const slotText = new Text({
          text: `${p.position} ${p.name} ${p.cost}p`,
          style: new TextStyle({ fontFamily: 'Arial', fontSize: 9, fill: 0xccddaa }),
        });
        slotText.x = leftX;
        slotText.y = leftY;
        tooltip.addChild(slotText);
        leftY += 13;
      }

      // Right column: armor slots (prop bets)
      const armor = simRaider.armorSlots ?? [];
      let rightY = lineY;
      for (let a = 0; a < armor.length; a++) {
        const propText = new Text({
          text: armor[a] ?? '',
          style: new TextStyle({ fontFamily: 'Arial', fontSize: 9, fill: 0x88aacc }),
        });
        propText.x = rightX;
        propText.y = rightY;
        tooltip.addChild(propText);
        rightY += 13;
      }
    }

    // HP bar removed — shown above hero heads instead

    this._hud.addChild(tooltip);
    this._heroTooltip = tooltip;
  }

  /** Hide the currently displayed hero tooltip. */
  private _hideHeroTooltip(): void {
    if (this._heroTooltip !== undefined) {
      this._heroTooltip.destroy({ children: true });
      this._heroTooltip = undefined;
    }
  }

  /** Raid break overlay container (shown during 0-games dead hour). */
  private _raidBreakOverlay: Container | undefined;
  /** Whether the raid break is currently showing. */
  private _raidBreakActive: boolean = false;

  /**
   * Show or hide the raid break overlay based on active games count.
   * During the dead hour (4PM-5PM / 21,600s-25,200s), combat is paused
   * and a countdown overlay shows when the next game starts.
   */
  private _updateRaidBreakOverlay(activeGames: number): void {
    const shouldShow = activeGames === 0;

    if (shouldShow && !this._raidBreakActive) {
      // Show the break overlay
      this._raidBreakActive = true;
      this._buildRaidBreakOverlay();
    } else if (!shouldShow && this._raidBreakActive) {
      // Hide the break overlay
      this._raidBreakActive = false;
      if (this._raidBreakOverlay !== undefined) {
        this._raidBreakOverlay.destroy({ children: true });
        this._raidBreakOverlay = undefined;
      }
      this._pushEventFeedLine('⚡ Games resuming! Combat resumes!');
    }

    // Update countdown text if overlay is active
    if (this._raidBreakOverlay !== undefined && this._raidBreakCountdown !== undefined) {
      // SNF starts at 25,200 NFL-seconds (5:00 PM)
      const SNF_START_S = 25200;
      const remaining = Math.max(0, SNF_START_S - this._engine.elapsedSeconds);
      const mins = Math.floor(remaining / 60);
      const secs = Math.floor(remaining % 60);
      // Show in NFL-time (how many real minutes until SNF)
      this._raidBreakCountdown.text = `Next game in: ${mins}m ${secs.toString().padStart(2, '0')}s`;
    }
  }

  /** Countdown text inside the raid break overlay. */
  private _raidBreakCountdown: Text | undefined;

  private _buildRaidBreakOverlay(): void {
    const { width, height } = this._app.screen;
    const overlay = new Container();
    this._raidBreakOverlay = overlay;

    // Semi-transparent scrim
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.55 });
    overlay.addChild(bg);

    // "RAID BREAK" title
    const title = new Text({
      text: '⏸ RAID BREAK',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 32,
        fontWeight: 'bold',
        fill: GOLD,
        dropShadow: true,
      }),
    });
    title.anchor.set(0.5, 0.5);
    title.x = width / 2;
    title.y = height / 2 - 50;
    overlay.addChild(title);

    const subtitle = new Text({
      text: 'No active games — waiting for Sunday Night Football',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fill: 0x8888aa,
      }),
    });
    subtitle.anchor.set(0.5, 0.5);
    subtitle.x = width / 2;
    subtitle.y = height / 2 - 10;
    overlay.addChild(subtitle);

    // Countdown timer
    const countdown = new Text({
      text: 'Next game in: --:--',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 20,
        fontWeight: 'bold',
        fill: 0x55ff88,
      }),
    });
    countdown.anchor.set(0.5, 0.5);
    countdown.x = width / 2;
    countdown.y = height / 2 + 30;
    overlay.addChild(countdown);
    this._raidBreakCountdown = countdown;

    // Hint about speed
    const hint = new Text({
      text: 'Use speed controls to fast-forward through the break',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x555566,
      }),
    });
    hint.anchor.set(0.5, 0.5);
    hint.x = width / 2;
    hint.y = height / 2 + 65;
    overlay.addChild(hint);

    this._pushEventFeedLine('⏸ Raid break — no active games');
    this.container.addChild(overlay);
  }

  /**
   * Get the number of active NFL games at the given engine elapsed seconds.
   *
   * NFL Sunday schedule (all times as NFL-seconds from 10:00 AM start):
   *   Morning slate (7 games): 10:00 AM – 1:00 PM  =     0s – 10,800s
   *   Afternoon slate (4 games): 1:00 PM – 4:00 PM = 10,800s – 21,600s
   *   Dead hour (0 games):       4:00 PM – 5:00 PM = 21,600s – 25,200s
   *   Sunday Night Football (1): 5:00 PM – 10:00 PM = 25,200s – 43,200s
   */
  private _getActiveGamesCount(engineElapsedS: number): number {
    const t = engineElapsedS;

    // Morning: 10AM-1PM (0 – 10,800s) → 7 games
    if (t >= 0 && t < 10800) return 7;

    // Afternoon: 1PM-4PM (10,800 – 21,600s) → 4 games
    if (t >= 10800 && t < 21600) return 4;

    // Dead hour: 4PM-5PM (21,600 – 25,200s) → 0 games
    if (t >= 21600 && t < 25200) return 0;

    // SNF: 5PM-10PM (25,200 – 43,200s) → 1 game
    if (t >= 25200) return 1;

    return 0;
  }

  /**
   * Visually highlight the player's chosen slot with a gold glow border.
   * Called after slot selection is confirmed.
   */
  private _highlightPlayerSlot(globalIndex: number): void {
    const heroContainer = this._heroContainers[globalIndex];
    const pos = this._heroPositions[globalIndex];
    if (!heroContainer || !pos) return;

    // Add gold glow behind the hero sprite
    const half = HERO_SPRITE_SIZE / 2;
    const glowPad = PLAYER_BORDER_W + 2;
    const glow = new Graphics();
    glow
      .rect(
        pos.x - half - glowPad,
        pos.y - half - glowPad,
        HERO_SPRITE_SIZE + glowPad * 2,
        HERO_SPRITE_SIZE + glowPad * 2,
      )
      .fill({ color: GOLD, alpha: 0.18 })
      .stroke({ color: PLAYER_BORDER_COLOR, width: PLAYER_BORDER_W });

    // Insert at the beginning so it's behind the sprite
    heroContainer.addChildAt(glow, 0);

    // Also add a "YOU" label below
    const youLabel = new Text({
      text: '⭐ YOU',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 9,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    youLabel.anchor.set(0.5, 0);
    youLabel.x = pos.x;
    youLabel.y = pos.y + half + 10;
    heroContainer.addChild(youLabel);
  }

  // =========================================================================
  // HUD construction
  // =========================================================================

  private _buildHud(): void {
    const { width } = this._app.screen;

    // Boss HP bar removed — HP bars now on individual mobs
    // this._buildBossHpBar(width);
    this._buildTimerAndSpeed(width);
    this._buildFpRpCounters();
    this._buildEventFeed(width);
  }

  // ---------------------------------------------------------------------------
  // Boss HP bar
  // ---------------------------------------------------------------------------

  private _buildBossHpBar(width: number): void {
    const barX = width / 2 - HP_BAR_W / 2;
    const barY = HP_BAR_TOP;

    // Empty track
    const track = new Graphics();
    track
      .rect(barX, barY, HP_BAR_W, HP_BAR_H)
      .fill(HP_BAR_EMPTY)
      .stroke({ color: HP_BAR_BORDER, width: 1 });
    this._hud.addChild(track);

    // Fill (dynamic)
    const fill = new Graphics();
    this._bossHpFill = fill;
    this._hud.addChild(fill);

    // HP text label
    const label = new Text({
      text: `${this._engine.bossName}  ${this._engine.bossMaxHp} / ${this._engine.bossMaxHp}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: HUD_LABEL_FONT_SIZE,
        fill: 0xdddddd,
      }),
    });
    label.anchor.set(0.5, 0.5);
    label.x = width / 2;
    label.y = barY + HP_BAR_H / 2;
    this._bossHpLabel = label;
    this._hud.addChild(label);

    // Initial fill draw
    this._redrawHpBar(barX, barY);
  }

  private _redrawHpBar(barX: number, barY: number): void {
    if (this._bossHpFill === undefined) return;
    const ratio = Math.max(0, this._engine.bossHp / this._engine.bossMaxHp);
    this._bossHpFill.clear();
    if (ratio > 0) {
      this._bossHpFill
        .rect(barX + 1, barY + 1, (HP_BAR_W - 2) * ratio, HP_BAR_H - 2)
        .fill(HP_BAR_COLOR);
    }
  }

  // ---------------------------------------------------------------------------
  // Timer + speed controls
  // ---------------------------------------------------------------------------

  private _buildTimerAndSpeed(width: number): void {
    const rightX = width - 14;
    const topY = HP_BAR_TOP;

    // Timer label
    const timerLabel = new Text({
      text: '0:00',
      style: new TextStyle({
        fontFamily: 'Arial, monospace',
        fontSize: HUD_VALUE_FONT_SIZE,
        fill: 0xaaaacc,
      }),
    });
    timerLabel.anchor.set(1, 0);
    timerLabel.x = rightX;
    timerLabel.y = topY;
    this._timerLabel = timerLabel;
    this._hud.addChild(timerLabel);

    // Speed control buttons [1x] [2x] [4x] [AUTO]
    const btnY = topY + HUD_VALUE_FONT_SIZE + 8;
    this._speedBtns = [];

    for (let i = 0; i < SPEED_OPTIONS.length; i++) {
      const btnX = rightX - (SPEED_OPTIONS.length - i) * (SPEED_BTN_W + 4);

      const btnGfx = new Graphics();
      this._hud.addChild(btnGfx);

      const btnLabel = new Text({
        text: SPEED_LABELS[i] ?? `${SPEED_OPTIONS[i]}x`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fill: 0xcccccc }),
      });
      btnLabel.anchor.set(0.5, 0.5);
      btnLabel.x = btnX + SPEED_BTN_W / 2;
      btnLabel.y = btnY + SPEED_BTN_H / 2;
      this._hud.addChild(btnLabel);

      this._speedBtns.push({ gfx: btnGfx, label: btnLabel });

      // Capture index for the closure
      const capturedIndex = i;
      btnGfx.eventMode = 'static';
      btnGfx.cursor = 'pointer';
      btnGfx.on('pointertap', () => {
        this._speedIndex = capturedIndex;
        const newSpeed = SPEED_OPTIONS[capturedIndex] ?? 1;
        this._engine.setSpeed(newSpeed);
        this._refreshSpeedButtons();
      });

      this._drawSpeedButton(i, btnX, btnY, false);
    }

    this._refreshSpeedButtons();
  }

  private _drawSpeedButton(index: number, x: number, y: number, active: boolean): void {
    const btn = this._speedBtns[index];
    if (btn === undefined) return;
    btn.gfx.clear();
    btn.gfx
      .rect(x, y, SPEED_BTN_W, SPEED_BTN_H)
      .fill(active ? GOLD_DIM : 0x1a1a2e)
      .stroke({ color: active ? GOLD : 0x333355, width: 1 });
    btn.label.style.fill = active ? 0x000000 : 0xaaaacc;
  }

  private _refreshSpeedButtons(): void {
    const rightX = this._app.screen.width - 14;
    const topY = HP_BAR_TOP;
    const btnY = topY + HUD_VALUE_FONT_SIZE + 8;

    for (let i = 0; i < SPEED_OPTIONS.length; i++) {
      const btnX = rightX - (SPEED_OPTIONS.length - i) * (SPEED_BTN_W + 4);
      this._drawSpeedButton(i, btnX, btnY, i === this._speedIndex);
    }
  }

  // ---------------------------------------------------------------------------
  // FP / RP counters
  // ---------------------------------------------------------------------------

  private _buildFpRpCounters(): void {
    const x = 14;
    const topY = 42;

    // Pot display
    const potLabel = new Text({
      text: '💰 POT: $200',
      style: new TextStyle({ fontFamily: 'Arial Black, Arial', fontSize: 14, fontWeight: 'bold', fill: 0x55ff88, letterSpacing: 1 }),
    });
    potLabel.x = x;
    potLabel.y = topY;
    this._hud.addChild(potLabel);

    // FP counter
    const fpLabel = new Text({
      text: 'FP: 0',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: COUNTER_FONT_SIZE, fill: 0x88aaff }),
    });
    fpLabel.x = x;
    fpLabel.y = topY + 22;
    this._fpLabel = fpLabel;
    this._hud.addChild(fpLabel);

    // RP counter
    const rpLabel = new Text({
      text: 'RP: 0',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: COUNTER_FONT_SIZE, fill: GOLD }),
    });
    rpLabel.x = x;
    rpLabel.y = topY + 42;
    this._rpLabel = rpLabel;
    this._hud.addChild(rpLabel);
  }

  // ---------------------------------------------------------------------------
  // Event feed
  // ---------------------------------------------------------------------------

  private _buildEventFeed(width: number): void {
    const { height } = this._app.screen;
    const feedX = Math.round((width - EVENT_FEED_W) / 2);
    const feedY = height - EVENT_FEED_H - 10;

    const bg = new Graphics();
    bg
      .rect(feedX, feedY, EVENT_FEED_W, EVENT_FEED_H)
      .fill({ color: EVENT_FEED_BG, alpha: 0.85 })
      .stroke({ color: EVENT_FEED_BORDER, width: 1 });
    this._hud.addChild(bg);

    const header = new Text({
      text: 'EVENT LOG',
      style: new TextStyle({
        fontFamily: 'Arial',
        fontSize: HUD_LABEL_FONT_SIZE,
        fill: GOLD_DIM,
        letterSpacing: 1,
      }),
    });
    header.x = feedX + 8;
    header.y = feedY + 6;
    this._hud.addChild(header);

    // Pre-allocate text nodes for event lines
    const lineHeight = 16;
    const startY = feedY + 26;
    this._eventFeedTexts = [];

    for (let i = 0; i < EVENT_FEED_MAX; i++) {
      const txt = new Text({
        text: '',
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 12, fill: 0x8888aa }),
      });
      txt.x = feedX + 8;
      txt.y = startY + i * lineHeight;
      this._hud.addChild(txt);
      this._eventFeedTexts.push(txt);
    }
  }

  /**
   * Prepend a line to the event feed (newest lines at top).
   * Trims to EVENT_FEED_MAX lines.
   */
  private _pushEventFeedLine(line: string): void {
    this._eventFeedLines.unshift(line);
    if (this._eventFeedLines.length > EVENT_FEED_MAX) {
      this._eventFeedLines.length = EVENT_FEED_MAX;
    }
  }

  // =========================================================================
  // HUD refresh (called each frame)
  // =========================================================================

  private _refreshHud(): void {
    const { width } = this._app.screen;
    const barX = width / 2 - HP_BAR_W / 2;

    // Boss HP bar (old HUD bar — disabled)
    // this._redrawHpBar(barX, HP_BAR_TOP);

    if (this._bossHpLabel !== undefined) {
      const hp = Math.ceil(this._engine.bossHp);
      this._bossHpLabel.text = `${this._engine.bossName}  ${hp} / ${this._engine.bossMaxHp}`;
    }

    // Update boss visual HP bar (on the diorama) — safely skip if destroyed
    if (this._bossHpBarGfx !== undefined && !this._bossHpBarGfx.fill.destroyed) {
      const ratio = Math.max(0, this._engine.bossHp / this._engine.bossMaxHp);
      this._bossHpBarGfx.fill.clear();
      if (ratio > 0) {
        const color = ratio > 0.5 ? 0xff2222 : ratio > 0.25 ? 0xff8800 : 0xff0000;
        this._bossHpBarGfx.fill
          .roundRect(this._bossHpBarGfx.x, this._bossHpBarGfx.y, this._bossHpBarGfx.w * ratio, this._bossHpBarGfx.h, 2)
          .fill(color);
      }
    }

    // Timer (counts up, real time unscaled)
    if (this._timerLabel !== undefined) {
      const secs = Math.floor(this._engine.elapsedSeconds);
      const mm = Math.floor(secs / 60)
        .toString()
        .padStart(1, '0');
      const ss = (secs % 60).toString().padStart(2, '0');
      this._timerLabel.text = `${mm}:${ss}`;
    }

    // FP / RP from engine state (player hero)
    if (this._fpLabel !== undefined) {
      this._fpLabel.text = `FP: ${this._engine.playerFp}`;
    }
    if (this._rpLabel !== undefined) {
      this._rpLabel.text = `RP: ${this._engine.playerRp}`;
    }

    // Event feed — newest first
    for (let i = 0; i < this._eventFeedTexts.length; i++) {
      const txt = this._eventFeedTexts[i];
      if (txt === undefined) continue;
      txt.text = this._eventFeedLines[i] ?? '';
      txt.alpha = i === 0 ? 1.0 : 1.0 - i * 0.12;
    }
  }

}
