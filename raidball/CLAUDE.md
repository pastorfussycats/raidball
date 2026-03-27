# CLAUDE.md — RaidBall Prototype

## Project Identity

**Product:** RaidBall  
**Studio:** illi.gg  
**Founder:** Josh Smillie  
**Stage:** Pre-seed prototype — proof of concept for investor demos  
**Tagline:** "We are not a sportsbook with gamification. We are a game studio building the esport of betting."

---

## What This Prototype Must Prove

This is NOT a full game build. It is a **demo loop** that proves three things to an investor in under 5 minutes:

1. The core loop is fun and understandable immediately
2. Sports data naturally drives RPG progression
3. The experience feels like a game, not a sportsbook

Every build decision should serve these three goals. Do not over-engineer. Do not add features not in this document. Ship the loop first.

---

## Tech Stack

- **Platform:** Web browser (HTML5 / JavaScript / CSS)
- **Renderer:** Phaser 3 (game scenes) + HTML/CSS (UI overlays, menus, HUD)
- **Data:** Fully simulated — NO real API calls. All game data is hardcoded JSON.
- **No backend required** for prototype. All state is client-side.
- **Target:** Runs in Chrome/Safari, desktop resolution 1280x720 minimum

---

## Core Concept Summary

RaidBall is a live-service app that layers RPG progression on top of Daily Fantasy Sports mechanics.

Each real-world sports game spawns a **Raid** — a visual MMO-style battle event.

Before the Raid starts, the player builds a **Loadout**:
- Selects a **Hero** (their RPG character class)
- Equips **Weapons** (real DFS players from the matchup, e.g. a QB, WR, RB)
- Selects **Quests** (prop bets, e.g. "Chase scores a TD", "Game goes OVER 47")

Each Weapon and Quest costs **Raid Points**. The player has a fixed budget (20 points per Raid).

When the game runs, real scoring events (in production: live API; in prototype: simulated data) fire and deal damage to the Boss on the Raid stage. Better player picks = more damage = better chance to defeat the Boss and earn a top-ranked payout.

Even if you don't win the pot: **everyone earns XP and has a chance at gear drops.** This is the key retention mechanic that separates RaidBall from a sportsbook.

---

## Prototype Scope — What We Are Building

### The Three Screens

**Screen 1: Raid Lobby**  
Pre-game loadout selection. Player sees the available Raid, selects Hero + Weapons + Quests within point budget. Has a "Enter Raid" confirm button.

**Screen 2: Live Raid View**  
The battle screen. Animated Raid arena. Boss is displayed center. Player's Hero is displayed. Scoring events fire as timed animations — each hit visually damages the Boss. A live feed sidebar shows "scoring events" as they happen (e.g. "J. Chase — 6pts — CRITICAL HIT!"). Boss HP bar depletes. Other simulated Raiders are shown as competing entries.

**Screen 3: Results Screen**  
End of Raid summary. Shows: Boss defeated or survived, player rank among Raiders, XP earned, any gear dropped, pot payout if applicable (simulated). Clear "Play Again" or "Return to Lobby" CTA.

### Demo Mode (Week 1 Showcase)

A separate mode accessible from the main menu called **"Week 1 Demo"**.

This is a guided interactive showcase using real NFL Week 1 historical data (to be provided as JSON). It walks the user through:

1. **The Matchup Display** — Shows a real Week 1 game (e.g. Chiefs vs Lions, Sept 2024). Displays the available players and their actual Week 1 stats as final results.
2. **"What If" Loadout Builder** — Player picks their Weapons and Quests from the real roster, not knowing outcomes yet. UI is identical to the live Lobby screen.
3. **The Replay** — Simulates the Raid using the actual Week 1 scoring timeline. Events fire in sequence. If the player picked Patrick Mahomes and he threw 3 TDs, the Boss gets wrecked. If they picked a player who had 2 yards, the damage barely registers.
4. **The Lesson** — End screen shows: "You picked well / Here's what happened to players who picked wrong" with a visual comparison of two example loadouts — one that demolished the Boss, one that wiped.

**Purpose of Demo Mode:** This is the investor demo tool. It teaches the loop using real familiar names and real outcomes. It makes the concept immediately tangible. It also shows the scouting and prediction skill element — this isn't just luck, good picks matter.

---

## Game Systems

### Heroes

Heroes are the player's RPG class. Each class has different base stats that affect how Weapon/Quest damage is amplified.

For the prototype, implement **4 Hero classes only:**

| Hero | Type | Slots | Points Cost | Special |
|------|------|-------|-------------|---------|
| Warrior | Melee | 4 | 15 | +10% damage from RB weapons |
| Mage | Range | 2 | 19 | +15% damage from QB weapons |
| Cleric | Range | 2 | 20 | Heal effect — survives one missed Quest |
| Rogue | Melee | 3 | 17 | Every 3rd scoring event crits (x2 damage) |

Hero is chosen first. Remaining points = 20 minus Hero cost. Remaining points are spent on Weapons and Quests.

Hero levels up from XP earned across Raids. For prototype: display current level + XP bar. Level cap is 10 in prototype. No gameplay difference between levels in v1 — visual only, proves the progression hook.

### Weapons (DFS Players)

Weapons are real NFL players available in the matchup. Each player has a Raid Point cost based on their expected output.

Each Weapon has:
- **Point Cost** (1–6 Raid Points)
- **Position** (QB, RB, WR, TE, K)
- **Scoring Events** — each stat type triggers a different damage type in the Raid:
  - Passing TD = 6 damage
  - Rushing TD = 6 damage
  - Receiving TD = 6 damage
  - 100+ Rushing Yards = 3 damage bonus
  - 100+ Receiving Yards = 3 damage bonus
  - Field Goal = 2 damage
  - Each 25 Passing Yards = 1 damage
  - Each 10 Rushing/Receiving Yards = 1 damage
  - Turnover (INT/Fumble) = -4 damage (CURSE — visual effect)

### Quests (Prop Bets)

Quests are specific outcome bets that trigger bonus events during the Raid.

Each Quest has:
- **Point Cost** (1–4 Raid Points)  
- **Condition** (e.g. "Chase scores 1+ TD")
- **Reward:** Bonus damage burst + XP bonus if hit
- **Failure:** No penalty to Boss damage, but no bonus either. Quest slot is wasted.

For prototype implement 8–10 Quests per matchup. Examples:
- [Player Name] scores 1+ TD (2pts)
- [Player Name] goes over X rushing yards (2pts)
- Game total OVER [number] (3pts)
- Game total UNDER [number] (3pts)
- [Team] wins (2pts)
- [Player Name] scores 2+ TDs (4pts) — high risk, high reward

### The Boss

Each Raid has one Boss. The Boss represents the opposing team / the challenge of the Raid.

Boss properties:
- **HP:** 1000 for prototype (all Raids same HP)
- **Appearance:** Fantasy creature themed to sports mascot colors (no actual logos)
- **Defeat Threshold:** Boss is defeated if total damage across all Raiders exceeds HP
- **Rage Phase:** At 30% HP remaining, Boss enters Rage — cosmetic effect only in v1

For Demo Mode / NFL Week 1, use a single Boss. Suggested: a large armored creature in deep red and gold tones (neutral, no specific team IP).

### Raid Point Budget

Player has **20 Raid Points** to spend total (Hero + Weapons + Quests).

This is the core strategic tension. Example optimal loadout:
- Mage Hero: 19pts — leaves only 1pt for weapons/quests (trap!)
- Warrior Hero: 15pts — leaves 5pts for weapons/quests (flexible)
- Rogue Hero: 17pts — leaves 3pts (tight but workable)

This creates meaningful tradeoffs. The Warrior enables more Weapons. The Mage amplifies QB damage but is expensive. The Rogue's crit mechanic rewards picking reliable scorers.

### Simulated Raiders

To make the Raid feel populated, generate **8–12 simulated AI Raiders** alongside the player. They have randomized loadouts. Their damage contribution is calculated at Raid end. Player is ranked against them. This creates competition without needing multiplayer infrastructure.

### Rewards

At Raid end, every participant receives:
- **XP** — base 100 XP for participation, +50 for each Quest hit, +200 if Boss defeated
- **Gear Drop** — 20% chance of a random item drop (cosmetic in v1, just a name + rarity color)
- **Pot Payout** — Top 3 ranked Raiders win a share of the simulated entry fee pot (display only — no real money in prototype)

---

## Simulated Data — NFL Week 1 (2024 Season)

Use **NFL Week 1, September 2024** as the data set for Demo Mode.

The data should be structured as a JSON file: `/src/data/nfl_week1_2024.json`

Structure:
```json
{
  "week": 1,
  "season": 2024,
  "games": [
    {
      "id": "game_001",
      "home_team": "Kansas City Chiefs",
      "away_team": "Baltimore Ravens",
      "home_color": "#E31837",
      "away_color": "#241773",
      "final_score": "27-20",
      "boss_name": "The Iron Warden",
      "boss_color": "#241773",
      "players": [...],
      "scoring_timeline": [...]
    }
  ]
}
```

Each player entry:
```json
{
  "id": "player_mahomes",
  "name": "P. Mahomes",
  "team": "Kansas City Chiefs",
  "position": "QB",
  "raid_point_cost": 6,
  "final_stats": {
    "passing_yards": 291,
    "passing_tds": 3,
    "interceptions": 0
  },
  "scoring_events": [
    { "time_seconds": 420, "type": "passing_td", "damage": 6, "description": "Mahomes 22yd TD pass — CRITICAL STRIKE!" },
    { "time_seconds": 1240, "type": "passing_yards_25", "damage": 1, "description": "Mahomes 31yd gain — HIT!" }
  ]
}
```

**The scoring timeline drives the Raid animation.** Events are replayed in sequence with a configurable speed multiplier (1x = real time compressed to 3 minutes, 4x = fast mode for demo).

Use at minimum **2 games from Week 1** for the prototype. Build data for at least 8 players per game covering all positions.

---

## Visual Direction

### Art Style
Pixel art. 2D. Clean, high-detail pixel aesthetic consistent with the artist brief already developed. Reference art exists (dungeon/stadium hybrid environment, pixel hero classes, boss mobs).

### Raid Arena
The battle screen uses a stadium-dungeon hybrid backdrop. Football field lines visible at the base. Torchlit stone architecture above. Boss stands center-back. Hero stands center-front. Damage numbers float up on hit. Boss HP bar across top. Event feed on right side.

### Color Palette
Dark background (near-black). Warm torch fire golds and oranges for ambient lighting. Boss colors pull from the team color data. Hero colors match class (Warrior = grey steel, Mage = purple/blue, Cleric = white/gold, Rogue = dark/crimson).

### UI Style
Pixel font for game elements. Clean sans-serif for stats and data readouts. Dark panels with gold trim borders. Avoid generic mobile UI patterns — this should feel like a game HUD, not a sportsbook.

### Key UI Screens to Design
1. Main Menu — RaidBall logo, "Enter Raid", "Week 1 Demo", "My Heroes"
2. Raid Lobby — Hero selector, Weapon slots, Quest slots, Point budget counter, Enter button
3. Live Raid — Arena view, Boss HP bar, Event feed, Player Hero display, Damage numbers
4. Results — Rank display, XP gain, Gear drop reveal, Pot payout, Play Again

---

## File Structure

```
/raidball
  /src
    /scenes
      MainMenu.js
      RaidLobby.js
      LiveRaid.js
      RaidResults.js
      WeekOneDemo.js
    /systems
      LoadoutSystem.js       — point budget, validation, slot management
      DamageSystem.js        — converts scoring events to damage values
      RewardSystem.js        — XP, gear drops, payout calculation
      SimulatedRaiders.js    — AI raider generation and scoring
      BossSystem.js          — HP, rage phase, defeat detection
    /data
      nfl_week1_2024.json    — simulated game data
      heroes.json            — hero class definitions
      gear_table.json        — gear drop pool
    /ui
      HUD.js
      LoadoutUI.js
      EventFeed.js
    /assets
      /sprites
      /backgrounds
      /ui
  index.html
  package.json
  CLAUDE.md                  — this file
```

---

## Build Priority Order

Build in this exact sequence. Do not skip ahead.

**Phase 1 — Data & Systems (no visuals)**
1. Set up Phaser 3 project scaffold
2. Create `nfl_week1_2024.json` with 2 games, 8+ players each, full scoring timelines
3. Build `LoadoutSystem.js` — point budget math, slot validation
4. Build `DamageSystem.js` — scoring event → damage conversion
5. Build `RewardSystem.js` — XP and gear drop logic
6. Build `SimulatedRaiders.js` — generates 10 AI raiders with random loadouts and calculates their damage from the same data

**Phase 2 — Core Screens (functional, placeholder art)**
7. Main Menu scene — buttons only, no art yet
8. Raid Lobby scene — Hero selector + Weapon/Quest slots + point counter fully functional
9. Live Raid scene — event replay engine working, placeholder Boss sprite, damage numbers visible
10. Results scene — rank, XP, gear drop all displaying correctly

**Phase 3 — Demo Mode**
11. Week 1 Demo flow — matchup display → loadout builder → replay → results comparison
12. "Good pick vs bad pick" end comparison screen

**Phase 4 — Polish**
13. Integrate actual art assets
14. Sound effects (hit sounds, level up, Boss defeat)
15. Animations — Boss hurt, Hero attack, Quest complete burst
16. Main menu polish

---

## What NOT to Build in This Prototype

- Real money or real payment flows
- Real sports API integration
- User accounts or persistent cloud saves (localStorage for Hero XP is fine)
- More than 4 Hero classes
- More than 2 Raids / 1 sport
- Multiplayer of any kind
- Mobile layout (desktop first)
- More than 1 sport (NFL only)

---

## Investor Demo Script Notes

When demoing to investors, the flow is:

1. Open Week 1 Demo mode
2. Show the matchup — real players, real game
3. Walk through loadout selection — "Here you're picking your Weapons and Quests, just like DFS but with a point budget instead of salary cap"
4. Hit Enter Raid — "Now watch what happens when these players score in real life"
5. Let the replay run at 4x speed — Boss takes damage on every scoring event
6. Show the results — "Everyone progresses. Top players win the pot. But you always earn XP."
7. Show the bad loadout comparison — "This is what happens if you picked the wrong guys"

The demo should take 3–4 minutes. Every design decision in this prototype should support that demo flowing cleanly.

---

## Contact

**Josh Smillie** — Creative Director / Founder  
josh@illi.gg  
illi.gg

