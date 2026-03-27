# RaidBall Systems Index

> **Last Updated**: 2026-03-26

## Overview

Index of all RaidBall game systems, their implementation status, and source file locations.

## Systems

| System | Status | Source File(s) | Notes |
|--------|--------|----------------|-------|
| SceneManager | Complete | `src/core/scene-manager.ts` | 7 scenes implemented, full navigation flow |
| RaidEngine | Complete | `src/gameplay/raid-engine.ts` | Pure TS simulation engine, processes scoring events |
| LoadoutSystem | Complete | `src/gameplay/loadout-system.ts` | 20-point budget, slot caps, validation |
| WaveGenerator | Complete | `src/gameplay/wave-generator.ts` | Generates raid waves from NFL data |
| NflEventGenerator | Complete | `src/gameplay/nfl-event-generator.ts` | Converts NFL play data to raid events |
| SimRaiders | Complete | `src/gameplay/sim-raiders.ts` | Simulated raider behavior during raid |
| HeroRoster | Complete | `src/data/hero-roster.ts` | Hero definitions and stat blocks |
| RaidDefinitions | Complete | `src/data/raid-definitions.ts` | Raid configuration and parameters |
| NflData Weeks 1-4 | Complete | `src/data/nfl-*` | 4 weeks of NFL game data populated |
| HeroProgression | Complete | `src/data/hero-progression.ts` | XP, leveling, stat growth, localStorage persistence |
| Wallet/Gold | Complete | `src/data/wallet.ts`, `src/data/gold.ts` | Currency tracking and transactions |
| QuestPool | Partial | `src/data/quest-pool.ts` | Quest definitions exist; evaluation deferred to Phase 5 |
| PropBets | Partial | `src/data/prop-bet.ts` | Prop bet definitions exist; resolution not yet wired into RaidEngine |
| Audio | Not Started | -- | Howler.js declared in dependencies, zero implementation |
| HeroShop Purchase | Stub | `src/scenes/hero-shop-scene.ts` | Scene renders but purchase flow shows "Coming Soon" |
| Unit Tests | Not Started | `tests/` | Test directory empty, 0% coverage |

## Infrastructure (Reusable from Foundation Layer)

| System | Status | Design Doc |
|--------|--------|------------|
| Game Loop / Ticker | Designed | `design/gdd/game-loop-ticker.md` |
| Config Loader | Designed | `design/gdd/config-loader.md` |
| Scene Manager | Designed | `design/gdd/scene-manager.md` |

## Phase Map

| Phase | Systems | Status |
|-------|---------|--------|
| Phase 1: Scaffold | SceneManager, all scenes | Complete |
| Phase 2: Data Layer | HeroRoster, RaidDefinitions, NflData, HeroProgression, Wallet | Complete |
| Phase 3: Core Engine | RaidEngine, WaveGenerator, NflEventGenerator, SimRaiders | Complete |
| Phase 4: Loadout | LoadoutSystem | Complete |
| Phase 5: Quests/Props | QuestPool evaluation, PropBet resolution | Partial -- wiring deferred |
| Phase 6: Polish | Audio, VFX, Hero Shop purchase | Not Started |
