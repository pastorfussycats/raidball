/**
 * Game entry point — bootstraps PixiJS 8, initializes all systems,
 * and runs the full game loop: combat, loot, XP, Choice Matrix, win/lose.
 *
 * Sprint 3: Choice Matrix, win/lose conditions, results screen.
 */
import { Application, Container, Graphics } from 'pixi.js';
import { GameLoop, GameLoopState, UpdatePhase } from './core/game-loop.js';
import { InputSystem, InputContext } from './core/input-system.js';
import { ConfigStore } from './core/config-loader.js';
import { ObjectPool } from './core/object-pool.js';
import { SpatialHash, CollisionLayer, ShapeType } from './core/spatial-hash.js';
import { IsometricTilemap, EntityLayer, worldToScreen } from './core/isometric-renderer.js';
import { Camera, ShakePreset, ShakeSetting } from './core/camera.js';
import { AtmosphereSystem, BOOMER_ATMOSPHERE } from './core/atmosphere.js';
import { HeroEntity } from './entities/hero-entity.js';
import { Obstacle } from './entities/obstacle.js';
import { EnemyEntity, MobType, type IMobConfig } from './entities/enemy-entity.js';
import { PickupEntity, PickupType } from './entities/pickup-entity.js';
import { ProjectileEntity } from './entities/projectile-entity.js';
import { WaveSpawner } from './systems/wave-spawner.js';
import { WeaponSystem, type IWeaponHit, type IProjectileRequest, type IWeaponSlot } from './gameplay/weapon-system.js';
import { calculateContactDamage } from './systems/damage-system.js';
import { XPLevelSystem } from './gameplay/xp-level-system.js';
import { generateChoiceOptions, OptionType, type IChoiceOption } from './gameplay/choice-matrix.js';
import { EVOLUTION_PAIRS, getAvailableEvolutions } from './gameplay/evolution-system.js';
import { HUD, type IHUDState } from './ui/hud.js';
import { ChoiceMatrixUI } from './ui/choice-matrix-ui.js';
import { ResultsScreen, RunOutcome, type IRunStats } from './ui/results-screen.js';
import { DebugOverlay } from './utils/debug-overlay.js';
import { ScreenFlash } from './ui/screen-flash.js';
import { AudioManager, SoundEvent, SoundCategory } from './audio/audio-manager.js';
import { WeaponVFX } from './ui/weapon-vfx.js';
import { HeroPassive, HERO_PASSIVE_MAP, HeroPassiveType } from './gameplay/hero-passive.js';
import { SaveSystem, type HeroId } from './core/save-system.js';
import { MainMenu } from './ui/main-menu.js';
import { PauseMenu } from './ui/pause-menu.js';
import { SettingsPanel } from './ui/settings-panel.js';
import { HERO_REGISTRY } from './data/hero-registry.js';
import { UpgradeShop, getMetaUpgradeEffects } from './ui/upgrade-shop.js';
import { ArmoryScreen } from './ui/armory-screen.js';
import { KillStreak } from './ui/kill-streak.js';
import { WanderingCop } from './entities/wandering-cop.js';
import { FlockCreature, type FlockTheme } from './entities/flock-entity.js';
import type { IFlockRequest } from './systems/wave-spawner.js';
import { checkAchievements, MENU_ACHIEVEMENTS, type IAchievementStats } from './systems/achievement-system.js';
import { getUnlockedItems, getNextMilestone } from './systems/progression-path.js';
import { AchievementToast } from './ui/achievement-toast.js';
import { AchievementScreen } from './ui/achievement-screen.js';
import { UnlockNotification } from './ui/unlock-notification.js';
import { Announcer, AnnouncerEvent } from './ui/announcer.js';
import { DebugPanel } from './utils/debug-panel.js';
import { TWO_PI, randomRange } from './utils/math.js';
import { generateBoomerLevel, generateLevel } from './core/level-generator.js';
import { getAtmosphereForLevel } from './core/atmosphere.js';
import { BreakableEntity, BreakableType } from './entities/breakable-entity.js';
import { rollBreakableLoot, rollMinibossLoot, rollBossLoot } from './systems/loot-table.js';
import { DamageNumber } from './entities/damage-number.js';
import { EnemyProjectile } from './entities/enemy-projectile.js';
import { DeathVFX } from './entities/death-vfx.js';
import { Minimap, type IMinimapMarker } from './ui/minimap.js';
import { PhoneHUD, type PhoneTheme } from './ui/phone-hud.js';

/** Map size in tiles */
const MAP_WIDTH = 100;
const MAP_HEIGHT = 100;

/** Burst speed range for loot drops */
const BURST_MIN_SPEED = 1.5;
const BURST_MAX_SPEED = 4.0;

/** Mob base configs */
const MOB_CONFIGS: Record<string, IMobConfig> = {
  [MobType.BASIC]: { hp: 10, speed: 1.5, damage: 5, xpValue: 1, cashValue: 10, collisionRadius: 0.3 },
  [MobType.FAST]: { hp: 6, speed: 3.0, damage: 3, xpValue: 1, cashValue: 10, collisionRadius: 0.3 },
  [MobType.MEATY]: { hp: 30, speed: 1.0, damage: 8, xpValue: 3, cashValue: 20, collisionRadius: 0.5 },
  [MobType.RANGED]: { hp: 8, speed: 1.8, damage: 4, xpValue: 2, cashValue: 10, collisionRadius: 0.3 },
  [MobType.MINIBOSS]: { hp: 250, speed: 1.2, damage: 15, xpValue: 20, cashValue: 150, collisionRadius: 0.8 },
  [MobType.BOSS]: { hp: 1500, speed: 0.8, damage: 25, xpValue: 50, cashValue: 500, collisionRadius: 1.5 },
};

async function bootstrap(): Promise<void> {
  // Forward reference for audio (needed by showMainMenu which runs before audio init)
  let audioRef: AudioManager | null = null;

  // --- Save System (persistent across sessions) ---
  const saveSystem = new SaveSystem();

  // --- PixiJS Application ---
  const app = new Application();
  await app.init({
    background: 0x1a1a2e,
    resizeTo: window,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    antialias: false,
    preferWebGLVersion: 2,
    width: 1280,
    height: 720,
  });
  const canvasContainer = document.getElementById('game-canvas');
  if (!canvasContainer) throw new Error('Could not find #game-canvas element');
  canvasContainer.appendChild(app.canvas);
  app.canvas.addEventListener('contextmenu', (e: Event) => e.preventDefault());

  // --- Main Menu + Pause + Settings ---
  const mainMenu = new MainMenu();
  const pauseMenu = new PauseMenu();
  const settingsPanel = new SettingsPanel();
  const upgradeShop = new UpgradeShop();
  const armoryScreen = new ArmoryScreen();
  const achievementToast = new AchievementToast();
  const achievementScreen = new AchievementScreen();
  const unlockNotification = new UnlockNotification();

  // Track last known diamond count to detect new unlocks
  let lastKnownDiamonds = 0;

  function showMainMenu(): void {
    // Hide gameplay elements
    app.stage.visible = false;
    // Sync diamond count (no unlock overlay here — unlocks shown post-game)
    lastKnownDiamonds = saveSystem.diamonds;
    // Play menu music (audioRef set after AudioManager init)
    audioRef?.playMusic('./audio/menu-music.m4a');
    mainMenu.show(saveSystem.state, startRunCallback);
  }

  /**
   * Show diamond-gated unlock notifications after a run ends.
   * Called between results screen dismiss and returning to main menu.
   */
  function showPostGameUnlocks(callback: () => void): void {
    const currentDiamonds = saveSystem.diamonds;
    if (currentDiamonds > lastKnownDiamonds) {
      const allUnlocked = getUnlockedItems(currentDiamonds);
      const previouslyUnlocked = getUnlockedItems(lastKnownDiamonds);
      const newUnlocks = allUnlocked.filter(
        (u) => !previouslyUnlocked.some((p) => p.id === u.id)
      );

      lastKnownDiamonds = currentDiamonds;

      if (newUnlocks.length > 0) {
        unlockNotification.showUnlocks(newUnlocks, callback);
        return;
      }
    }
    callback();
  }

  // Extracted so both paths can use it
  function startRunCallback(heroId: HeroId, levelId: string): void {
      mainMenu.hide();
      app.stage.visible = true;

      // Configure hero from registry + meta upgrade bonuses
      const heroDef = HERO_REGISTRY[heroId];
      const meta = getMetaUpgradeEffects(saveSystem);
      if (heroDef) {
        hero.maxHP = heroDef.maxHP + meta.bonusHP;
        hero.currentHP = hero.maxHP;
        hero.moveSpeed = heroDef.moveSpeed * meta.speedMult;
        hero.armor = heroDef.armor + meta.bonusArmor;
        hero.hpRegen = heroDef.hpRegen;
        hero.pickupRange = heroDef.pickupRange * meta.pickupRangeMult;
        hero.damageMult = heroDef.damageMult * meta.damageMult;
        hero.areaMult = heroDef.areaMult;
        hero.cdr = heroDef.cdr;
        hero.setShadowStyle(BOOMER_ATMOSPHERE.shadowColor, BOOMER_ATMOSPHERE.shadowOpacity);
        hero.setAppearance(heroDef.bodyColor, heroDef.headColor, heroDef.bodyWidth, heroDef.bodyHeight, heroDef.headRadius, heroDef.id);
        xpSystem.xpMultiplier = meta.xpMult;

        // Set hero passive based on selected hero
        const passiveConfig = HERO_PASSIVE_MAP[heroId];
        if (passiveConfig) {
          heroPassive.setConfig(passiveConfig);
        }

        console.log(`[Game] Starting as ${heroDef.name} (${heroDef.generation}) with meta: +${meta.bonusHP}HP +${((meta.damageMult-1)*100).toFixed(0)}%DMG, passive: ${passiveConfig?.name ?? 'none'}`);
      }

      // Reset run state
      killCount = 0;
      cashEarned = 0;
      gameOver = false;
      bossSpawned = false;
      processingLevelUp = false;
      levelUpQueue.length = 0;
      lastAnnouncedMinute = 0;
      lowHPWarned = false;
      firstKillAnnounced = false;
      heroAbilities.clear();
      // Clean up evolution cap point
      if (activeCapPoint) {
        entityLayer.container.removeChild(activeCapPoint.graphic);
        entityLayer.container.removeChild(activeCapPoint.progressRing);
        activeCapPoint = null;
      }
      capPointCheckedEvolutions.clear();
      capPointQueue.length = 0;
      capPointSpawnTimer = 0;
      waveSpawner.reset();
      xpSystem.reset();
      enemyPool.releaseAll();
      pickupPool.releaseAll();
      projectilePool.releaseAll();
      enemyProjPool.releaseAll();
      flockPool.releaseAll();

      // Rebuild level for the selected map
      rebuildLevel(levelId);
      spawnCops(levelId);

      // Spawn a starting donut at center for new players
      spawnPickup(PickupType.DONUT, 1, MAP_WIDTH / 2 + 2, MAP_HEIGHT / 2 + 2);
      hero.worldX = 50;
      hero.worldY = 50;
      hero.currentHP = hero.maxHP;
      hero.invincible = false;
      const starterWeapon = heroDef?.starterWeapon ?? 'record-player';
      weaponSystem.equipStartingWeapon(starterWeapon);
      rerollCharges = saveSystem.rerollCharges + meta.bonusRerolls;
      choiceMatrixUI.rerollCharges = rerollCharges;
      camera.snapTo(hero.worldX, hero.worldY);

      // Ensure all overlays are hidden before starting
      pauseMenu.hide();
      settingsPanel.hide();
      choiceMatrixUI.hide();
      resultsScreen.hide();

      // Clear input state to prevent stale Escape from triggering pause
      input.setContext(InputContext.GAMEPLAY);
      input.update(0); // Flush any buffered presses

      gameLoop.start();

      // Play level music
      const levelMusicMap: Record<string, { src: string; title: string }> = {
        'boomer-suburb': { src: './audio/suburb-music.m4a', title: 'Suburban Safari' },
        'genx-stripmall': { src: './audio/suburb-music.m4a', title: 'Suburban Safari' },
        'millennial-office': { src: './audio/suburb-music.m4a', title: 'Suburban Safari' },
        'genz-feed': { src: './audio/suburb-music.m4a', title: 'Suburban Safari' },
      };
      const levelMusicInfo = levelMusicMap[levelId] ?? { src: './audio/suburb-music.m4a', title: 'Suburban Safari' };
      audio.playMusic(levelMusicInfo.src);

      // Music credit chiron — appears 3 seconds in, fades after a few seconds
      setTimeout(() => {
        showMusicChiron('Pastor Fussycat', levelMusicInfo.title);
      }, 3000);

      // Announcer: game start
      // Set announcer based on level generation, not hero
      const levelGen = levelId.includes('genx') ? 'Gen X'
        : levelId.includes('millennial') ? 'Millennial'
        : levelId.includes('genz') ? 'Gen Z'
        : 'Boomer';
      announcer.setHost(levelGen);
      announcer.trigger(AnnouncerEvent.GAME_START);

      // Set phone HUD theme based on level generation
      const phoneTheme: PhoneTheme = levelId.includes('genx') ? 'gen-x'
        : levelId.includes('millennial') ? 'millennial'
        : levelId.includes('genz') ? 'gen-z'
        : 'boomer';
      phoneHud.setTheme(phoneTheme);
  }

  // --- Menu achievement tracking ---
  const menuVisits = { upgrades: 0, armory: 0, achievements: 0, settings: 0 };
  let _menuToastInterval = 0;

  /** Check and award a menu achievement — shows toast + plays ting sound */
  function checkMenuAchievement(id: string): void {
    if (saveSystem.unlockedAchievements.includes(id)) return;
    const ach = MENU_ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    saveSystem.unlockAchievement(id, ach.tier);
    // Show toast popup
    achievementToast.show({
      name: ach.name,
      description: ach.description,
      icon: ach.icon,
      diamonds: ach.tier,
    });
    // Play diamond ting + flash diamond counter
    audioRef?.play(SoundEvent.ACHIEVEMENT);
    mainMenu.flashDiamonds(saveSystem.diamonds);
    // Tick the toast animation from a timer since game loop may not be running
    if (!_menuToastInterval) {
      _menuToastInterval = window.setInterval(() => {
        achievementToast.update(0.033); // ~30fps tick
      }, 33);
      // Auto-clear after 10 seconds
      setTimeout(() => {
        if (_menuToastInterval) { clearInterval(_menuToastInterval); _menuToastInterval = 0; }
      }, 10000);
    }
    console.log(`[Menu Achievement] ${ach.name}: ${ach.description} (+${ach.tier}💎)`);
  }

  // Wire main menu callbacks
  mainMenu.onSettings = () => {
    menuVisits.settings++;
    if (menuVisits.settings === 1) checkMenuAchievement('gear-head');
    showSettings();
  };
  mainMenu.onArmory = () => {
    menuVisits.armory++;
    if (menuVisits.armory === 1) checkMenuAchievement('arms-dealer');
    if (menuVisits.armory >= 5) checkMenuAchievement('curator');
    armoryScreen.show(saveSystem.state, () => {});
  };
  mainMenu.onAchievements = () => {
    menuVisits.achievements++;
    if (menuVisits.achievements === 1) checkMenuAchievement('trophy-hunter');
    if (menuVisits.achievements >= 10) checkMenuAchievement('overachiever');
    achievementScreen.show(
      saveSystem.unlockedAchievements,
      saveSystem.diamonds,
      () => {}
    );
  };
  mainMenu.onUpgrades = () => {
    menuVisits.upgrades++;
    if (menuVisits.upgrades === 1) checkMenuAchievement('window-shopper');
    if (menuVisits.upgrades >= 5) checkMenuAchievement('regular-customer');
    upgradeShop.show(saveSystem, () => {
      if (mainMenu) showMainMenu();
    });
  };

  // Show main menu first
  showMainMenu();

  // --- Layer hierarchy ---
  const worldContainer = new Container();
  worldContainer.label = 'world';
  const skyLayer = new Container();
  skyLayer.zIndex = -300;
  const groundLayer = new Container();
  groundLayer.zIndex = -100;
  const decalLayer = new Container();
  decalLayer.zIndex = -50;
  const entityLayer = new EntityLayer(MAP_WIDTH);
  entityLayer.container.zIndex = 0;
  worldContainer.addChild(skyLayer, groundLayer, decalLayer, entityLayer.container);
  worldContainer.sortableChildren = true;
  app.stage.addChild(worldContainer);

  // --- Config ---
  const config = new ConfigStore();
  await config.loadAll(['heroes', 'mobs']);

  // --- Atmosphere ---
  const atmosphere = new AtmosphereSystem(skyLayer, window.innerWidth, window.innerHeight, BOOMER_ATMOSPHERE);

  // --- Level Generation (rebuilt per run) ---
  const spatialHash = new SpatialHash(MAP_WIDTH);
  let currentLevelId = 'boomer-suburb';
  let tilemap: ReturnType<typeof generateLevel>['tilemap'];
  let obstacles: ReturnType<typeof generateLevel>['obstacles'] = [];
  let breakables: ReturnType<typeof generateLevel>['breakables'] = [];

  function rebuildLevel(levelId: string): void {
    currentLevelId = levelId;

    // Clear old level from scene
    if (tilemap) groundLayer.removeChild(tilemap.container);
    for (const obs of obstacles) entityLayer.container.removeChild(obs.displayContainer);
    for (const brk of breakables) if (brk.active) entityLayer.container.removeChild(brk.displayContainer);

    // Generate new level
    const level = generateLevel(levelId, MAP_WIDTH, MAP_HEIGHT);
    tilemap = level.tilemap;
    obstacles = level.obstacles;
    breakables = level.breakables;

    groundLayer.addChild(tilemap.container);
    for (const obs of obstacles) {
      entityLayer.container.addChild(obs.displayContainer);
      entityLayer.updateDepth(obs.displayContainer, obs.worldX, obs.worldY, obs.zOffset);
    }
    for (const brk of breakables) {
      entityLayer.container.addChild(brk.displayContainer);
      entityLayer.updateDepth(brk.displayContainer, brk.worldX, brk.worldY, brk.zOffset);
    }

    // Update atmosphere
    const levelAtmosphere = getAtmosphereForLevel(levelId);
    atmosphere.setProfile(levelAtmosphere);

    console.log(`[Game] Level rebuilt: ${levelId} — ${obstacles.length} obstacles, ${breakables.length} breakables`);
  }

  // Initial level build
  rebuildLevel('boomer-suburb');

  // --- Object Pools ---
  const enemyPool = new ObjectPool<EnemyEntity>(() => new EnemyEntity(), 100, 'enemies');
  const pickupPool = new ObjectPool<PickupEntity>(() => new PickupEntity(), 200, 'pickups');
  const projectilePool = new ObjectPool<ProjectileEntity>(() => new ProjectileEntity(), 200, 'projectiles');
  const dmgNumberPool = new ObjectPool<DamageNumber>(() => new DamageNumber(), 50, 'dmg-numbers');
  const deathVfxPool = new ObjectPool<DeathVFX>(() => new DeathVFX(), 30, 'death-vfx');
  const enemyProjPool = new ObjectPool<EnemyProjectile>(() => new EnemyProjectile(), 50, 'enemy-projectiles');
  const flockPool = new ObjectPool<FlockCreature>(() => new FlockCreature(), 100, 'flock');

  // --- Hero ---
  const hero = new HeroEntity(50, 50);
  hero.setShadowStyle(BOOMER_ATMOSPHERE.shadowColor, BOOMER_ATMOSPHERE.shadowOpacity);
  entityLayer.container.addChild(hero.displayContainer);

  // --- Camera ---
  const camera = new Camera(worldContainer, window.innerWidth, window.innerHeight);
  camera.setMapBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
  camera.setShakeSetting(ShakeSetting.HIGH);
  camera.snapTo(hero.worldX, hero.worldY);

  // --- Input ---
  const input = new InputSystem();
  input.setContext(InputContext.GAMEPLAY);

  // --- Systems ---
  const waveSpawner = new WaveSpawner();
  const weaponSystem = new WeaponSystem();
  weaponSystem.equipStartingWeapon();
  const xpSystem = new XPLevelSystem();

  // --- Record Player aura visual ---
  const auraVisual = new Graphics();
  auraVisual.visible = false;
  entityLayer.container.addChild(auraVisual);
  let auraPulseTimer = 0;

  // --- UI ---
  const hud = new HUD();
  const choiceMatrixUI = new ChoiceMatrixUI();
  const resultsScreen = new ResultsScreen();
  const minimap = new Minimap(MAP_WIDTH, MAP_HEIGHT);
  // Phone HUD — replaces separate minimap + timer + announcer visually
  const phoneHud = new PhoneHUD(MAP_WIDTH, MAP_HEIGHT);
  const debug = new DebugOverlay();
  const debugPanel = new DebugPanel();
  const screenFlash = new ScreenFlash();
  const audio = new AudioManager();
  audioRef = audio; // Make accessible to showMainMenu
  const weaponVfx = new WeaponVFX(entityLayer.container);
  const heroPassive = new HeroPassive(HERO_PASSIVE_MAP['earl']!);
  const killStreak = new KillStreak();

  // Wandering cops — indestructible NPCs
  let cops: WanderingCop[] = [];

  // Donut spawn points — 4 corners + 1 center
  const DONUT_SPAWN_POINTS = [
    { x: 15, y: 15 },                          // Top-left corner
    { x: MAP_WIDTH - 15, y: 15 },              // Top-right corner
    { x: 15, y: MAP_HEIGHT - 15 },             // Bottom-left corner
    { x: MAP_WIDTH - 15, y: MAP_HEIGHT - 15 }, // Bottom-right corner
    { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 },   // Center (donuts only, never cops)
  ];

  // Cop spawn points — corners only (never center)
  const COP_SPAWN_POINTS = DONUT_SPAWN_POINTS.slice(0, 4);

  let heroDonutCount = 0;
  let donutTimer = 0;
  const DONUT_SPAWN_INTERVAL = 60; // One donut spawns every 60 seconds

  function spawnCops(levelId: string): void {
    for (const cop of cops) entityLayer.container.removeChild(cop.displayContainer);
    cops = [];
    heroDonutCount = 0;
    donutTimer = randomRange(20, 40); // First donut spawns 20-40s in

    const copCount = levelId.includes('genx') ? 2
      : levelId.includes('genz') ? 1
      : 1;

    for (let i = 0; i < copCount; i++) {
      const spawnPoint = COP_SPAWN_POINTS[i % COP_SPAWN_POINTS.length]!;
      const cop = new WanderingCop(
        spawnPoint.x + randomRange(-3, 3),
        spawnPoint.y + randomRange(-3, 3),
        MAP_WIDTH, MAP_HEIGHT
      );
      cops.push(cop);
      entityLayer.container.addChild(cop.displayContainer);
    }
    console.log(`[Game] Spawned ${copCount} cop(s) in corners for ${levelId}`);
  }
  const announcer = new Announcer();
  // Pipe announcer messages to phone HUD
  announcer.onMessage = (text: string, isCop: boolean) => {
    if (isCop) {
      phoneHud.showCopMessage(text);
    } else {
      phoneHud.addMessage(text);
    }
  };

  // Reroll charges — starts at 1, more purchasable from meta progression
  let rerollCharges = 1;
  choiceMatrixUI.rerollCharges = rerollCharges;

  // --- Game state ---
  let killCount = 0;
  let cashEarned = 0;
  let collisionTimeMs = 0;
  let lastAnnouncedMinute = 0;
  let lastAchievementCheck = 0;
  const ACHIEVEMENT_CHECK_INTERVAL = 10; // Check every 10 seconds
  let lowHPWarned = false;
  let firstKillAnnounced = false;
  let gameOver = false;
  const enemyById = new Map<number, EnemyEntity>();

  // Tracked speed boost (prevents stacking from rapid kills)
  let onKillSpeedBoost = 0; // Current active boost amount
  let onKillSpeedTimer = 0; // Remaining duration

  // Ability tracking (for Choice Matrix candidate generation)
  const heroAbilities: Map<string, number> = new Map(); // id → tier

  // --- Evolution Cap Point system ---
  // When T4 weapon + T4 ability pair is ready, a capture point spawns in the world.
  // Hero stands on it for 5 seconds → evolution is applied.
  interface ICapPoint {
    worldX: number;
    worldY: number;
    evolutionId: string;
    captureProgress: number; // 0-1, 1 = captured
    active: boolean;
    graphic: Graphics;
    progressRing: Graphics;
  }
  let activeCapPoint: ICapPoint | null = null;
  const CAP_POINT_RADIUS = 1.8; // World units — hero must be within this to capture
  const CAP_POINT_CAPTURE_TIME = 5.0; // Seconds to fully capture
  const CAP_POINT_DRAIN_RATE = 0.3; // Progress drains per second when hero steps off
  const CAP_POINT_SPAWN_DISTANCE = 6.0; // World units from hero when spawned
  const capPointCheckedEvolutions = new Set<string>(); // Evolutions already queued or spawned
  const capPointQueue: string[] = []; // Evolution IDs waiting to spawn
  let capPointSpawnTimer = 0; // Countdown until next queued point spawns

  /** Check if any evolution is newly available and add to queue */
  function checkForEvolutionCapPoint(): void {
    const weaponTiers = Object.fromEntries(
      weaponSystem.weapons.map((w) => [w.weaponId, w.tier])
    );
    const abilityTiers = Object.fromEntries(heroAbilities);
    const evolvedWeapons = new Set(
      weaponSystem.weapons.filter((w) => w.evolved).map((w) => w.weaponId)
    );

    const available = getAvailableEvolutions(weaponTiers, abilityTiers, evolvedWeapons);
    for (const evo of available) {
      if (capPointCheckedEvolutions.has(evo.id)) continue;
      // Queue this evolution for cap point spawn
      capPointCheckedEvolutions.add(evo.id);
      capPointQueue.push(evo.id);
      console.log(`[Game] Evolution queued for cap point: ${evo.id} (queue: ${capPointQueue.length})`);
    }

    // If no active point and queue has items, start the spawn timer
    if (!activeCapPoint && capPointQueue.length > 0 && capPointSpawnTimer <= 0) {
      capPointSpawnTimer = randomRange(5, 30); // 5-30 second delay
      console.log(`[Game] Cap point spawning in ${capPointSpawnTimer.toFixed(0)}s`);
    }
  }

  /** Spawn a cap point at a random direction from hero */
  function spawnCapPoint(evolutionId: string): void {
    const angle = Math.random() * TWO_PI;
    const cpX = Math.max(2, Math.min(MAP_WIDTH - 2, hero.worldX + Math.cos(angle) * CAP_POINT_SPAWN_DISTANCE));
    const cpY = Math.max(2, Math.min(MAP_HEIGHT - 2, hero.worldY + Math.sin(angle) * CAP_POINT_SPAWN_DISTANCE));

    // Create visual — golden pulsing circle on the ground
    const cpGraphic = new Graphics();
    cpGraphic.label = 'cap-point';
    entityLayer.container.addChild(cpGraphic);

    // Progress ring — separate for easy redraw
    const progressRing = new Graphics();
    progressRing.label = 'cap-point-progress';
    entityLayer.container.addChild(progressRing);

    activeCapPoint = {
      worldX: cpX,
      worldY: cpY,
      evolutionId,
      captureProgress: 0,
      active: true,
      graphic: cpGraphic,
      progressRing,
    };

    console.log(`[Game] Cap point spawned at (${cpX.toFixed(1)}, ${cpY.toFixed(1)}) for evolution: ${evolutionId}`);
  }

  /** Show evolution celebration card (full pause, celebratory display) */
  function showEvolutionCard(evolutionId: string): void {
    const evoPair = EVOLUTION_PAIRS.find((e) => e.id === evolutionId);
    if (!evoPair) return;

    gameLoop.pause();
    input.setContext(InputContext.UI);
    screenFlash.evolution();
    camera.shake(ShakePreset.HEAVY);

    // DOM overlay for the evolution card
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.7);
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      z-index: 550; font-family: 'Courier New', monospace;
      gap: 20px;
      animation: fadeIn 0.3s ease-out;
    `;

    // Stars header
    const stars = document.createElement('div');
    stars.style.cssText = `color: #ffcc00; font-size: 28px; letter-spacing: 8px;`;
    stars.textContent = '★ EVOLUTION ★';
    overlay.appendChild(stars);

    // Card
    const card = document.createElement('div');
    card.style.cssText = `
      width: 280px; padding: 28px 24px;
      background: rgba(30, 20, 10, 0.95);
      border: 3px solid #ffcc00;
      border-radius: 16px;
      box-shadow: 0 0 40px rgba(255, 204, 0, 0.3), 0 0 80px rgba(255, 204, 0, 0.15);
      display: flex; flex-direction: column;
      gap: 12px; align-items: center; text-align: center;
    `;

    // Icon
    const icon = document.createElement('div');
    icon.style.cssText = `
      width: 64px; height: 64px; border-radius: 50%;
      background: rgba(255, 204, 0, 0.2); border: 3px solid #ffcc00;
      display: flex; align-items: center; justify-content: center;
      font-size: 32px;
    `;
    icon.textContent = '⭐';
    card.appendChild(icon);

    // Name
    const name = document.createElement('div');
    name.style.cssText = `color: #ffcc00; font-size: 22px; font-weight: bold;`;
    name.textContent = evoPair.name;
    card.appendChild(name);

    // Description
    const desc = document.createElement('div');
    desc.style.cssText = `color: rgba(255,255,255,0.8); font-size: 13px; line-height: 1.4;`;
    desc.textContent = evoPair.description;
    card.appendChild(desc);

    // Components
    const components = document.createElement('div');
    components.style.cssText = `color: rgba(255,255,255,0.5); font-size: 10px; margin-top: 4px;`;
    components.textContent = `${evoPair.weaponId.replace(/-/g, ' ')} + ${evoPair.abilityId.replace(/-/g, ' ')}`;
    card.appendChild(components);

    overlay.appendChild(card);

    // COLLECT button
    const collectBtn = document.createElement('button');
    collectBtn.style.cssText = `
      background: #ffcc00; color: #1a1a2e;
      border: none; border-radius: 8px;
      padding: 14px 48px; font-family: inherit;
      font-size: 18px; font-weight: bold;
      cursor: pointer; letter-spacing: 2px;
      transition: transform 0.1s, box-shadow 0.15s;
      box-shadow: 0 0 20px rgba(255, 204, 0, 0.4);
    `;
    collectBtn.textContent = 'COLLECT';
    collectBtn.addEventListener('mouseenter', () => {
      collectBtn.style.transform = 'scale(1.05)';
      collectBtn.style.boxShadow = '0 0 30px rgba(255, 204, 0, 0.6)';
    });
    collectBtn.addEventListener('mouseleave', () => {
      collectBtn.style.transform = 'scale(1.0)';
      collectBtn.style.boxShadow = '0 0 20px rgba(255, 204, 0, 0.4)';
    });
    collectBtn.addEventListener('click', () => {
      // Apply the evolution
      const weapon = weaponSystem.weapons.find((w) => w.weaponId === evoPair.weaponId);
      if (weapon) {
        (weapon as IWeaponSlot).baseDamage = evoPair.baseDamage;
        (weapon as IWeaponSlot).baseCooldown = evoPair.baseCooldown;
        (weapon as IWeaponSlot).evolved = true;
        (weapon as IWeaponSlot).evolutionId = evoPair.id;
      }
      audio.play(SoundEvent.EVOLUTION);
      console.log(`[Game] EVOLUTION COLLECTED: ${evoPair.name}!`);

      overlay.remove();
      announcer.paused = false;
      gameLoop.resume();
      input.setContext(InputContext.GAMEPLAY);

      // Queue next cap point if more evolutions are waiting
      if (capPointQueue.length > 0) {
        capPointSpawnTimer = randomRange(5, 15); // Shorter delay for subsequent points
        console.log(`[Game] Next cap point in ${capPointSpawnTimer.toFixed(0)}s (${capPointQueue.length} remaining)`);
      }
    });
    overlay.appendChild(collectBtn);

    // Keyboard shortcut: Enter or Space to collect
    function handleKey(e: KeyboardEvent): void {
      if (e.code === 'Enter' || e.code === 'Space') {
        collectBtn.click();
        window.removeEventListener('keydown', handleKey);
        e.preventDefault();
      }
    }
    window.addEventListener('keydown', handleKey);

    document.body.appendChild(overlay);
  }

  // Level-up queue — multiple level-ups are processed sequentially
  const levelUpQueue: number[] = [];
  let processingLevelUp = false;

  /**
   * CRITICAL: Level-up flow.
   * 1. Game FULLY PAUSES (gameLoop.pause())
   * 2. Choice Matrix UI appears with 3 options
   * 3. Player takes unlimited time to choose
   * 4. Selection is applied
   * 5. If more level-ups queued, repeat from step 2
   * 6. When queue is empty, game resumes (gameLoop.resume())
   */
  xpSystem.onLevelUp = (level: number) => {
    hud.flashLevelUp();
    screenFlash.levelUp();
    audio.play(SoundEvent.LEVEL_UP);
    heroPassive.level = level;
    announcer.trigger(AnnouncerEvent.LEVEL_UP);
    console.log(`[Game] Level up! Now level ${level}`);
    // Cap the queue to prevent crash from rapid level-ups (debug button spam)
    if (levelUpQueue.length < 5) {
      levelUpQueue.push(level);
    } else {
      console.warn(`[Game] Level-up queue full (${levelUpQueue.length}), skipping choice matrix for level ${level}`);
    }

    if (!processingLevelUp) {
      processNextLevelUp();
    }
  };

  function processNextLevelUp(): void {
    // Guard: don't process if game is over or we're back at menu
    if (gameOver) {
      processingLevelUp = false;
      levelUpQueue.length = 0;
      return;
    }
    if (levelUpQueue.length === 0) {
      // All level-ups processed — RESUME GAME
      processingLevelUp = false;
      if (!gameOver) {
        gameLoop.resume();
        announcer.paused = false;
        input.setContext(InputContext.GAMEPLAY);
        console.log('[Game] Choice Matrix done — resuming gameplay');
      }
      return;
    }

    processingLevelUp = true;
    const consumedLevel = levelUpQueue.shift();
    console.log(`[Game] Processing level-up to ${consumedLevel}, ${levelUpQueue.length} queued`);

    // FULLY PAUSE the game — mobs, hero, everything stops
    gameLoop.pause();
    announcer.paused = true;
    input.setContext(InputContext.UI);

    // Build hero state for Choice Matrix
    const buildState = {
      weaponIds: weaponSystem.weapons.map((w) => w.weaponId),
      weaponTiers: Object.fromEntries(weaponSystem.weapons.map((w) => [w.weaponId, w.tier])),
      evolvedWeaponIds: weaponSystem.weapons.filter((w) => w.evolved).map((w) => w.weaponId),
      abilityIds: [...heroAbilities.keys()],
      abilityTiers: Object.fromEntries(heroAbilities),
      luck: 0,
      heroLevel: xpSystem.level,
    };

    function showChoiceForCurrentBuild(): void {
      const opts = generateChoiceOptions(buildState);
      console.log(`[Game] Choice Matrix generated ${opts.length} options: ${opts.map(o => o.name).join(', ')}`);

      if (opts.length === 0) {
        console.warn('[Game] No Choice Matrix options available — skipping');
        processNextLevelUp();
        return;
      }

      choiceMatrixUI.rerollCharges = rerollCharges;
      choiceMatrixUI.equippedWeaponIds = weaponSystem.weapons.map((w) => w.weaponId);
      choiceMatrixUI.show(
        opts,
        (option: IChoiceOption) => {
          applyChoiceSelection(option);
          audio.play(SoundEvent.CHOICE_SELECT);
          processNextLevelUp();
        },
        () => {
          // Reroll — regenerate options and re-show
          rerollCharges = Math.max(0, rerollCharges - 1);
          choiceMatrixUI.hide();
          showChoiceForCurrentBuild();
        }
      );
    }

    showChoiceForCurrentBuild();
  }

  function applyChoiceSelection(option: IChoiceOption): void {
    console.log(`[Game] Selected: ${option.tagText} — ${option.name}`);

    try {
    switch (option.type) {
      case OptionType.NEW_WEAPON:
        if (!weaponSystem.addWeapon(option.id)) {
          console.warn(`[Game] Failed to add weapon ${option.id} — slots full`);
        }
        break;
      case OptionType.WEAPON_UPGRADE:
        weaponSystem.upgradeWeapon(option.id);
        break;
      case OptionType.NEW_ABILITY:
        heroAbilities.set(option.id, 1);
        applyAbilityEffect(option.id, 1);
        break;
      case OptionType.ABILITY_UPGRADE: {
        const newTier = option.toTier ?? ((heroAbilities.get(option.id) ?? 1) + 1);
        heroAbilities.set(option.id, newTier);
        applyAbilityEffect(option.id, newTier);
        break;
      }
      case OptionType.EVOLUTION: {
        // Find the evolution pair
        const evoPair = EVOLUTION_PAIRS.find((e) => e.id === option.id);
        if (evoPair) {
          // Find the weapon and apply evolution stats
          const weapon = weaponSystem.weapons.find((w) => w.weaponId === evoPair.weaponId);
          if (weapon) {
            // Mutate weapon in-place with evolution stats
            (weapon as IWeaponSlot).baseDamage = evoPair.baseDamage;
            (weapon as IWeaponSlot).baseCooldown = evoPair.baseCooldown;
            (weapon as IWeaponSlot).evolved = true;
            (weapon as IWeaponSlot).evolutionId = evoPair.id;
          }
          screenFlash.evolution();
          camera.shake(ShakePreset.HEAVY);
          audio.play(SoundEvent.EVOLUTION);
          console.log(`[Game] EVOLUTION: ${evoPair.name}! (${evoPair.weaponId} + ${evoPair.abilityId})`);
        }
        break;
      }
      case OptionType.CONSUMABLE: {
        if (option.id === 'consumable-gold') {
          cashEarned += 50;
          console.log('[Game] Consumable: +50 Cash');
        } else if (option.id === 'consumable-food') {
          hero.currentHP = Math.min(hero.maxHP, hero.currentHP + 25);
          spawnHealNumber(25, hero.worldX, hero.worldY);
          console.log('[Game] Consumable: +25 HP');
        }
        break;
      }
    }
    } catch (err) {
      console.error('[Game] Error applying choice selection:', err);
    }

    // After any selection, check if an evolution cap point should spawn
    checkForEvolutionCapPoint();
  }

  function applyAbilityEffect(abilityId: string, tier: number): void {
    const t = Math.min(tier, 4) - 1;

    // Lookup tables for all 32 abilities
    const effects: Record<string, () => void> = {
      // === BOOMER (8) ===
      'lawn-maintenance': () => {
        // Flat damage tracked via heroAbilities map, read by damage system
        console.log(`[Game] Lawn Maintenance T${tier}: +${[8, 16, 25, 35][t]} flat damage`);
      },
      'grill-master': () => {
        // On-kill heal tracked via heroAbilities map, applied in killEnemy
        console.log(`[Game] Grill Master T${tier}: heal ${[4, 7, 11, 16][t]} on kill`);
      },
      'mixtape-mastery': () => {
        xpSystem.xpMultiplier = 1 + ([0.15, 0.25, 0.40, 0.60][t] ?? 0);
        console.log(`[Game] Mixtape Mastery T${tier}: XP x${xpSystem.xpMultiplier.toFixed(1)}`);
      },
      'social-security': () => {
        hero.maxHP = hero.maxHP + [20, 35, 55, 80][t]!;
        hero.hpRegen = 0.5 + ([0.3, 0.5, 0.8, 1.2][t] ?? 0);
        console.log(`[Game] Social Security T${tier}: maxHP ${hero.maxHP}`);
      },
      'side-hustle': () => {
        hero.moveSpeed = 3.5 + ([0.4, 0.7, 1.1, 1.6][t] ?? 0);
        console.log(`[Game] Side Hustle T${tier}: speed ${hero.moveSpeed.toFixed(1)}`);
      },
      'bootstraps': () => {
        hero.pickupRange = 1.5 + ([0.5, 0.9, 1.4, 2.0][t] ?? 0);
        console.log(`[Game] Bootstraps T${tier}: pickup range ${hero.pickupRange.toFixed(1)}`);
      },
      'woodstock-spirit-ability': () => {
        hero.areaMult = 1.0 + ([0.10, 0.18, 0.28, 0.40][t] ?? 0);
        console.log(`[Game] Woodstock Spirit T${tier}: area x${hero.areaMult.toFixed(2)}`);
      },
      'neighborhood-bbq': () => {
        hero.cdr = [0.05, 0.09, 0.14, 0.20][t] ?? 0;
        console.log(`[Game] Neighborhood BBQ T${tier}: CDR ${(hero.cdr * 100).toFixed(0)}%`);
      },
      // === GEN X (8) ===
      'latchkey-kid': () => {
        hero.armor += [3, 5, 8, 12][t]!;
        console.log(`[Game] Latchkey Kid T${tier}: armor ${hero.armor}`);
      },
      'mixtape-side-a': () => {
        // CDR per weapon — scales with weapon count
        const cdrPer = [0.03, 0.04, 0.06, 0.08][t] ?? 0;
        hero.cdr = Math.min(0.6, hero.cdr + cdrPer * weaponSystem.weaponCount);
        console.log(`[Game] Mixtape Side A T${tier}: CDR ${(hero.cdr * 100).toFixed(0)}%`);
      },
      'on-call': () => {
        // On-kill CDR burst tracked via heroAbilities map
        console.log(`[Game] On Call T${tier}: -${[0.15, 0.22, 0.30, 0.40][t]}s CDs on kill`);
      },
      'reality-bites': () => {
        // Flat damage bonus — same as Lawn Maintenance
        console.log(`[Game] Reality Bites T${tier}: +${[6, 12, 20, 28][t]} flat damage`);
      },
      'flannel-armor': () => {
        hero.hpRegen += [0.4, 0.7, 1.1, 1.6][t]!;
        console.log(`[Game] Flannel Armor T${tier}: regen ${hero.hpRegen.toFixed(1)}`);
      },
      'stranger-danger': () => {
        // Vulnerability aura — handled by hero passive system extension
        console.log(`[Game] Stranger Danger T${tier}: +${[12, 16, 20, 25][t]}% dmg to nearby enemies`);
      },
      'slacker-dividend': () => {
        hero.pickupRange += [0.4, 0.7, 1.1, 1.6][t]!;
        console.log(`[Game] Slacker Dividend T${tier}: pickup range ${hero.pickupRange.toFixed(1)}`);
      },
      'whatever': () => {
        // Shield pulse — tracked via heroAbilities, applied in UI_UPDATE
        console.log(`[Game] Whatever T${tier}: shield ${[20, 35, 55, 80][t]} every ${[8, 7, 6, 5][t]}s`);
      },
      // === MILLENNIAL (8) ===
      'ok-boomer': () => {
        // Chain lightning on kill — tracked via heroAbilities
        console.log(`[Game] OK Boomer T${tier}: chain ${[2, 3, 4, 5][t]} targets`);
      },
      'avocado-toast': () => {
        // Slow on hit — tracked via heroAbilities
        console.log(`[Game] Avocado Toast T${tier}: ${[20, 28, 36, 45][t]}% slow`);
      },
      'hustle-culture': () => {
        // Speed burst on kill — tracked via heroAbilities
        console.log(`[Game] Hustle Culture T${tier}: speed burst on kill`);
      },
      'quiet-quitting': () => {
        hero.cdr = Math.min(0.6, hero.cdr + ([0.04, 0.08, 0.12, 0.18][t] ?? 0));
        console.log(`[Game] Quiet Quitting T${tier}: CDR ${(hero.cdr * 100).toFixed(0)}%`);
      },
      'student-debt': () => {
        // Flat damage bonus
        console.log(`[Game] Student Debt T${tier}: +${[7, 13, 21, 30][t]} flat damage`);
      },
      'participation-points': () => {
        // Stacking vulnerability — tracked via heroAbilities
        console.log(`[Game] Participation Points T${tier}: stacking vulnerability on hit`);
      },
      'side-income': () => {
        // Auto-collect pulse — tracked via heroAbilities
        console.log(`[Game] Side Income T${tier}: auto-collect drops`);
      },
      'fomo': () => {
        // +Luck stat for better Choice Matrix rolls
        console.log(`[Game] FOMO T${tier}: +${[1, 2, 3, 5][t]} Luck`);
      },
      // === GEN Z (8) ===
      'doomscrolling': () => {
        hero.pickupRange += [0.5, 0.8, 1.2, 1.6][t]!;
        console.log(`[Game] Doomscrolling T${tier}: pickup range ${hero.pickupRange.toFixed(1)}`);
      },
      'tiktok-dance': () => {
        // Timed AoE pulse — tracked via heroAbilities
        console.log(`[Game] TikTok Dance T${tier}: ${[30, 45, 65, 90][t]} dmg every ${[8, 6.5, 5.5, 5][t]}s`);
      },
      'sprinkler-run': () => {
        // Wet debuff — tracked via heroAbilities
        console.log(`[Game] Sprinkler Run T${tier}: +${[25, 30, 35, 40][t]}% next hit bonus`);
      },
      'energy-rush': () => {
        // On-kill heal + speed — tracked via heroAbilities
        console.log(`[Game] Energy Rush T${tier}: heal ${[3, 5, 8, 12][t]} + speed on kill`);
      },
      'ring-light-glow': () => {
        hero.damageMult = hero.damageMult + ([0.10, 0.16, 0.24, 0.32][t] ?? 0);
        console.log(`[Game] Ring Light Glow T${tier}: dmg x${hero.damageMult.toFixed(2)}`);
      },
      'cancel-culture': () => {
        // Vulnerability on hit — tracked via heroAbilities
        console.log(`[Game] Cancel Culture T${tier}: +${[15, 20, 25, 30][t]}% vulnerability`);
      },
      'crypto-bro': () => {
        // Crit stats — tracked via heroAbilities for damage system
        console.log(`[Game] Crypto Bro T${tier}: ${[8, 12, 18, 25][t]}% crit, ${[1.4, 1.6, 1.8, 2.2][t]}x`);
      },
      'infinite-loop': () => {
        // Pierce + area — applied to hero stats
        hero.areaMult += [0.08, 0.12, 0.18, 0.25][t]!;
        console.log(`[Game] Infinite Loop T${tier}: +pierce, area x${hero.areaMult.toFixed(2)}`);
      },
    };

    const effect = effects[abilityId];
    if (effect) {
      effect();
    } else {
      console.warn(`[Game] Unknown ability: ${abilityId}`);
    }
  }

  // --- Win/Lose conditions ---
  const RUN_DURATION = 15 * 60; // 15 minutes in seconds
  let bossSpawned = false;

  function checkWinLose(): void {
    if (gameOver) return;

    // LOSE: hero dies
    if (!hero.alive) {
      gameOver = true;
      screenFlash.heroDeath();
      gameLoop.stop();
      showResults(RunOutcome.LOSE);
      return;
    }

    // WIN is now triggered by killing the boss (see killEnemy)
  }

  function showResults(outcome: RunOutcome): void {
    const isWin = outcome === RunOutcome.WIN;
    const goldKept = isWin ? cashEarned : Math.floor(cashEarned * 0.5);

    const stats: IRunStats = {
      outcome,
      timeSurvived: gameLoop.elapsedTime,
      killCount,
      cashEarned,
      goldKept,
      levelReached: xpSystem.level,
      weaponsUsed: weaponSystem.weapons.map((w) => w.weaponId),
    };
    // Check achievements at end of run
    const achieveStats: IAchievementStats = {
      totalKills: saveSystem.state.totalKills + killCount,
      totalRuns: saveSystem.state.totalRuns + 1,
      totalGoldEarned: saveSystem.state.totalGoldEarned + goldKept,
      totalTimePlayed: saveSystem.state.totalTimePlayed + gameLoop.elapsedTime,
      bestRunKills: Math.max(saveSystem.state.bestRunKills, killCount),
      bestRunTime: Math.max(saveSystem.state.bestRunTime, gameLoop.elapsedTime),
      highestLevel: Math.max(saveSystem.state.highestLevel, xpSystem.level),
      runKills: killCount,
      runTime: gameLoop.elapsedTime,
      runLevel: xpSystem.level,
      runGold: cashEarned,
      runWeaponsUsed: weaponSystem.weaponCount,
      runAbilitiesUsed: heroAbilities.size,
      runEvolutions: weaponSystem.weapons.filter((w) => w.evolved).length,
      runDonutsUsed: heroDonutCount,
      runBossDefeated: isWin,
      heroId: 'earl', // TODO: pass actual selected hero
      levelId: currentLevelId,
      heroesUnlocked: saveSystem.state.unlockedHeroes.length,
      weaponsUnlocked: saveSystem.state.unlockedWeapons.length,
      abilitiesUnlocked: saveSystem.state.unlockedAbilities.length,
      diamondsEarned: saveSystem.diamonds,
    };

    const newAchievements = checkAchievements(
      achieveStats,
      new Set(saveSystem.unlockedAchievements)
    );

    // Award diamonds for new achievements
    let diamondsEarnedThisRun = 0;
    for (const ach of newAchievements) {
      saveSystem.unlockAchievement(ach.id, ach.tier);
      diamondsEarnedThisRun += ach.tier;
      console.log(`[Game] Achievement unlocked: ${ach.name} (+${ach.tier}💎)`);
    }

    if (newAchievements.length > 0) {
      console.log(`[Game] ${newAchievements.length} achievements unlocked! +${diamondsEarnedThisRun}💎 (total: ${saveSystem.diamonds}💎)`);
    }

    resultsScreen.show(stats, () => {
      saveSystem.recordRunEnd(killCount, gameLoop.elapsedTime, xpSystem.level, goldKept);
      console.log(`[Game] Run saved. Gold: ${goldKept}. Diamonds: ${saveSystem.diamonds}💎`);
      // Show any new diamond-gated unlocks before returning to menu
      showPostGameUnlocks(() => showMainMenu());
    });
  }

  // --- Orbital disc visuals ---
  const orbitalVisuals: Graphics[] = [];
  function ensureOrbitalVisuals(): void {
    const needed = weaponSystem.orbitalDiscs.length;
    while (orbitalVisuals.length < needed) {
      const g = new Graphics();
      g.circle(0, -4, 5);
      g.fill({ color: 0x44ddff });
      g.circle(0, -4, 5);
      g.stroke({ color: 0x2299cc, width: 1.5 });
      entityLayer.container.addChild(g);
      orbitalVisuals.push(g);
    }
    // Hide extras
    for (let i = needed; i < orbitalVisuals.length; i++) {
      orbitalVisuals[i]!.visible = false;
    }
  }

  // --- Game Loop ---
  const gameLoop = new GameLoop(app.ticker);

  // --- GAME LOOP PHASES ---

  // Helper: show settings from either pause menu or main menu
  /** Show a soft music credit chiron at bottom-left — 2 lines, centered, fades */
  function showMusicChiron(artist: string, songTitle: string): void {
    const chiron = document.createElement('div');
    chiron.style.cssText = `
      position: fixed; bottom: 80px; left: 12px;
      text-align: center;
      pointer-events: none; z-index: 90;
      opacity: 0;
      transition: opacity 1.0s ease-in-out;
      font-family: 'Courier New', monospace;
    `;
    chiron.innerHTML = `
      <div style="font-size: 11px; color: rgba(255,255,255,0.45); letter-spacing: 1px;">♫ ${songTitle}</div>
      <div style="font-size: 8px; color: rgba(255,255,255,0.25); letter-spacing: 0.5px; margin-top: 2px;">${artist}</div>
    `;
    document.body.appendChild(chiron);

    // Fade in
    requestAnimationFrame(() => { chiron.style.opacity = '1'; });

    // Fade out after 4 seconds
    setTimeout(() => { chiron.style.opacity = '0'; }, 4000);

    // Remove from DOM
    setTimeout(() => { chiron.remove(); }, 5200);
  }

  function showSettings(): void {
    settingsPanel.show(
      saveSystem.state.sfxVolume,
      saveSystem.state.musicVolume,
      {
        onSFXVolumeChange: (v) => {
          saveSystem.setSFXVolume(v);
          audio.setVolume(SoundCategory.SFX, v);
          // Check audio achievements
          if (v === 0 && saveSystem.state.musicVolume === 0) checkMenuAchievement('total-silence');
        },
        onMusicVolumeChange: (v) => {
          saveSystem.setMusicVolume(v);
          audio.setVolume(SoundCategory.MUSIC, v);
          // Check audio achievements
          if (v === 0) checkMenuAchievement('stfu');
          if (v >= 1.0) checkMenuAchievement('spinal-tap');
          if (v === 0 && saveSystem.state.sfxVolume === 0) checkMenuAchievement('total-silence');
        },
        onResetProgression: () => {
          saveSystem.resetAll();
          console.log('[Game] Progression reset!');
        },
        onClose: () => {
          // Return to wherever we came from (pause menu stays open behind settings)
        },
      }
    );
  }

  // Helper: quit run and return to menu
  function quitToMenu(): void {
    gameLoop.stop();
    // Hide all overlays
    pauseMenu.hide();
    settingsPanel.hide();
    choiceMatrixUI.hide();
    // Save partial run gold (with penalty since quitting = loss)
    const goldKept = Math.floor(cashEarned * 0.5);
    saveSystem.recordRunEnd(killCount, gameLoop.elapsedTime, xpSystem.level, goldKept);
    showMainMenu();
  }

  // INPUT
  gameLoop.register(UpdatePhase.INPUT, (dt) => {
    input.update(dt);

    if (input.state.pausePressed) {
      // Don't pause if Choice Matrix, results, settings, or menu are active
      if (choiceMatrixUI.active || resultsScreen.active || settingsPanel.active || gameOver) return;

      if (pauseMenu.active) {
        // Already paused — resume
        pauseMenu.hide();
        gameLoop.resume();
        announcer.paused = false;
        input.setContext(InputContext.GAMEPLAY);
      } else if (gameLoop.state === GameLoopState.RUNNING) {
        // Pause and show menu
        gameLoop.pause();
        announcer.paused = true;
        input.setContext(InputContext.UI);
        pauseMenu.show({
          onResume: () => {
            gameLoop.resume();
            announcer.paused = false;
            input.setContext(InputContext.GAMEPLAY);
          },
          onSettings: () => showSettings(),
          onQuit: () => quitToMenu(),
        });
      }
    }
  });

  // PRE_UPDATE — wave spawning
  gameLoop.register(UpdatePhase.PRE_UPDATE, (dt) => {
    const requests = waveSpawner.update(
      dt, gameLoop.elapsedTime, gameLoop.currentMinute,
      enemyPool.activeCount, hero.worldX, hero.worldY
    );
    for (const req of requests) {
      const mobConfig = MOB_CONFIGS[req.mobType];
      if (!mobConfig) continue;
      const enemy = enemyPool.acquire();
      enemy.configure(req.mobType, mobConfig, req.worldX, req.worldY, req.scaleMult);
      entityLayer.container.addChild(enemy.displayContainer);
      enemyById.set(enemy.entityId, enemy);
    }

    // Flock spawning
    const flockTheme: FlockTheme = currentLevelId.includes('genx') ? 'rats'
      : currentLevelId.includes('millennial') ? 'flies'
      : currentLevelId.includes('genz') ? 'pings'
      : 'crows';

    const flockRequests = waveSpawner.consumeFlockRequests();
    for (const fReq of flockRequests) {
      for (let fi = 0; fi < fReq.count; fi++) {
        const fc = flockPool.acquire();
        // Spread creatures in a loose formation
        const spreadX = fReq.originX + (Math.random() - 0.5) * 4;
        const spreadY = fReq.originY + (Math.random() - 0.5) * 4;
        fc.configure(spreadX, spreadY, fReq.dirX, fReq.dirY, fReq.speed + (Math.random() - 0.5) * 1, 30, flockTheme);
        entityLayer.container.addChild(fc.displayContainer);
      }
      announcer.say(flockTheme === 'crows' ? 'Incoming flock!' : flockTheme === 'rats' ? 'Rats incoming!' : flockTheme === 'flies' ? 'Swarm alert!' : 'Data burst!');
    }
  });

  // UPDATE — hero, enemies, weapons, pickups
  gameLoop.register(UpdatePhase.UPDATE, (dt) => {
    // Tracked on-kill speed boost (Energy Rush + Hustle Culture — refreshes, never stacks)
    if (onKillSpeedTimer > 0) {
      onKillSpeedTimer -= dt;
      if (onKillSpeedTimer <= 0) onKillSpeedBoost = 0;
    }
    const totalSpeedBoost = onKillSpeedBoost + (heroPassive.speedBoostActive ? heroPassive.effectValue * hero.moveSpeed : 0);
    if (totalSpeedBoost > 0) hero.moveSpeed += totalSpeedBoost;
    hero.update(input.state, dt);
    if (totalSpeedBoost > 0) hero.moveSpeed -= totalSpeedBoost;
    hero.clampToMap(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Enemy AI
    enemyPool.forEach((enemy) => {
      enemy.updateAI(hero.worldX, hero.worldY, dt);
      enemy.worldX = Math.max(0, Math.min(MAP_WIDTH, enemy.worldX));
      enemy.worldY = Math.max(0, Math.min(MAP_HEIGHT, enemy.worldY));

      // Ranged enemies fire projectiles
      if (enemy.wantsToFire) {
        const proj = enemyProjPool.acquire();
        proj.configure(enemy.worldX, enemy.worldY, hero.worldX, hero.worldY, enemy.contactDamage);
        entityLayer.container.addChild(proj.displayContainer);
      }

      // Boss spread shot — 8 projectiles in a circle
      if (enemy.bossWantsSpreadShot) {
        const spreadCount = enemy.mobType === MobType.BOSS ? 12 : 8;
        for (let s = 0; s < spreadCount; s++) {
          const spreadAngle = (s / spreadCount) * TWO_PI;
          const targetX = enemy.worldX + Math.cos(spreadAngle) * 10;
          const targetY = enemy.worldY + Math.sin(spreadAngle) * 10;
          const proj = enemyProjPool.acquire();
          proj.configure(enemy.worldX, enemy.worldY, targetX, targetY, enemy.contactDamage);
          entityLayer.container.addChild(proj.displayContainer);
        }
        camera.shake(ShakePreset.MEDIUM);
        audio.play(SoundEvent.BOSS_SPAWN); // Reuse the deep sound for spread
      }
    });

    // Flock creature movement + despawn
    flockPool.forEach((fc) => {
      fc.update(dt);
      if (fc.shouldDespawn) {
        entityLayer.container.removeChild(fc.displayContainer);
        flockPool.release(fc);
      }
    });

    // Flock collision with hero (contact damage)
    if (!hero.invincible && hero.alive) {
      flockPool.forEach((fc) => {
        if (fc.hp <= 0) return;
        const fdx = hero.worldX - fc.worldX;
        const fdy = hero.worldY - fc.worldY;
        if (fdx * fdx + fdy * fdy < 0.5 * 0.5) {
          hero.takeDamage(fc.contactDamage);
          fc.takeDamage();
          entityLayer.container.removeChild(fc.displayContainer);
          flockPool.release(fc);
          spawnPickup(PickupType.DNA_SMALL, fc.xpValue, fc.worldX, fc.worldY);
        }
      });
    }

    // Flock collision with weapons (aura, projectiles hit them)
    flockPool.forEach((fc) => {
      if (fc.hp <= 0) return;
      // Check if any aura weapon is hitting this flock creature
      const auraWpns = weaponSystem.weapons.filter((w) => w.archetype === 'PROXIMITY_AURA');
      for (const aw of auraWpns) {
        const adx = hero.worldX - fc.worldX;
        const ady = hero.worldY - fc.worldY;
        if (adx * adx + ady * ady < aw.auraRadius * aw.auraRadius) {
          fc.takeDamage();
          entityLayer.container.removeChild(fc.displayContainer);
          flockPool.release(fc);
          spawnPickup(PickupType.DNA_SMALL, fc.xpValue, fc.worldX, fc.worldY);
          killCount++;
          audio.play(SoundEvent.ENEMY_DEATH);
          return;
        }
      }
    });

    // Donut spawning (every minute, random spawn point)
    donutTimer -= dt;
    if (donutTimer <= 0) {
      donutTimer = DONUT_SPAWN_INTERVAL;
      const spawnPoint = DONUT_SPAWN_POINTS[Math.floor(Math.random() * DONUT_SPAWN_POINTS.length)]!;
      spawnPickup(PickupType.DONUT, 1, spawnPoint.x + randomRange(-3, 3), spawnPoint.y + randomRange(-3, 3));
      announcer.sayAs('cop', 'Donut spotted on the map! I can smell it from here! 🍩');
    }

    // Wandering cops
    for (const cop of cops) {
      cop.update(dt, hero.worldX, hero.worldY);

      // Announcer triggers when cop starts chasing
      if (cop.justStartedChasing) {
        announcer.sayAs('cop', 'STOP RIGHT THERE! You have the right to remain... dead!');
        audio.play(SoundEvent.BOSS_SPAWN); // Deep warning sound
      }

      // Proximity warning — play siren-like sound when cop is nearby and chasing
      if (cop.state === 'CHASE') {
        // The siren visual is handled in updateVisual
        // Could add repeated audio beep here if desired
      }

      // Contact damage (cop is indestructible) — unless hero has donut
      if (!hero.invincible && hero.alive && cop.isHeroInContact(hero.worldX, hero.worldY, 0.4)) {
        if (heroDonutCount > 0) {
          // Donut saves you! Cop eats the donut and walks away
          heroDonutCount--;
          cop.triggerDonutImmunity(20, hero.worldX, hero.worldY);
          announcer.sayAs('cop', 'Mmm... donut. Okay, you get a pass this time. 🍩');
          screenFlash.flash('#ffcc88', 0.3, 0.2);
          audio.play(SoundEvent.PICKUP_FOOD);
        } else {
          // No donut — take heavy damage
          hero.takeDamage(cop.contactDamage);
          camera.shake(ShakePreset.HEAVY);
          audio.play(SoundEvent.HERO_HIT);
          announcer.sayAs('cop', 'No donut, no mercy! You\'re coming with me!');
        }
      }
    }

    // Enemy projectile movement
    enemyProjPool.forEach((proj) => {
      proj.update(dt);
      if (proj.shouldDespawn) {
        entityLayer.container.removeChild(proj.displayContainer);
        enemyProjPool.release(proj);
      }
    });

    // Weapons
    weaponSystem.critChance = heroPassive.getCritChance();
    weaponSystem.setHeroStats(
      hero.worldX, hero.worldY, hero.facingAngle,
      hero.damageMult, hero.areaMult, hero.cdr
    );
    weaponSystem.update(dt, spatialHash,
      // On instant hit (aura + orbital + melee)
      (hit: IWeaponHit) => {
        // Check enemies first
        const enemy = enemyById.get(hit.enemyEntityId);
        if (enemy && enemy.alive) {
          // Apply hero passive damage bonus (Neighborhood Watch)
          const passiveMult = heroPassive.getDamageMultiplier(
            hero.worldX, hero.worldY, enemy.worldX, enemy.worldY
          );
          const finalDmg = Math.floor(hit.damage * passiveMult);
          const killed = enemy.takeDamage(finalDmg);
          const isBoss = enemy.mobType === MobType.MINIBOSS || enemy.mobType === MobType.BOSS;
          spawnDamageNumber(finalDmg, enemy.worldX, enemy.worldY, hit.isCritical, isBoss);
          audio.play(SoundEvent.WEAPON_HIT);

          // Golf Club knockback — push enemies away from hero
          if (hit.knockback && !killed) {
            const kdx = enemy.worldX - hero.worldX;
            const kdy = enemy.worldY - hero.worldY;
            const kLen = Math.sqrt(kdx * kdx + kdy * kdy) || 1;
            enemy.applyKnockback(
              (kdx / kLen) * hit.knockback,
              (kdy / kLen) * hit.knockback,
              0.3
            );
          }

          if (killed) killEnemy(enemy);
          return;
        }

        // Check breakables (melee hits send breakable entityIds too)
        const brk = breakables.find((b) => b.entityId === hit.enemyEntityId && !b.destroyed);
        if (brk) {
          const destroyed = brk.takeDamage(1);
          spawnDamageNumber(hit.damage, brk.worldX, brk.worldY, false);
          if (destroyed) destroyBreakable(brk);
        }
      },
      // On projectile spawn request
      (req: IProjectileRequest) => {
        const proj = projectilePool.acquire();
        proj.configure(req.x, req.y, req.dirX, req.dirY, req.speed, req.damage, req.pierce, req.color, req.style, req.boomerang);
        entityLayer.container.addChild(proj.displayContainer);
        audio.play(SoundEvent.WEAPON_FIRE_PROJECTILE);
      },
      // On melee swing visual
      (x, y, angle, range, arc) => {
        weaponVfx.meleeSwing(x, y, angle, range, arc);
        audio.play(SoundEvent.WEAPON_MELEE_SWING);
      }
    );

    // Update projectiles — movement + collision
    projectilePool.forEach((proj) => {
      proj.update(dt, hero.worldX, hero.worldY);

      if (proj.shouldDespawn) {
        entityLayer.container.removeChild(proj.displayContainer);
        projectilePool.release(proj);
        return;
      }

      // Check projectile vs enemies
      const hits = spatialHash.query(
        proj.worldX, proj.worldY, proj.collisionShape,
        CollisionLayer.ENEMY
      );
      for (const hit of hits) {
        if (proj.hitEnemies.has(hit.entity.entityId)) continue;
        const enemy = enemyById.get(hit.entity.entityId);
        if (enemy && enemy.alive) {
          const killed = enemy.takeDamage(proj.damage);
          spawnDamageNumber(proj.damage, enemy.worldX, enemy.worldY, false);
          if (killed) killEnemy(enemy);
          const destroy = proj.recordHit(hit.entity.entityId);
          if (destroy) {
            entityLayer.container.removeChild(proj.displayContainer);
            projectilePool.release(proj);
            return;
          }
        }
      }

      // Check projectile vs breakables
      const brkHits = spatialHash.query(
        proj.worldX, proj.worldY, proj.collisionShape,
        CollisionLayer.BREAKABLE
      );
      for (const bh of brkHits) {
        const brk = breakables.find((b) => b.entityId === bh.entity.entityId);
        if (brk && !brk.destroyed) {
          const destroyed = brk.takeDamage(1);
          if (destroyed) destroyBreakable(brk);
        }
      }
    });

    // Pickups — magnet + collection
    pickupPool.forEach((pickup) => {
      const collected = pickup.update(dt, hero.worldX, hero.worldY, hero.pickupRange);
      if (collected) collectPickup(pickup);
    });

    // --- Evolution Cap Point spawn timer ---
    if (!activeCapPoint && capPointQueue.length > 0) {
      capPointSpawnTimer -= dt;
      if (capPointSpawnTimer <= 0) {
        const nextEvoId = capPointQueue.shift()!;
        spawnCapPoint(nextEvoId);
        announcer.say(`Evolution ready! Find the capture point on the map! ★`);
        audio.play(SoundEvent.EVOLUTION);
      }
    }

    // --- Evolution Cap Point capture logic ---
    if (activeCapPoint && activeCapPoint.active) {
      const cpDx = hero.worldX - activeCapPoint.worldX;
      const cpDy = hero.worldY - activeCapPoint.worldY;
      const cpDistSq = cpDx * cpDx + cpDy * cpDy;
      const isOnPoint = cpDistSq < CAP_POINT_RADIUS * CAP_POINT_RADIUS;

      if (isOnPoint) {
        // Fill progress while standing on it
        activeCapPoint.captureProgress += dt / CAP_POINT_CAPTURE_TIME;
        if (activeCapPoint.captureProgress >= 1.0) {
          // CAPTURED! Celebration effects then evolution card
          activeCapPoint.captureProgress = 1.0;
          activeCapPoint.active = false;
          entityLayer.container.removeChild(activeCapPoint.graphic);
          entityLayer.container.removeChild(activeCapPoint.progressRing);
          const evoId = activeCapPoint.evolutionId;
          activeCapPoint = null;

          // Celebration: multi-color screen flashes + heavy shake + sound
          screenFlash.flash('#ffdd00', 0.5, 0.4);
          camera.shake(ShakePreset.HEAVY);
          audio.play(SoundEvent.EVOLUTION);
          audio.play(SoundEvent.LEVEL_UP);

          // Burst of death VFX as "confetti" in multiple colors
          const confettiColors = [0xffcc00, 0xff4488, 0x44ddff, 0x88ff44, 0xffaa00, 0xaa44ff];
          for (let ci = 0; ci < 12; ci++) {
            const vfx = deathVfxPool.acquire();
            const cAngle = (ci / 12) * TWO_PI;
            const cDist = 0.5 + Math.random() * 1.5;
            vfx.configure(
              hero.worldX + Math.cos(cAngle) * cDist,
              hero.worldY + Math.sin(cAngle) * cDist,
              confettiColors[ci % confettiColors.length]!
            );
            entityLayer.container.addChild(vfx.displayContainer);
          }

          // Brief delay for the celebration to register, then show card
          setTimeout(() => showEvolutionCard(evoId), 600);
        }
      } else {
        // Drain progress when hero steps off (but don't go below 0)
        activeCapPoint.captureProgress = Math.max(0, activeCapPoint.captureProgress - CAP_POINT_DRAIN_RATE * dt);
      }
    }
  });

  // COLLISION
  gameLoop.register(UpdatePhase.COLLISION, (_dt) => {
    const t0 = performance.now();

    spatialHash.clear();
    for (const obs of obstacles) spatialHash.insert(obs);
    for (const brk of breakables) {
      if (!brk.destroyed) spatialHash.insert(brk);
    }
    spatialHash.insert(hero);
    enemyPool.forEach((e) => spatialHash.insert(e));

    // Hero ↔ Obstacle
    hero.resolveCollisions(spatialHash);

    // Hero ↔ Enemy contact damage
    if (!hero.invincible && hero.alive) {
      const contacts = spatialHash.query(
        hero.worldX, hero.worldY, hero.collisionShape,
        CollisionLayer.ENEMY, hero
      );
      if (contacts.length > 0) {
        const enemy = enemyById.get(contacts[0]!.entity.entityId);
        if (enemy && enemy.alive) {
          const rawDmg = calculateContactDamage(enemy.contactDamage, hero.armor);
          hero.takeDamage(rawDmg + hero.armor);
          camera.shake(ShakePreset.LIGHT);
          audio.play(SoundEvent.HERO_HIT);
        }
      }
    }

    // Enemy projectile ↔ Hero
    if (!hero.invincible && hero.alive) {
      enemyProjPool.forEach((proj) => {
        const dx = hero.worldX - proj.worldX;
        const dy = hero.worldY - proj.worldY;
        const distSq = dx * dx + dy * dy;
        const hitRadius = 0.4 + 0.12; // hero radius + proj radius
        if (distSq < hitRadius * hitRadius) {
          const dmg = calculateContactDamage(proj.damage, hero.armor);
          hero.takeDamage(dmg + hero.armor);
          camera.shake(ShakePreset.LIGHT);
          entityLayer.container.removeChild(proj.displayContainer);
          enemyProjPool.release(proj);
        }
      });
    }

    // Enemy projectile ↔ Obstacle (destroyed on impact)
    enemyProjPool.forEach((proj) => {
      const obstHits = spatialHash.query(
        proj.worldX, proj.worldY, proj.collisionShape,
        CollisionLayer.OBSTACLE
      );
      if (obstHits.length > 0) {
        entityLayer.container.removeChild(proj.displayContainer);
        enemyProjPool.release(proj);
      }
    });

    // Enemy ↔ Obstacle
    enemyPool.forEach((enemy) => {
      const r = spatialHash.query(
        enemy.worldX, enemy.worldY, enemy.collisionShape,
        CollisionLayer.OBSTACLE
      );
      for (const hit of r) {
        enemy.worldX += hit.penetrationX;
        enemy.worldY += hit.penetrationY;
      }
    });

    // Aura weapon vs breakables
    const auraWpn = weaponSystem.weapons.find((w) => w.archetype === 'PROXIMITY_AURA');
    if (auraWpn) {
      const auraRadius = auraWpn.auraRadius;
      const brkHits = spatialHash.query(
        hero.worldX, hero.worldY,
        { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: auraRadius },
        CollisionLayer.BREAKABLE
      );
      for (const bh of brkHits) {
        const brk = breakables.find((b) => b.entityId === bh.entity.entityId);
        if (brk && !brk.destroyed) {
          const destroyed = brk.takeDamage(1);
          spawnDamageNumber(auraWpn.baseDamage, brk.worldX, brk.worldY, false);
          if (destroyed) destroyBreakable(brk);
        }
      }
    }

    collisionTimeMs = performance.now() - t0;

    // Check win/lose after collision resolution
    checkWinLose();
  });

  // UI_UPDATE — visuals, camera, HUD
  gameLoop.register(UpdatePhase.UI_UPDATE, (dt) => {
    hero.updateVisual(atmosphere.profile);
    entityLayer.updateDepth(hero.displayContainer, hero.worldX, hero.worldY);

    // Aura visuals — render one ellipse per aura weapon with distinct colors
    auraPulseTimer += dt;
    const auraWeapons = weaponSystem.weapons.filter((w) => w.archetype === 'PROXIMITY_AURA');
    const heroScreen = worldToScreen(hero.worldX, hero.worldY);

    // Color per aura weapon for visual differentiation
    const auraColors: Record<string, { fill: number; stroke: number }> = {
      'record-player': { fill: 0x66bbff, stroke: 0x44ddff },
      'golf-club': { fill: 0xffcc44, stroke: 0xffdd66 },
      'lawn-sprinkler': { fill: 0x44dd66, stroke: 0x66ff88 },
      'tv-dinner': { fill: 0x88ccdd, stroke: 0xaaddee },
      'ikea-manual': { fill: 0xddaa66, stroke: 0xeecc88 },
      'ring-light': { fill: 0xddaaff, stroke: 0xeeccff },
    };

    auraVisual.clear();
    if (auraWeapons.length > 0) {
      auraVisual.visible = true;
      auraVisual.position.set(heroScreen.x, heroScreen.y);

      for (const aWpn of auraWeapons) {
        const worldRadius = aWpn.auraRadius;
        const screenRadiusX = worldRadius * 32;
        const screenRadiusY = worldRadius * 16;
        const colors = auraColors[aWpn.weaponId] ?? { fill: 0x66bbff, stroke: 0x44ddff };

        // Each aura pulses at a slightly different rate for visual separation
        const phaseOffset = aWpn.weaponId.length * 0.5;
        const pulse = 1.0 + Math.sin(auraPulseTimer * 4 + phaseOffset) * 0.06;
        const fillAlpha = 0.12 + Math.sin(auraPulseTimer * 4 + phaseOffset) * 0.04;
        const strokeAlpha = 0.35 + Math.sin(auraPulseTimer * 4 + phaseOffset) * 0.12;

        auraVisual.ellipse(0, 0, screenRadiusX * pulse, screenRadiusY * pulse);
        auraVisual.fill({ color: colors.fill, alpha: fillAlpha });
        auraVisual.ellipse(0, 0, screenRadiusX * pulse, screenRadiusY * pulse);
        auraVisual.stroke({ color: colors.stroke, width: 1.5, alpha: strokeAlpha });
      }

      auraVisual.zIndex = (hero.worldY * MAP_WIDTH + hero.worldX) * 1000 - 1;
    } else {
      auraVisual.visible = false;
    }

    enemyPool.forEach((e) => {
      e.updateVisual(dt);
      entityLayer.updateDepth(e.displayContainer, e.worldX, e.worldY);
    });

    pickupPool.forEach((p) => {
      p.updateVisual(gameLoop.elapsedTime);
      entityLayer.updateDepth(p.displayContainer, p.worldX, p.worldY, -10);
    });

    projectilePool.forEach((p) => {
      p.updateVisual();
      entityLayer.updateDepth(p.displayContainer, p.worldX, p.worldY, 5);
    });

    enemyProjPool.forEach((p) => {
      p.updateVisual();
      entityLayer.updateDepth(p.displayContainer, p.worldX, p.worldY, 5);
    });

    // Flock visuals
    flockPool.forEach((fc) => {
      fc.updateVisual();
    });

    // Cop visuals
    for (const cop of cops) {
      cop.updateVisual(dt);
      entityLayer.updateDepth(cop.displayContainer, cop.worldX, cop.worldY, 30);
    }

    // Orbital disc visuals
    ensureOrbitalVisuals();
    const discs = weaponSystem.orbitalDiscs;
    for (let i = 0; i < discs.length; i++) {
      const disc = discs[i]!;
      const visual = orbitalVisuals[i]!;
      visual.visible = true;
      const screen = worldToScreen(disc.worldX, disc.worldY);
      visual.position.set(screen.x, screen.y);
      visual.zIndex = (disc.worldY * MAP_WIDTH + disc.worldX) * 1000 + 5;
    }

    entityLayer.sort();

    camera.follow(hero.worldX, hero.worldY,
      input.state.moveDirection.x, input.state.moveDirection.y, dt);

    const bounds = camera.getViewportBounds();
    tilemap.renderViewport(bounds.left, bounds.top, bounds.right, bounds.bottom);
    atmosphere.updateParallax(worldContainer.position.x, worldContainer.position.y);

    // HUD
    // Build weapon/ability slot arrays for HUD
    const weaponSlotData: Array<{ id: string; tier: number; evolved: boolean } | null> = [];
    for (let i = 0; i < 4; i++) {
      const w = weaponSystem.weapons[i];
      weaponSlotData.push(w ? { id: w.weaponId, tier: w.tier, evolved: w.evolved } : null);
    }
    const abilitySlotData: Array<{ id: string; tier: number } | null> = [];
    const abilityEntries = [...heroAbilities.entries()];
    for (let i = 0; i < 4; i++) {
      const entry = abilityEntries[i];
      abilitySlotData.push(entry ? { id: entry[0], tier: entry[1] } : null);
    }

    const hudState: IHUDState = {
      currentHP: hero.currentHP,
      maxHP: hero.maxHP,
      currentXP: xpSystem.currentXP,
      xpToNextLevel: xpSystem.xpToNextLevel,
      level: xpSystem.level,
      elapsedTime: gameLoop.elapsedTime,
      killCount,
      cash: cashEarned,
      donutCount: heroDonutCount,
      weaponSlots: weaponSlotData,
      abilitySlots: abilitySlotData,
    };
    hud.update(hudState, dt);

    // Announcer: minute marks + low HP
    const currentMin = gameLoop.currentMinute;
    if (currentMin > lastAnnouncedMinute && currentMin > 1) {
      lastAnnouncedMinute = currentMin;
      if (currentMin === 5 || currentMin === 10) {
        announcer.trigger(AnnouncerEvent.MINIBOSS_SPAWN);
      } else if (currentMin === 15) {
        announcer.trigger(AnnouncerEvent.BOSS_SPAWN);
      } else {
        announcer.trigger(AnnouncerEvent.MINUTE_MARK);
      }
    }
    // Low HP warning (once per threshold crossing)
    if (hero.currentHP < hero.maxHP * 0.25 && !lowHPWarned) {
      lowHPWarned = true;
      announcer.trigger(AnnouncerEvent.LOW_HP);
    }
    if (hero.currentHP > hero.maxHP * 0.4) {
      lowHPWarned = false; // Reset when healed above threshold
    }

    // Live achievement checking (every 10 seconds during gameplay)
    if (gameLoop.elapsedTime - lastAchievementCheck > ACHIEVEMENT_CHECK_INTERVAL) {
      lastAchievementCheck = gameLoop.elapsedTime;
      const liveStats: IAchievementStats = {
        totalKills: saveSystem.state.totalKills + killCount,
        totalRuns: saveSystem.state.totalRuns,
        totalGoldEarned: saveSystem.state.totalGoldEarned + cashEarned,
        totalTimePlayed: saveSystem.state.totalTimePlayed + gameLoop.elapsedTime,
        bestRunKills: Math.max(saveSystem.state.bestRunKills, killCount),
        bestRunTime: Math.max(saveSystem.state.bestRunTime, gameLoop.elapsedTime),
        highestLevel: Math.max(saveSystem.state.highestLevel, xpSystem.level),
        runKills: killCount,
        runTime: gameLoop.elapsedTime,
        runLevel: xpSystem.level,
        runGold: cashEarned,
        runWeaponsUsed: weaponSystem.weaponCount,
        runAbilitiesUsed: heroAbilities.size,
        runEvolutions: weaponSystem.weapons.filter((w) => w.evolved).length,
        runDonutsUsed: heroDonutCount,
        runBossDefeated: false,
        heroId: 'earl',
        levelId: currentLevelId,
        heroesUnlocked: saveSystem.state.unlockedHeroes.length,
        weaponsUnlocked: saveSystem.state.unlockedWeapons.length,
        abilitiesUnlocked: saveSystem.state.unlockedAbilities.length,
        diamondsEarned: saveSystem.diamonds,
      };

      const liveAchievements = checkAchievements(liveStats, new Set(saveSystem.unlockedAchievements));
      for (const ach of liveAchievements) {
        saveSystem.unlockAchievement(ach.id, ach.tier);
        achievementToast.show({
          name: ach.name,
          description: ach.description,
          icon: ach.icon,
          diamonds: ach.tier,
        });
        audio.play(SoundEvent.ACHIEVEMENT);
      }
    }

    // Damage numbers — float up and fade
    dmgNumberPool.forEach((num) => {
      const expired = num.update(dt);
      if (expired) {
        worldContainer.removeChild(num.displayContainer);
        dmgNumberPool.release(num);
      }
    });

    // Death VFX — expand and fade
    deathVfxPool.forEach((vfx) => {
      const expired = vfx.update(dt);
      if (expired) {
        entityLayer.container.removeChild(vfx.displayContainer);
        deathVfxPool.release(vfx);
      }
    });

    // Weapon VFX + kill streak + announcer + achievements
    weaponVfx.update(dt);
    killStreak.update(dt);

    // Hero passive update
    heroPassive.hpPercent = hero.currentHP / hero.maxHP;
    heroPassive.update(dt);

    // Karen: Manager Call — fear nearby enemies every 8s
    if (heroPassive.fearActive) {
      enemyPool.forEach((enemy) => {
        if (heroPassive.isInRange(hero.worldX, hero.worldY, enemy.worldX, enemy.worldY)) {
          // Push enemies away from hero for 1 second
          const fdx = enemy.worldX - hero.worldX;
          const fdy = enemy.worldY - hero.worldY;
          const fLen = Math.sqrt(fdx * fdx + fdy * fdy) || 1;
          enemy.applyKnockback((fdx / fLen) * 5, (fdy / fLen) * 5, 1.0);
        }
      });
      weaponVfx.auraPulse(hero.worldX, hero.worldY, heroPassive.fearRadius, 0xff44aa, 0.4);
      screenFlash.flash('#ff44aa', 0.15, 0.1);
    }

    // Zoe: Viral Moment — apply speed boost when active
    if (heroPassive.speedBoostActive) {
      // Temporary boost is handled per-frame — we just need to ensure moveSpeed reflects it
      // This is a simple multiplicative boost that's active during the timer
    }
    announcer.update(dt);
    achievementToast.update(dt);
    screenFlash.update(dt);

    // --- Ability visual effects ---
    // "Whatever" shield pulse — show a brief shield bubble around hero
    const whateverTier = heroAbilities.get('whatever') ?? 0;
    if (whateverTier > 0) {
      const shieldInterval = [8, 7, 6, 5][Math.min(whateverTier, 4) - 1] ?? 8;
      const shieldPhase = (gameLoop.elapsedTime % shieldInterval) / shieldInterval;
      if (shieldPhase < 0.15) {
        // Show shield bubble briefly at start of each cycle
        weaponVfx.auraPulse(hero.worldX, hero.worldY, 1.5);
      }
    }

    // TikTok Dance — periodic AoE damage burst
    const tiktokTier = heroAbilities.get('tiktok-dance') ?? 0;
    if (tiktokTier > 0) {
      const pulseInterval = [8, 6.5, 5.5, 5][Math.min(tiktokTier, 4) - 1] ?? 8;
      const pulseDmg = [30, 45, 65, 90][Math.min(tiktokTier, 4) - 1] ?? 30;
      const pulseRadius = 2.5;
      const pulsePhase = gameLoop.elapsedTime % pulseInterval;
      if (pulsePhase < dt * 2) {
        // Fire the pulse
        weaponVfx.auraPulse(hero.worldX, hero.worldY, pulseRadius);
        screenFlash.flash('#ff44ff', 0.15, 0.1);
        // Damage all enemies in range
        const results = spatialHash.query(
          hero.worldX, hero.worldY,
          { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: pulseRadius },
          CollisionLayer.ENEMY
        );
        for (const r of results) {
          const enemy = enemyById.get(r.entity.entityId);
          if (enemy && enemy.alive) {
            const killed = enemy.takeDamage(pulseDmg);
            spawnDamageNumber(pulseDmg, enemy.worldX, enemy.worldY, false);
            if (killed) killEnemy(enemy);
          }
        }
      }
    }

    // Stranger Danger — vulnerability aura ring visual
    const strangerTier = heroAbilities.get('stranger-danger') ?? 0;
    if (strangerTier > 0) {
      const sdRadius = [1.5, 2.0, 2.5, 3.0][Math.min(strangerTier, 4) - 1] ?? 1.5;
      weaponVfx.auraPulse(hero.worldX, hero.worldY, sdRadius, 0xff4444, 0.15);
    }

    // Side Income — auto-collect pulse (periodic vacuum)
    const sideIncomeTier = heroAbilities.get('side-income') ?? 0;
    if (sideIncomeTier > 0) {
      const collectRadius = [3, 4, 5.5, 7][Math.min(sideIncomeTier, 4) - 1] ?? 3;
      const collectInterval = [10, 8, 7, 5][Math.min(sideIncomeTier, 4) - 1] ?? 10;
      const collectPhase = gameLoop.elapsedTime % collectInterval;
      if (collectPhase < dt * 2) {
        // Vacuum all nearby drops
        pickupPool.forEach((p) => {
          const dx = p.worldX - hero.worldX;
          const dy = p.worldY - hero.worldY;
          if (dx * dx + dy * dy < collectRadius * collectRadius) {
            p.magnetActive = true; // Pull them in
          }
        });
        weaponVfx.auraPulse(hero.worldX, hero.worldY, collectRadius, 0xffdd44, 0.2);
      }
    }

    // Microwave Meal — periodic AoE burst (similar to TikTok Dance)
    const microwaveTier = heroAbilities.get('microwave-meal') ?? 0;
    if (microwaveTier > 0) {
      const mwInterval = [6, 5.5, 5, 4.5][Math.min(microwaveTier, 4) - 1] ?? 6;
      const mwDmg = [30, 45, 65, 90][Math.min(microwaveTier, 4) - 1] ?? 30;
      const mwRadius = [2.5, 3.0, 3.5, 4.0][Math.min(microwaveTier, 4) - 1] ?? 2.5;
      const mwPhase = gameLoop.elapsedTime % mwInterval;
      if (mwPhase < dt * 2) {
        weaponVfx.auraPulse(hero.worldX, hero.worldY, mwRadius, 0x88ccff, 0.3);
        const results = spatialHash.query(
          hero.worldX, hero.worldY,
          { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: mwRadius },
          CollisionLayer.ENEMY
        );
        for (const r of results) {
          const enemy = enemyById.get(r.entity.entityId);
          if (enemy && enemy.alive) {
            const killed = enemy.takeDamage(mwDmg);
            spawnDamageNumber(mwDmg, enemy.worldX, enemy.worldY, false);
            if (killed) killEnemy(enemy);
          }
        }
      }
    }

    // Minimap — with full-map markers for cops and donuts
    const enemyPositions: Array<{ worldX: number; worldY: number }> = [];
    enemyPool.forEach((e) => enemyPositions.push({ worldX: e.worldX, worldY: e.worldY }));

    const minimapMarkers: IMinimapMarker[] = [];
    for (const cop of cops) {
      minimapMarkers.push({ worldX: cop.worldX, worldY: cop.worldY, type: 'cop' });
    }
    pickupPool.forEach((p) => {
      if (p.pickupType === PickupType.DONUT) {
        minimapMarkers.push({ worldX: p.worldX, worldY: p.worldY, type: 'donut' });
      }
    });
    if (activeCapPoint && activeCapPoint.active) {
      minimapMarkers.push({ worldX: activeCapPoint.worldX, worldY: activeCapPoint.worldY, type: 'cap-point' });
    }

    minimap.update(hero.worldX, hero.worldY, enemyPositions, bounds, minimapMarkers);

    // Phone HUD: minimap + clock
    phoneHud.updateMinimap(hero.worldX, hero.worldY, enemyPositions, bounds, minimapMarkers);
    phoneHud.updateClock(gameLoop.elapsedTime);

    // --- Render cap point ground visual (sword-in-stone style) ---
    if (activeCapPoint && activeCapPoint.active) {
      const cpScreen = worldToScreen(activeCapPoint.worldX, activeCapPoint.worldY);
      const cpRadX = CAP_POINT_RADIUS * 32;
      const cpRadY = CAP_POINT_RADIUS * 16;
      const t = gameLoop.elapsedTime;
      const cpPulse = 1.0 + Math.sin(t * 2.5) * 0.06;
      const progress = activeCapPoint.captureProgress;
      const isCapturing = progress > 0;

      // --- Ground circle: unfilled outline → fills with golden glow as progress increases ---
      activeCapPoint.graphic.clear();
      activeCapPoint.graphic.position.set(cpScreen.x, cpScreen.y);

      // Background ring (always visible, dark)
      activeCapPoint.graphic.ellipse(0, 0, cpRadX * cpPulse, cpRadY * cpPulse);
      activeCapPoint.graphic.fill({ color: 0xffcc00, alpha: 0.05 + progress * 0.2 });
      activeCapPoint.graphic.ellipse(0, 0, cpRadX * cpPulse, cpRadY * cpPulse);
      activeCapPoint.graphic.stroke({ color: 0xffcc00, width: isCapturing ? 3 : 2, alpha: 0.4 + progress * 0.5 });

      // Fill ring — golden ellipse that grows from center as progress fills
      if (progress > 0) {
        const fillRadX = cpRadX * progress * cpPulse;
        const fillRadY = cpRadY * progress * cpPulse;
        activeCapPoint.graphic.ellipse(0, 0, fillRadX, fillRadY);
        activeCapPoint.graphic.fill({ color: 0xffdd00, alpha: 0.15 + progress * 0.25 });
      }

      // Inner glow ring (pulsing)
      const innerPulse = 0.4 + Math.sin(t * 4) * 0.1;
      activeCapPoint.graphic.ellipse(0, 0, cpRadX * 0.3, cpRadY * 0.3);
      activeCapPoint.graphic.fill({ color: 0xffee66, alpha: innerPulse });

      // Central "sword in stone" marker — vertical line + star
      // Sword blade (vertical line above center)
      activeCapPoint.graphic.moveTo(0, -28);
      activeCapPoint.graphic.lineTo(0, -6);
      activeCapPoint.graphic.stroke({ color: 0xeeddaa, width: 3, alpha: 0.9 });
      // Crossguard
      activeCapPoint.graphic.moveTo(-6, -8);
      activeCapPoint.graphic.lineTo(6, -8);
      activeCapPoint.graphic.stroke({ color: 0xffcc00, width: 2.5, alpha: 0.9 });
      // Pommel/stone base
      activeCapPoint.graphic.ellipse(0, -2, 8, 4);
      activeCapPoint.graphic.fill({ color: 0x665533, alpha: 0.8 });
      activeCapPoint.graphic.ellipse(0, -2, 8, 4);
      activeCapPoint.graphic.stroke({ color: 0x887744, width: 1.5, alpha: 0.7 });
      // Star on blade tip
      activeCapPoint.graphic.circle(0, -30, 3 + Math.sin(t * 5) * 1);
      activeCapPoint.graphic.fill({ color: 0xffff88, alpha: 0.8 });

      // Sparkle particles (floating upward around the point)
      for (let sp = 0; sp < 4; sp++) {
        const spAngle = t * 1.5 + sp * 1.57;
        const spDist = 12 + Math.sin(t * 2 + sp) * 6;
        const spY = -16 + Math.sin(t * 3 + sp * 2) * 10;
        const spX = Math.cos(spAngle) * spDist;
        const spAlpha = 0.3 + Math.sin(t * 4 + sp) * 0.2;
        activeCapPoint.graphic.circle(spX, spY, 1.5);
        activeCapPoint.graphic.fill({ color: 0xffee88, alpha: spAlpha });
      }

      activeCapPoint.graphic.zIndex = (activeCapPoint.worldY * MAP_WIDTH + activeCapPoint.worldX) * 1000 + 10;

      // Progress ring is no longer separate — it's integrated into the ground fill above
      activeCapPoint.progressRing.clear();
      activeCapPoint.progressRing.position.set(cpScreen.x, cpScreen.y);

      // Progress percentage text when capturing
      if (progress > 0.01) {
        const pctText = `${Math.floor(progress * 100)}%`;
        // Draw a simple filled bar above the point
        const barW = cpRadX * 1.2;
        const barH = 6;
        const barY = -42;
        // Background
        activeCapPoint.progressRing.rect(-barW / 2, barY, barW, barH);
        activeCapPoint.progressRing.fill({ color: 0x222222, alpha: 0.7 });
        // Fill
        activeCapPoint.progressRing.rect(-barW / 2, barY, barW * progress, barH);
        activeCapPoint.progressRing.fill({ color: 0xffdd00, alpha: 0.9 });
        // Border
        activeCapPoint.progressRing.rect(-barW / 2, barY, barW, barH);
        activeCapPoint.progressRing.stroke({ color: 0xffcc00, width: 1, alpha: 0.6 });
      }
      activeCapPoint.progressRing.zIndex = (activeCapPoint.worldY * MAP_WIDTH + activeCapPoint.worldX) * 1000 + 11;
    }

    debug.update({
      entityCount: enemyPool.activeCount + pickupPool.activeCount + obstacles.length + 1,
      collisionTimeMs,
      heroX: hero.worldX,
      heroY: hero.worldY,
      elapsedTime: gameLoop.elapsedTime,
      gameState: gameLoop.state,
    });
  });

  // --- Helper: kill enemy → spawn loot (type-specific) ---
  function killEnemy(enemy: EnemyEntity): void {
    const deathX = enemy.worldX;
    const deathY = enemy.worldY;
    const mobType = enemy.mobType;

    // Death VFX burst (bigger for bosses)
    const vfx = deathVfxPool.acquire();
    const mobColors: Record<string, number> = {
      BASIC: 0xcc4444, FAST: 0xcccc44, MEATY: 0x884422,
      RANGED: 0x8844cc, MINIBOSS: 0xff6600, BOSS: 0xff0000,
    };
    vfx.configure(deathX, deathY, mobColors[mobType] ?? 0xcc4444);
    entityLayer.container.addChild(vfx.displayContainer);

    // Remove enemy
    entityLayer.container.removeChild(enemy.displayContainer);
    enemyById.delete(enemy.entityId);
    enemyPool.release(enemy);
    killCount++;
    audio.play(SoundEvent.ENEMY_DEATH);
    killStreak.recordKill();
    heroPassive.recordKill();

    // First kill announcement
    if (!firstKillAnnounced) {
      firstKillAnnounced = true;
      announcer.trigger(AnnouncerEvent.FIRST_KILL);
    }

    // --- Drop logic by mob type ---

    if (mobType === MobType.BOSS) {
      // Boss: large gold only, auto-collected. Triggers WIN.
      console.log('[Game] BOSS DEFEATED!');
      screenFlash.flash('#ffffff', 0.5, 0.4);
      announcer.trigger(AnnouncerEvent.BOSS_DEFEATED);
      const bossDrops = rollBossLoot();
      for (const drop of bossDrops) {
        // Spawn gold that magnets instantly (spawn right at hero)
        spawnPickup(drop.type, drop.value, deathX, deathY);
      }
      // Trigger win after a short delay for the loot to collect
      setTimeout(() => {
        if (!gameOver) {
          gameOver = true;
          gameLoop.stop();
          showResults(RunOutcome.WIN);
        }
      }, 2500);
      return;
    }

    if (mobType === MobType.MINIBOSS) {
      // Miniboss: gold + food + DNA
      console.log('[Game] MINIBOSS DEFEATED!');
      screenFlash.flash('#ff8800', 0.4, 0.25);
      announcer.say('Miniboss down! Nice work.');
      const miniDrops = rollMinibossLoot();
      for (const drop of miniDrops) {
        spawnPickup(drop.type, drop.value, deathX, deathY);
      }
      camera.shake(ShakePreset.HEAVY);
      return;
    }

    // DNA always drops (tied to leveling)
    spawnPickup(PickupType.DNA_SMALL, enemy.xpValue, deathX, deathY);

    // Gold drops based on mob-type loot table (not every kill)
    const goldRoll = Math.random() * 100;
    switch (mobType) {
      case MobType.BASIC:
        // 5% chance: 10g, 1% chance: 50g
        if (goldRoll < 1) spawnPickup(PickupType.CASH_COIN, 50, deathX, deathY);
        else if (goldRoll < 6) spawnPickup(PickupType.CASH_COIN, 10, deathX, deathY);
        break;
      case MobType.FAST:
        // 8% chance: 10g, 2% chance: 50g
        if (goldRoll < 2) spawnPickup(PickupType.CASH_COIN, 50, deathX, deathY);
        else if (goldRoll < 10) spawnPickup(PickupType.CASH_COIN, 10, deathX, deathY);
        break;
      case MobType.MEATY:
        // 65% chance: 10g, 30% chance: 50g
        if (goldRoll < 30) spawnPickup(PickupType.CASH_COIN, 50, deathX, deathY);
        else if (goldRoll < 95) spawnPickup(PickupType.CASH_COIN, 10, deathX, deathY);
        break;
      case MobType.RANGED:
        // 20% chance: 10g, 5% chance: 50g
        if (goldRoll < 5) spawnPickup(PickupType.CASH_COIN, 50, deathX, deathY);
        else if (goldRoll < 25) spawnPickup(PickupType.CASH_COIN, 10, deathX, deathY);
        break;
      default:
        // Any other type: moderate drop
        if (goldRoll < 50) spawnPickup(PickupType.CASH_COIN, 10, deathX, deathY);
        break;
    }

    // === ON-KILL ABILITY EFFECTS ===

    // Grill Master: heal on kill
    const grillTier = heroAbilities.get('grill-master') ?? 0;
    if (grillTier > 0) {
      const heal = [4, 7, 11, 16][Math.min(grillTier, 4) - 1] ?? 4;
      hero.currentHP = Math.min(hero.maxHP, hero.currentHP + heal);
      spawnHealNumber(heal, hero.worldX, hero.worldY);
    }

    // Energy Rush: heal + speed burst on kill (refreshes, doesn't stack)
    const energyTier = heroAbilities.get('energy-rush') ?? 0;
    if (energyTier > 0) {
      const heal = [3, 5, 8, 12][Math.min(energyTier, 4) - 1] ?? 3;
      hero.currentHP = Math.min(hero.maxHP, hero.currentHP + heal);
      spawnHealNumber(heal, hero.worldX, hero.worldY);
      const boost = [0.4, 0.6, 0.8, 1.1][Math.min(energyTier, 4) - 1] ?? 0.4;
      // Refresh (take the larger boost, don't stack)
      onKillSpeedBoost = Math.max(onKillSpeedBoost, boost);
      onKillSpeedTimer = 2.0;
    }

    // Hustle Culture: speed burst on kill (refreshes, doesn't stack)
    const hustleTier = heroAbilities.get('hustle-culture') ?? 0;
    if (hustleTier > 0) {
      const boost = [1.0, 1.5, 2.0, 2.8][Math.min(hustleTier, 4) - 1] ?? 1.0;
      const dur = [2.0, 2.0, 2.5, 3.0][Math.min(hustleTier, 4) - 1] ?? 2.0;
      onKillSpeedBoost = Math.max(onKillSpeedBoost, boost);
      onKillSpeedTimer = Math.max(onKillSpeedTimer, dur);
    }

    // On Call: reduce all weapon cooldowns on kill
    const onCallTier = heroAbilities.get('on-call') ?? 0;
    if (onCallTier > 0) {
      const cdReduction = [0.15, 0.22, 0.30, 0.40][Math.min(onCallTier, 4) - 1] ?? 0.15;
      for (const w of weaponSystem.weapons) {
        (w as { cooldownTimer: number }).cooldownTimer -= cdReduction;
      }
    }

    // OK Boomer: chain lightning arcs to nearby enemies
    const okBoomerTier = heroAbilities.get('ok-boomer') ?? 0;
    if (okBoomerTier > 0) {
      const chainCount = [2, 3, 4, 5][Math.min(okBoomerTier, 4) - 1] ?? 2;
      const chainDmgMult = [0.4, 0.5, 0.6, 0.7][Math.min(okBoomerTier, 4) - 1] ?? 0.4;
      const chainRange = 3.0;
      // Find nearby enemies from the death position
      const chainTargets = spatialHash.query(
        deathX, deathY,
        { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: chainRange },
        CollisionLayer.ENEMY
      );
      let chainedCount = 0;
      let lastX = deathX;
      let lastY = deathY;
      for (const r of chainTargets) {
        if (chainedCount >= chainCount) break;
        const chainEnemy = enemyById.get(r.entity.entityId);
        if (chainEnemy && chainEnemy.alive) {
          const chainDmg = Math.floor(20 * chainDmgMult);
          const killed = chainEnemy.takeDamage(chainDmg);
          spawnDamageNumber(chainDmg, chainEnemy.worldX, chainEnemy.worldY, false);
          // Lightning arc visual (line flash from last position to enemy)
          weaponVfx.lightningArc(lastX, lastY, chainEnemy.worldX, chainEnemy.worldY);
          lastX = chainEnemy.worldX;
          lastY = chainEnemy.worldY;
          if (killed) killEnemy(chainEnemy);
          chainedCount++;
        }
      }
    }
  }

  // --- Helper: destroy breakable → roll loot table → spawn drops ---
  function destroyBreakable(brk: BreakableEntity): void {
    const x = brk.worldX;
    const y = brk.worldY;

    // Remove from scene
    entityLayer.container.removeChild(brk.displayContainer);
    brk.active = false;

    // Death VFX for breakable (brown burst)
    const vfx = deathVfxPool.acquire();
    vfx.configure(x, y, 0x8b6b3a);
    entityLayer.container.addChild(vfx.displayContainer);

    // Roll the loot table
    const drops = rollBreakableLoot();
    for (const drop of drops) {
      spawnPickup(drop.type, drop.value, x, y);
    }

    const totalGold = drops
      .filter((d) => d.type === PickupType.CASH_COIN)
      .reduce((sum, d) => sum + d.value, 0);
    audio.play(SoundEvent.BREAKABLE_DESTROY);
    console.log(`[Game] Destroyed ${brk.breakableType} → rolled ${drops.length} drops (${totalGold} gold)`);
  }

  // --- Helper: spawn damage number ---
  function spawnDamageNumber(value: number, worldX: number, worldY: number, isCrit: boolean, bossScale = false): void {
    if (value <= 0) return; // Don't show 0-damage numbers
    const num = dmgNumberPool.acquire();
    num.configure(value, worldX, worldY, isCrit, false, bossScale);
    worldContainer.addChild(num.displayContainer);
  }

  // --- Helper: spawn green heal number ---
  function spawnHealNumber(value: number, worldX: number, worldY: number): void {
    const num = dmgNumberPool.acquire();
    num.configure(value, worldX, worldY, false, true, false); // isHeal = true
    worldContainer.addChild(num.displayContainer);
  }

  // --- Helper: spawn a pickup ---
  function spawnPickup(type: PickupType, value: number, x: number, y: number): void {
    const pickup = pickupPool.acquire();
    const angle = Math.random() * TWO_PI;
    const speed = randomRange(BURST_MIN_SPEED, BURST_MAX_SPEED);
    pickup.configure(type, value, x, y, angle, speed);
    entityLayer.container.addChild(pickup.displayContainer);
  }

  // --- Helper: collect a pickup ---
  function collectPickup(pickup: PickupEntity): void {
    switch (pickup.pickupType) {
      case PickupType.DNA_SMALL:
        xpSystem.addXP(pickup.value);
        audio.play(SoundEvent.PICKUP_XP);
        break;
      case PickupType.CASH_COIN:
        cashEarned += pickup.value;
        audio.play(SoundEvent.PICKUP_COIN);
        break;
      case PickupType.FOOD_SMALL:
        hero.currentHP = Math.min(hero.maxHP, hero.currentHP + pickup.value);
        spawnHealNumber(pickup.value, hero.worldX, hero.worldY);
        audio.play(SoundEvent.PICKUP_FOOD);
        break;
      case PickupType.BOOSTER_SPEED:
        // Temporary speed boost for 8 seconds (uses tracked system, doesn't stack)
        onKillSpeedBoost = Math.max(onKillSpeedBoost, hero.moveSpeed * 0.5);
        onKillSpeedTimer = 8.0;
        announcer.say('Speed boost! Go go go!');
        break;
      case PickupType.BOOSTER_MAGNET: {
        // Magnet — instantly collect all DNA on screen
        announcer.say('Magnet activated! All XP collected!');
        screenFlash.flash('#4488ff', 0.2, 0.15);
        // Collect to array first to avoid modifying pool during iteration
        const dnaToCollect: PickupEntity[] = [];
        pickupPool.forEach((p) => {
          if (p.pickupType === PickupType.DNA_SMALL) dnaToCollect.push(p);
        });
        for (const p of dnaToCollect) {
          xpSystem.addXP(p.value);
          entityLayer.container.removeChild(p.displayContainer);
          pickupPool.release(p);
        }
        break;
      }
      case PickupType.BOOSTER_TRUFFLE: {
        // Truffle pig — instantly collect all gold on screen
        announcer.say('Truffle pig found all the gold!');
        screenFlash.flash('#ffcc00', 0.2, 0.15);
        const goldToCollect: PickupEntity[] = [];
        pickupPool.forEach((p) => {
          if (p.pickupType === PickupType.CASH_COIN) goldToCollect.push(p);
        });
        for (const p of goldToCollect) {
          cashEarned += p.value;
          entityLayer.container.removeChild(p.displayContainer);
          pickupPool.release(p);
        }
        break;
      }
      case PickupType.DONUT:
        heroDonutCount++;
        announcer.sayAs('cop', `Hey! That donut was mine! You now have ${heroDonutCount}. 🍩`);
        audio.play(SoundEvent.PICKUP_FOOD);
        break;
      case PickupType.BOOSTER_POISON:
        // Kill all regular enemies on screen, damage bosses
        announcer.say('POISON BOMB! Screen clear!');
        screenFlash.flash('#aa44ff', 0.4, 0.3);
        camera.shake(ShakePreset.MEDIUM);
        enemyPool.forEach((enemy) => {
          if (enemy.mobType === MobType.MINIBOSS || enemy.mobType === MobType.BOSS) {
            enemy.takeDamage(Math.floor(enemy.maxHP * 0.2)); // 20% HP damage to bosses
            spawnDamageNumber(Math.floor(enemy.maxHP * 0.2), enemy.worldX, enemy.worldY, true, true);
          } else {
            killEnemy(enemy);
          }
        });
        break;
    }
    entityLayer.container.removeChild(pickup.displayContainer);
    pickupPool.release(pickup);
  }

  // Performance handler
  gameLoop.onPerformanceDegraded = () => {
    console.warn('[Game] Performance degraded');
  };

  // Resize
  window.addEventListener('resize', () => {
    app.renderer.resize(window.innerWidth, window.innerHeight);
    camera.setScreenSize(window.innerWidth, window.innerHeight);
    atmosphere.setScreenSize(window.innerWidth, window.innerHeight);
  });

  // --- Debug panel buttons ---
  function debugSpawnEnemy(mobType: MobType): void {
    const mobConfig = MOB_CONFIGS[mobType];
    if (!mobConfig) return;
    // Spawn at viewport edge, facing hero
    const angle = Math.random() * TWO_PI;
    const dist = 8; // Close enough to reach hero quickly
    const sx = hero.worldX + Math.cos(angle) * dist;
    const sy = hero.worldY + Math.sin(angle) * dist;
    const scaleMult = 1.0 + (gameLoop.currentMinute - 1) * 0.107;

    const enemy = enemyPool.acquire();
    enemy.configure(mobType, mobConfig, sx, sy, scaleMult);
    entityLayer.container.addChild(enemy.displayContainer);
    enemyById.set(enemy.entityId, enemy);
    console.log(`[Debug] Spawned ${mobType} at (${sx.toFixed(1)}, ${sy.toFixed(1)})`);
  }

  // --- Audio ---
  debugPanel.addToggle('Mute', 'rgba(180,0,0,0.8)', 'rgba(80,80,80,0.8)', (muted) => {
    audio.enabled = !muted;
    console.log(`[Debug] Audio ${muted ? 'muted' : 'unmuted'}`);
  });
  debugPanel.addSeparator();

  // --- Spawns ---
  debugPanel.addButton('⚔ Miniboss', 'rgba(200,100,0,0.8)', () => {
    debugSpawnEnemy(MobType.MINIBOSS);
  });
  debugPanel.addButton('💀 Boss', 'rgba(200,0,0,0.8)', () => {
    debugSpawnEnemy(MobType.BOSS);
  });
  debugPanel.addButton('+10 Enemies', 'rgba(150,50,50,0.8)', () => {
    for (let i = 0; i < 10; i++) debugSpawnEnemy(MobType.BASIC);
  });
  debugPanel.addSeparator();

  // --- Progression ---
  debugPanel.addButton('+1 Level', 'rgba(0,100,200,0.8)', () => {
    xpSystem.addXP(xpSystem.xpToNextLevel);
  });
  debugPanel.addButton('All T4', 'rgba(150,0,150,0.8)', () => {
    for (const w of weaponSystem.weapons) {
      while (w.tier < 4) weaponSystem.upgradeWeapon(w.weaponId);
    }
    for (const [id] of heroAbilities) {
      heroAbilities.set(id, 4);
      applyAbilityEffect(id, 4);
    }
    console.log('[Debug] All weapons/abilities set to T4');
  });
  debugPanel.addButton('★ Evolve All', 'rgba(200,180,0,0.8)', () => {
    // First: max all weapons and abilities to T4
    for (const w of weaponSystem.weapons) {
      while (w.tier < 4) weaponSystem.upgradeWeapon(w.weaponId);
    }
    for (const [id] of heroAbilities) {
      heroAbilities.set(id, 4);
      applyAbilityEffect(id, 4);
    }
    // Then: trigger all available evolutions immediately
    const weaponTiers = Object.fromEntries(
      weaponSystem.weapons.map((w) => [w.weaponId, w.tier])
    );
    const abilityTiers = Object.fromEntries(heroAbilities);
    const evolvedWeapons = new Set(
      weaponSystem.weapons.filter((w) => w.evolved).map((w) => w.weaponId)
    );
    const evos = getAvailableEvolutions(weaponTiers, abilityTiers, evolvedWeapons);
    for (const evo of evos) {
      const weapon = weaponSystem.weapons.find((w) => w.weaponId === evo.weaponId);
      if (weapon) {
        (weapon as IWeaponSlot).baseDamage = evo.baseDamage;
        (weapon as IWeaponSlot).baseCooldown = evo.baseCooldown;
        (weapon as IWeaponSlot).evolved = true;
        (weapon as IWeaponSlot).evolutionId = evo.id;
        console.log(`[Debug] EVOLVED: ${evo.name} (${evo.weaponId} + ${evo.abilityId})`);
      }
    }
    screenFlash.evolution();
    camera.shake(ShakePreset.HEAVY);
    audio.play(SoundEvent.EVOLUTION);
    console.log(`[Debug] Evolved ${evos.length} weapons`);
  });
  debugPanel.addButton('+1000 Gold', 'rgba(180,150,0,0.8)', () => {
    cashEarned += 1000;
  });
  debugPanel.addSeparator();

  // --- Hero ---
  debugPanel.addButton('Full HP', 'rgba(0,150,0,0.8)', () => {
    hero.currentHP = hero.maxHP;
  });
  debugPanel.addButton('God Mode', 'rgba(200,200,0,0.8)', () => {
    hero.maxHP = 99999;
    hero.currentHP = 99999;
    hero.armor = 999;
    console.log('[Debug] God mode enabled');
  });
  debugPanel.addSeparator();

  // --- Time ---
  debugPanel.addButton('Skip to Min 5', 'rgba(100,100,100,0.8)', () => {
    while (gameLoop.elapsedTime < 300) {
      (gameLoop as unknown as { _elapsedTime: number })._elapsedTime += 60;
    }
    console.log('[Debug] Skipped to minute 5');
  });
  debugPanel.addButton('+5 Rerolls', 'rgba(80,80,150,0.8)', () => {
    rerollCharges += 5;
    choiceMatrixUI.rerollCharges = rerollCharges;
    console.log(`[Debug] Reroll charges: ${rerollCharges}`);
  });
  debugPanel.addSeparator();
  debugPanel.addButton('🥾 Speed', 'rgba(0,150,0,0.8)', () => {
    spawnPickup(PickupType.BOOSTER_SPEED, 1, hero.worldX + 1, hero.worldY);
  });
  debugPanel.addButton('🧲 Magnet', 'rgba(150,0,150,0.8)', () => {
    spawnPickup(PickupType.BOOSTER_MAGNET, 1, hero.worldX + 1, hero.worldY);
  });
  debugPanel.addButton('🐷 Pig', 'rgba(180,120,80,0.8)', () => {
    spawnPickup(PickupType.BOOSTER_TRUFFLE, 1, hero.worldX + 1, hero.worldY);
  });
  debugPanel.addButton('☠ Poison', 'rgba(120,40,180,0.8)', () => {
    spawnPickup(PickupType.BOOSTER_POISON, 1, hero.worldX + 1, hero.worldY);
  });

  // --- Start ---
  // Game loop is NOT started here — it starts when the player clicks PLAY
  // in startRunCallback(). This prevents phantom audio and updates while
  // the main menu is showing.

  console.log(
    `[Game] Generational Wealth — Ready\n` +
    `[Game] WASD move, Escape pause, Backtick debug+panel`
  );
}

bootstrap().catch((error: unknown) => {
  console.error('[Game] Failed to initialize:', error);
});
