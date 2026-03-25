# Template Branch Plan — Vanilla Bullet Heaven

## When to Branch

**Now is a good time.** The core systems are theme-agnostic:

- Game loop, rendering, collision, input, camera — pure engine
- Object pooling, spatial hash, depth sorting — generic
- Choice Matrix logic, evolution system — parameterized
- Wave spawner, damage system — data-driven
- Save system, meta progression — configurable
- HUD, menus, announcer — skinnable

The generational wealth theme lives in:
- Weapon/ability names and descriptions
- Announcer personality and lines
- Level visual configs and tile colors
- Hero definitions (names, stats, passives)
- Meta upgrade theming (Cosmetic Surgery, etc.)
- Loot table flavor (breakable types)

## How to Branch

### Step 1: Create the template branch
```bash
git checkout -b template/vanilla-bullet-heaven
```

### Step 2: Strip theme-specific content
Replace with generic placeholders:
- Weapons: "Weapon A" through "Weapon P" (keep archetypes + stats)
- Abilities: "Ability 1" through "Ability 32" (keep effect types)
- Heroes: "Hero 1-4" with generic color palettes
- Announcer: Generic commentator lines
- Level: "Level 1-4" with configurable tile palettes
- Meta upgrades: Generic stat names

### Step 3: Create a theme config file
All theme-specific content in one JSON/TS file:
```typescript
interface IGameTheme {
  title: string;
  heroes: IHeroDef[];
  weapons: IWeaponDef[];
  abilities: IAbilityDef[];
  levels: ILevelConfig[];
  announcer: IAnnouncerConfig;
  metaUpgrades: IMetaUpgrade[];
  breakableTypes: IBreakableConfig[];
  goldName: string; // "Gold" / "Coins" / "Credits"
}
```

### Step 4: Theme loader
```typescript
const theme = loadTheme('generational-wealth');
// or
const theme = loadTheme('space-survivors');
// or
const theme = loadTheme('fantasy-dungeon');
```

## What Transfers (Engine Layer)
- PixiJS 8 renderer with isometric projection
- 6 weapon archetypes (aura, projectile, melee front, melee sides, orbital, random spray)
- Object pool system for entities
- Spatial hash collision
- Wave spawner with minute-based difficulty curve
- Choice Matrix with weighted selection + evolution system
- Damage formula chain
- XP/level system
- HUD framework (HP, XP, timer, weapon/ability slots)
- Main menu with hero/level select
- Pause menu + settings
- Save system (localStorage)
- Meta progression shop framework
- Announcer system (typewriter text, event triggers, idle taunts)
- Audio system (procedural tones — ready for real assets)
- Debug panel
- Boomerang projectile behavior
- Boss attack patterns (charge, spread shot, telegraph)
- Breakable environment objects
- Booster pickup system
- Screen flash + camera shake juice

## What Gets Themed (Content Layer)
- All names, descriptions, icons
- Color palettes
- Tile configurations
- Announcer personality + lines
- Level layouts
- Character visuals
- Difficulty tuning values

## Estimated Effort to Re-Theme
With the template branch, creating a new bullet heaven game with a different theme:
- **2-4 hours**: Basic re-skin (rename weapons, change colors, new announcer lines)
- **1-2 days**: Full re-theme (new hero designs, unique level layouts, custom breakables)
- **3-5 days**: Deep customization (new weapon archetypes, unique boss mechanics, custom level mechanics)
