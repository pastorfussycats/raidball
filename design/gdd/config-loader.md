# Config Loader

> **Status**: In Design
> **Priority**: MVP | **Layer**: Foundation
> **Last Updated**: 2026-03-23
> **File**: `src/core/config-loader.ts`

## Overview

The Config Loader reads all gameplay balance values from JSON files in `public/data/`
at startup and provides typed, validated access to every system. No gameplay value
is hardcoded — all damage numbers, spawn rates, XP curves, costs, and tuning knobs
live in config. This enables balance iteration without code changes and makes the
balance bible (`balance-system.md`) directly implementable as JSON.

## Player Fantasy

Invisible infrastructure. The player benefits indirectly: the game is well-balanced
because designers can tweak values in JSON and see results immediately via Vite HMR
during development.

## Detailed Design

### Core Rules

1. All config files live in `public/data/` and are loaded via `fetch()` at startup.
2. Every config file has a corresponding TypeScript interface defining its shape.
3. Config is loaded ONCE at startup, before any game system initializes.
4. Config values are **read-only** during gameplay. No system modifies config at
   runtime (meta upgrades modify hero state, not config values).
5. In development mode, config supports **hot reload** via Vite HMR — changing a
   JSON file reloads it without restarting the game.

### Config File Manifest

| File | Purpose | Source Document |
|------|---------|-----------------|
| `heroes.json` | Hero base stats (HP, speed, armor, etc.) | balance-system.md Section 1.2 |
| `weapons.json` | All 16 weapons: base damage, cooldowns, tier scaling, archetype behavior | balance-system.md Section 5.1, weapons.md |
| `abilities.json` | All 24 abilities: T1-T4 values, effect types, evolution pairings | balance-system.md Section 2 |
| `mobs.json` | 6 mob types: base HP, speed, damage, XP, cash, behavior params | balance-system.md Section 3.1 |
| `waves.json` | Minute-by-minute spawn schedule, composition, sub-wave structure | balance-system.md Section 4 |
| `scaling.json` | Mob scaling formula parameters (phase rates, breakpoints) | balance-system.md Section 3.2 |
| `meta-upgrades.json` | Upgrade costs, effects per level, max levels | balance-system.md Section 1.3 |
| `breakable-loot.json` | Breakable loot table weights, heal values | level-environments.md |
| `evolution-pairs.json` | 16 weapon+ability pairings and evolution names | weapons.md evolution table |
| `choice-matrix.json` | Weighting logic params, luck formula constants | balance-system.md Section 5.5 |
| `collectibles.json` | Collectible items per generation, spawn rules | TBD |
| `announcer-lines.json` | All host lines by event type, per generation | announcer-hosts.md |
| `ui-config.json` | HUD layout, typewriter speed, minimap params | Various |

### Loading Sequence

```
1. fetch() all JSON files in parallel (Promise.all)
2. Parse each JSON response
3. Validate each against its TypeScript interface (runtime type check)
4. If validation fails: log error with file name and field, use fallback defaults
5. Freeze all config objects (Object.freeze, deep) to prevent mutation
6. Store in ConfigStore — a typed registry keyed by config name
7. Signal "config ready" event
8. Systems initialize (they read from ConfigStore)
```

### ConfigStore API

```typescript
interface IConfigStore {
    get<T>(key: ConfigKey): Readonly<T>;
    isLoaded(): boolean;
    onReady(callback: () => void): void;

    // Dev only
    reload(key: ConfigKey): Promise<void>;
    onReload(key: ConfigKey, callback: () => void): void;
}
```

Systems access config via dependency injection:
```typescript
class WeaponSystem {
    constructor(private config: IConfigStore) {
        const weapons = config.get<WeaponConfig[]>('weapons');
    }
}
```

### Hot Reload (Development Only)

In dev mode (Vite `import.meta.env.DEV`):
- Vite HMR watches `public/data/*.json`
- On file change, the Config Loader re-fetches and re-validates the changed file
- Systems that registered via `onReload()` are notified
- Systems re-read their config values
- Game continues without restart — balance changes apply immediately

In production builds, hot reload code is tree-shaken out.

### Validation Rules

Each config file has a validator function that checks:
- Required fields present
- Numeric values within expected ranges (e.g., HP > 0, speed > 0)
- Array lengths match expected counts (e.g., 16 weapons, 24 abilities)
- Cross-references valid (e.g., evolution pair weapon IDs exist in weapons array)
- Enum values are valid members

Failed validation logs specific errors:
```
[ConfigLoader] weapons.json: weapon[3].baseDamage must be > 0, got -5
[ConfigLoader] weapons.json: using fallback for weapon[3]
```

### States and Transitions

| State | Description |
|-------|-------------|
| **UNLOADED** | Initial state. No config available. |
| **LOADING** | fetch() in progress. |
| **LOADED** | All configs parsed, validated, frozen. Systems can initialize. |
| **ERROR** | One or more configs failed to load. Fallback defaults applied. Game continues with warnings. |

### Interactions with Other Systems

| System | Direction | Interface |
|--------|-----------|-----------|
| **All gameplay systems** | Outbound | Read-only access via `config.get<T>(key)` |
| **Scene Manager** | Inbound | Waits for LOADED state before initializing game scene |
| **Game Loop** | None | Config does not update per-frame. Read once at init. |
| **Vite HMR** | Inbound (dev) | Triggers reload on file change |

## Formulas

### Load Time Estimate

```
loadTime = max(fetchTime_per_file) + parseTime
```

With 13 small JSON files (~5-50KB each), total payload ~200KB:
- Local dev: < 50ms (Vite serves from disk)
- Production (CDN): < 200ms (single round trip, gzipped)
- Slow connection: < 1s (within the 3-second load budget)

All files load in parallel. Total time = slowest single file, not sum.

## Edge Cases

**Network failure (production):** If a config file fails to fetch (404, timeout),
the loader uses hardcoded fallback defaults embedded in the TypeScript interfaces.
The game runs but with potentially stale balance values. A visible "OFFLINE MODE"
indicator appears in dev builds.

**Malformed JSON:** Parse errors caught per-file. The broken file uses fallback
defaults. Other files load normally. Dev warning logged.

**Config read before load:** If a system attempts `config.get()` before LOADED
state, throw an error. This is a programming bug — all systems must wait for
config ready. The dependency injection order prevents this in practice.

**Empty config file:** Treated as validation failure. Fallback defaults applied.

**Hot reload race condition:** If a reload triggers while systems are mid-update,
the new values take effect on the NEXT frame. Config is double-buffered during
reload: old values remain readable until the new values are fully validated and
frozen.

**Config versioning:** Each config file has an optional `version` field. If the
saved game's config version doesn't match the current config version, the meta
progression system handles migration (documented in Save System GDD).

## Dependencies

### Upstream

None. This is Foundation. (Uses browser `fetch()` API and Vite, which are platform.)

### Downstream

Every system in the game depends on Config Loader. It is the most-depended-on
Foundation system.

## Tuning Knobs

| Parameter | Default | Safe Range | Effect |
|-----------|---------|------------|--------|
| `FETCH_TIMEOUT` | 5000ms | 2000 - 10000ms | How long to wait for each config file before fallback |
| `ENABLE_HOT_RELOAD` | `import.meta.env.DEV` | true/false | Only enable in dev. Tree-shaken in prod. |
| `VALIDATION_STRICT` | true (dev), false (prod) | true/false | Strict: throw on validation failure. Lenient: warn and use fallback. |

## Acceptance Criteria

- [ ] All 13 config files load successfully at startup
- [ ] Config is available before any gameplay system initializes
- [ ] Config objects are deeply frozen (Object.freeze) — mutation throws in strict mode
- [ ] Validation catches: missing fields, wrong types, out-of-range values
- [ ] Validation failures use fallback defaults, not crash
- [ ] Hot reload in dev: changing weapons.json updates weapon damage without restart
- [ ] Production build does not include hot reload code (tree-shaken)
- [ ] Total config load time < 200ms on broadband
- [ ] Cross-reference validation: evolution pair IDs match weapon and ability IDs
- [ ] `config.get()` before load throws clear error message
- [ ] All balance-system.md values are represented in config files (no hardcoded gameplay values)
