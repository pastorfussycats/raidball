# Milestone 1: MVP Raid Loop Playable

> **Status**: In Progress (Largely Complete)
> **Created**: 2026-03-26
> **Target**: Sprint 2 close

## Goal

Full player flow from main menu -> choose raid -> choose hero -> build loadout -> watch raid simulation -> view results. All core scenes functional with geometric placeholder art.

## Status (2026-03-26)

Core loop is **COMPLETE**. All 7 scenes implemented. RaidEngine (pure TS) running. 4 weeks of NFL data populated.

## Remaining Work

- [ ] Unit tests for core systems (raid-engine, loadout-system, wave-generator, nfl-event-generator) -- 0% coverage currently, target 80% on core
- [ ] Architecture ADRs for NFL data pipeline and scene/engine separation
- [ ] Quest/prop bet evaluation wired into RaidEngine (currently deferred, Phase 5)
- [ ] Hero Shop purchase flow (currently shows "Coming Soon")
- [ ] Audio -- Howler.js declared but zero audio implemented

## Success Criteria

All must pass before milestone closes:

- [ ] Player can complete a full raid loop start to finish without errors
- [ ] RaidEngine correctly processes scoring events and updates boss HP
- [ ] Loadout system enforces 20-point budget (slot caps, validation)
- [ ] Results screen shows correct XP, gold, rank
- [ ] Hero progression persists across raids (localStorage)
- [ ] Build succeeds (`npm run build`) with zero TypeScript errors
