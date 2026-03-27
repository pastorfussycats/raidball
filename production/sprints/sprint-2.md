# Sprint 2 -- 2026-03-26 to 2026-04-09

## Sprint Goal

Close milestone gaps, add tests, wire audio basics, polish the raid arena visual experience.

## Context

Sprint 1 (archived as gw-sprint-1) covered the GW project. For RaidBall, Sprint 1 is considered done: scaffold, data layer, and all core scenes are built. Sprint 2 is the first formal RaidBall sprint.

## Tasks

### Must Have (Critical Path)

| ID | Task | Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------|-----------|--------------|---------------------|
| S2-01 | Unit tests: raid-engine.ts (damage calc, wave progression, boss phases) | gameplay-programmer | 2 | None | 80%+ coverage on raid-engine.ts, all tests pass |
| S2-02 | Unit tests: loadout-system.ts (budget enforcement, slot caps, validation) | gameplay-programmer | 1.5 | None | 80%+ coverage on loadout-system.ts, all tests pass |
| S2-03 | Unit tests: nfl-event-generator.ts (event conversion, timing) | gameplay-programmer | 1.5 | None | 80%+ coverage on nfl-event-generator.ts, all tests pass |
| S2-04 | Quest/prop bet evaluation in RaidEngine -- wire PropBet resolution to damage/XP | gameplay-programmer | 3 | S2-01 | PropBets resolve during raid sim, correct XP/gold awarded |

### Should Have

| ID | Task | Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------|-----------|--------------|---------------------|
| S2-05 | Hero Shop purchase flow -- spend gold, unlock hero, persist to localStorage | ui-programmer | 2 | None | Player can buy hero, gold deducted, hero appears in roster |
| S2-06 | Audio: wire Howler.js -- hit sounds, quest complete chime, boss defeat fanfare | audio-designer | 2 | None | At least 3 sound effects play at correct moments |
| S2-07 | Raid arena polish: mob zone attack flash VFX, boss row attack flash | vfx-artist | 1.5 | None | Visual feedback on mob/boss attacks visible in raid arena |

### Nice to Have

| ID | Task | Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------|-----------|--------------|---------------------|
| S2-08 | ADR-002: NFL data pipeline architecture decision record | technical-director | 1 | None | ADR written to docs/architecture/ |
| S2-09 | ADR-003: Scene/Engine separation pattern | technical-director | 1 | None | ADR written to docs/architecture/ |

## Capacity

- Total days: 14 (2-week sprint)
- Buffer (20%): 2.8 days reserved for unplanned work
- Available: 11.2 days
- Total estimated: 15.5 days across multiple owners (parallelizable)

## Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| PropBet evaluation scope creep (S2-04) | Medium | High -- could delay milestone close | Time-box to 3 days; defer edge cases to Sprint 3 |
| Audio asset availability | Low | Medium -- blocks S2-06 | Use placeholder sounds; swap in final assets later |
| Test infrastructure setup time | Low | Medium -- could slow S2-01 through S2-03 | Vitest already in package.json; setup should be minimal |

## Definition of Done for this Sprint

- [ ] All Must Have tasks completed
- [ ] All tasks pass acceptance criteria
- [ ] No runtime errors in full raid loop
- [ ] Build succeeds (`npm run build`) with zero errors
- [ ] Code reviewed and merged
