# Milestone 1: MVP Playable

> **Target**: Core loop functional end-to-end
> **Hero**: Earl (Boomer) only
> **Level**: Boomer — "The Neighborhood" only
> **Definition**: Player can move Earl, weapons auto-fire, enemies spawn and die,
>   DNA drops and collects, XP levels up, Choice Matrix appears, 15-minute timer
>   runs, boss spawns, win/lose state reached.

## Success Criteria

- [ ] Hero moves on isometric grid with smooth camera follow
- [ ] At least 3 weapons functional (Vinyl Hum + 2 others)
- [ ] Basic, Fast, and Meaty enemies spawn and pursue hero
- [ ] Spatial hash handles 80+ concurrent entities at 60fps
- [ ] DNA/cash drops and collects with magnet behavior
- [ ] XP bar fills, level-up triggers Choice Matrix
- [ ] Choice Matrix presents 3 options, selection applies
- [ ] 15-minute timer runs, boss spawns at minute 15
- [ ] Win (boss killed) and Lose (hero dies) both reach results screen
- [ ] All values loaded from JSON config (no hardcoded gameplay values)

## Sprints

| Sprint | Focus | Goal |
|--------|-------|------|
| Sprint 1 | Project scaffold + Foundation + Core | Hero moving on tiles, camera following, 2000-sprite benchmark |
| Sprint 2 | Gameplay systems | Weapons firing, enemies spawning, combat loop |
| Sprint 3 | Progression + UI | Choice Matrix, HUD, XP, win/lose flow |
