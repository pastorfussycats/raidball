# RaidBall -- Game Concept Document

**Studio:** illi.gg
**Founder:** Josh Smillie
**Stage:** Pre-seed prototype -- proof of concept for investor demos
**Engine:** PixiJS 8 + TypeScript + Vite (web-native)
**Date:** 2026-03-25

---

## 1. Overview

[DRAFT -- PENDING REVIEW]

RaidBall is a visual simulation game that transforms NFL Sunday into a fantasy RPG raid. Players build a loadout -- choosing a Hero class, equipping Weapons (real NFL players), and selecting Quests (prop bet predictions) -- then watch a top-down battle arena where 20 Raiders attack a Boss in real-time as actual NFL scoring events drive the combat. Every participant earns XP and gear drops regardless of outcome. Top damage dealers win the biggest share of the pot. The prototype uses historical NFL Weeks 1-4 (2024 season) data to prove the core loop is fun, that sports data naturally drives RPG progression, and that the experience feels like a game -- not a sportsbook.

---

## 2. Player Fantasy

[DRAFT -- PENDING REVIEW]

- You are a dungeon raider whose weapons are your sports knowledge
- The thrill of watching your "draft picks" translate into visible, visceral damage on a boss
- The feeling of being IN a raid party -- not alone staring at a spreadsheet of stats
- "I knew Mahomes would go off" becomes "I watched my Mage channel a 6-damage critical strike because Mahomes threw that TD"
- Win or lose, you always walk away stronger -- your hero levels up, gear drops, you learn something for next week
- The core emotional promise: **your sports insight is a superpower, and every Sunday is a boss fight**

---

## 3. Core Loop Diagram

[DRAFT -- PENDING REVIEW]

```
PRE-RAID LOADOUT (Strategic)
  |
  |  Pick Hero class (determines playstyle, point budget remaining)
  |  Equip Weapons (NFL players -- cost Raid Points, generate damage from stats)
  |  Select Quests (prop bet predictions -- bonus damage if correct)
  |  Budget constraint: 20 Raid Points total across Hero + Weapons + Quests
  |
  v
THE RAID (Spectacle + Tension)
  |
  |  Visual arena: 20 Raiders vs 1 Boss
  |  NFL scoring events fire in timeline order
  |  Each event triggers weapon attacks (damage numbers, visual hits)
  |  Quest completions trigger bonus burst damage
  |  Boss HP depletes in real-time
  |  Fast-forward controls (2x / 4x) compress ~8hrs of games into watchable sim
  |
  v
RESULTS (Reward + Reflection)
  |
  |  Boss defeated or survived?
  |  Player ranked among 20 Raiders by damage dealt
  |  XP earned (always)
  |  Gear drop chance (always)
  |  Pot payout (top performers)
  |  "What went right / wrong" reflection
  |
  v
META PROGRESSION (Retention Hook)
  |
  |  Hero levels up from accumulated XP
  |  Gear collection grows
  |  Player learns which picks generate the most damage
  |  Next week: new matchups, new loadout decisions, stronger hero
  |
  +---> Loop back to PRE-RAID LOADOUT
```

**30-Second Loop:** Watch a scoring event fire, see damage numbers pop, feel the hit land.
**5-Minute Loop:** Full raid from first event to boss defeat/survival + results screen.
**Session Loop:** Pick loadout, run raid, see results, try another week or rematch.
**Progression Loop:** Level hero across multiple raids, collect gear, improve draft skill.

---

## 4. Hero System

[DRAFT -- PENDING REVIEW]

Four hero classes. Each has different slot counts, point costs, and a unique special ability. Hero selection is the first strategic choice and determines the shape of the rest of the loadout.

| Hero | Type | Weapon Slots | Point Cost | Remaining Budget | Special Ability |
|------|------|-------------|------------|------------------|-----------------|
| Warrior | Melee | 4 | 15 | 5 pts | +10% damage from RB weapons |
| Mage | Range | 2 | 19 | 1 pt | +15% damage from QB weapons |
| Cleric | Range | 2 | 20 | 0 pts | Heal effect -- survives one missed Quest |
| Rogue | Melee | 3 | 17 | 3 pts | Every 3rd scoring event crits (x2 damage) |

**Design intent:** Each hero creates a fundamentally different draft strategy.
- Warrior: Wide portfolio -- 4 cheap weapons, spread the risk
- Mage: All-in on one elite QB -- high ceiling, low floor
- Cleric: Zero budget for weapons/quests -- relies entirely on hero ability (puzzle class)
- Rogue: Mid-range -- rewards picking consistent scorers (volume over spikes)

**Progression:** Heroes earn XP across raids. Level cap 10 in prototype. Levels are visual-only in v1 (no gameplay effect) -- proves the progression hook.

**Open questions for review:**
- Cleric at 20 points leaves 0 budget -- is this intentional as a "hard mode" class or a design trap?
- Should hero specials affect Quests as well as Weapons?
- Level-up rewards beyond visual in v1?

---

## 5. Weapon System (NFL Players)

[DRAFT -- PENDING REVIEW]

Weapons are real NFL players available in the week's matchups. Each player has a Raid Point cost based on expected output. The player's real-game scoring events drive damage dealt to the Boss during the Raid.

**Weapon properties:**
- Name (NFL player name, abbreviated: "P. Mahomes")
- Position (QB, RB, WR, TE, K)
- Team
- Raid Point cost (1-6 points)
- Scoring events (time-stamped, from historical data)

**Scoring-to-Damage conversion table:**

| Stat Event | Damage |
|-----------|--------|
| Passing TD | 6 |
| Rushing TD | 6 |
| Receiving TD | 6 |
| 100+ Rushing Yards (bonus) | 3 |
| 100+ Receiving Yards (bonus) | 3 |
| Field Goal | 2 |
| Each 25 Passing Yards | 1 |
| Each 10 Rushing/Receiving Yards | 1 |
| Turnover (INT/Fumble) | -4 (CURSE effect) |

**Design intent:** The conversion table maps directly to standard fantasy football scoring with slight modifications for visual drama. Turnovers are punishing (-4) to create tension and "oh no" moments during the raid.

**Open questions for review:**
- Should weapon cost correlate strictly to projected fantasy points, or should there be "sleeper" value picks at lower costs?
- Defense/Special Teams scoring events?
- Should the damage table be visible to the player during loadout selection?

---

## 6. Quest System (Prop Bets)

[DRAFT -- PENDING REVIEW]

Quests are specific outcome predictions that trigger bonus damage bursts during the Raid if the condition is met. They cost Raid Points but produce zero damage if missed -- the slot is wasted.

**Quest properties:**
- Condition (human-readable prediction)
- Raid Point cost (1-4 points)
- Reward on hit: Bonus damage burst + XP bonus
- Penalty on miss: Nothing (no negative damage), but points spent are gone

**Prototype quest templates (8-10 per matchup):**

| Quest Template | Cost | Risk Level |
|---------------|------|-----------|
| [Player] scores 1+ TD | 2 | Low-Medium |
| [Player] goes over X rushing yards | 2 | Medium |
| Game total OVER [number] | 3 | Medium |
| Game total UNDER [number] | 3 | Medium |
| [Team] wins | 2 | Medium |
| [Player] scores 2+ TDs | 4 | High risk, high reward |

**Design intent:** Quests layer prediction skill on top of player selection. They are the "prop bet" analog but framed as RPG quests ("Slay 2 Touchdowns with the Mahomes Blade") rather than gambling language. This framing is critical for the "game not sportsbook" positioning.

**Open questions for review:**
- How much bonus damage does a completed Quest produce? Fixed amount or percentage?
- Should Quest completion trigger a distinct visual moment (spell effect, arena-wide flash)?
- Cleric's "survives one missed Quest" -- does this refund the points or just prevent the psychological loss?

---

## 7. Raid Point Budget

[DRAFT -- PENDING REVIEW]

The player has exactly **20 Raid Points** to allocate across Hero + Weapons + Quests. This is the central strategic constraint that creates meaningful tradeoffs.

**Budget math by class:**

| Hero | Hero Cost | Remaining | Typical Allocation |
|------|-----------|-----------|-------------------|
| Warrior (15) | 15 | 5 | 3-4 cheap weapons (1-2 pts each) + 1 quest |
| Rogue (17) | 17 | 3 | 1 medium weapon (2-3 pts) + 1 quest (1 pt) |
| Mage (19) | 19 | 1 | 1 cheap weapon only |
| Cleric (20) | 20 | 0 | Pure hero -- no weapons, no quests |

**Design intent:** The budget creates four fundamentally different playstyles from a single number. The Warrior is a "portfolio manager" diversifying across many cheap picks. The Mage is a "conviction bet" on one elite player. The Rogue is a "volume play" rewarding consistent scorers. The Cleric is the wildcard -- can it survive on hero ability alone?

**Strategic tension:** More expensive heroes have stronger abilities but fewer weapons. More weapons means more damage sources but weaker individual picks. Quests are high-risk high-reward point sinks.

**Open questions for review:**
- Is 20 the right total? Should it be tunable per difficulty or raid tier?
- Should there be a minimum weapon requirement (at least 1 weapon equipped)?
- Cleric with 0 remaining points -- does this class need a rethink or is the puzzle intentional?

---

## 8. The Raid Arena

[DRAFT -- PENDING REVIEW]

The Raid is the visual centerpiece -- a top-down or isometric diorama where 20 Raiders battle a Boss. This is where the "game not sportsbook" identity lives. The arena must look and feel like a fantasy RPG encounter, not a stats dashboard.

**Layout concept:**
- Boss stands center-back of the arena (large sprite, dominant)
- Player's Hero is prominent center-front (slightly larger than AI raiders)
- 19 AI Raiders arranged in a semicircle around the boss
- Stadium-dungeon hybrid backdrop: football field lines visible at the base, torchlit stone architecture framing the scene
- Dark background (near-black) with warm gold/amber torch lighting

**Visual events during Raid:**
- Scoring event fires: weapon "attacks" -- hero sprite animates, damage number floats up from boss
- Quest completed: burst effect, arena flash, bonus damage number in distinct color
- Turnover (CURSE): red flash, negative damage number, screen shake
- Boss rage phase (30% HP): visual shift -- red glow, faster ambient effects
- Boss defeat: explosion, victory fanfare, reward shower

**UI overlay during Raid:**
- Boss HP bar across top of screen
- Event feed on right side ("P. Mahomes -- 6pts -- CRITICAL STRIKE!")
- Player hero stats/damage dealt on left
- Fast-forward controls (1x / 2x / 4x)
- Raider leaderboard (scrollable, shows all 20 ranked by damage)

**Open questions for review:**
- Top-down vs isometric perspective? Isometric has more visual depth but is harder to render 20 sprites clearly
- How visually distinct should the 19 AI raiders be? Silhouettes with class colors vs fully rendered?
- Should the arena be static or have environmental reactions to big events?

---

## 9. Boss System

[DRAFT -- PENDING REVIEW]

Each Raid has one Boss. The Boss is the shared enemy that all 20 Raiders are fighting. Boss defeat is the collective goal -- but individual ranking determines rewards.

**Boss properties (prototype):**
- HP: 1000 (fixed for all raids in v1)
- Defeat condition: Total combined damage from all 20 Raiders exceeds HP
- Rage phase: Triggers at 30% HP remaining (300 HP) -- cosmetic only in v1
- Visual: Large armored creature themed to neutral fantasy colors (no team IP)

**Boss behavior (prototype):**
- Boss is passive -- does not attack Raiders
- Boss HP depletes as scoring events trigger weapon damage
- Rage phase changes visual presentation only (red glow, particle effects)
- Boss defeat triggers victory sequence

**Design intent:** The Boss creates a shared goal that transforms individual fantasy picks into a cooperative experience. Even if your picks were mediocre, watching the Boss HP bar drop creates tension and excitement. The collective nature means "we all beat the boss together" -- a fundamentally different feeling from "I beat you in DFS."

**Open questions for review:**
- Should the Boss have mechanics beyond HP (shields, phases, weak points)?
- Is 1000 HP the right number? Needs playtesting against average total raider damage
- Should Boss HP scale with number of Raiders in future versions?
- Should Boss ever be able to "attack" Raiders (penalty events = boss attacks)?

---

## 10. Scoring Event Pipeline

[DRAFT -- PENDING REVIEW]

The pipeline converts raw NFL stat data into timed raid events. This is the technical heart of the simulation.

**Data flow:**
```
NFL Week JSON (historical data)
  |
  v
Scoring Timeline (time-ordered events per player)
  |
  v
Damage Calculation (event type -> damage value, apply hero modifiers)
  |
  v
Raid Event Queue (timed sequence of visual events)
  |
  v
Visual Renderer (animate attacks, damage numbers, HP bar updates)
```

**Time compression:**
- Real NFL Sunday: ~8 hours of simultaneous games
- Prototype compression: All events sequenced by timestamp
- Playback speeds: 1x (events at ~3 min total), 2x, 4x
- Events from simultaneous games are interleaved by timestamp

**Event structure (per the founder's spec):**
```json
{
  "time_seconds": 420,
  "type": "passing_td",
  "damage": 6,
  "player_id": "player_mahomes",
  "description": "Mahomes 22yd TD pass -- CRITICAL STRIKE!"
}
```

**Hero modifier application order:**
1. Base damage from event type (lookup table)
2. Apply hero class modifier (e.g., Mage +15% QB damage)
3. Apply Rogue crit check (every 3rd event = x2)
4. Sum to total, apply to Boss HP

**Open questions for review:**
- How should events from multiple simultaneous games be interleaved?
- Should there be "dead time" between events or constant action?
- Event pacing: what happens during stretches with no scoring?

---

## 11. Simulated Raiders (AI)

[DRAFT -- PENDING REVIEW]

19 AI-controlled Raiders populate the Raid alongside the player. They create the competitive field and make the arena feel alive.

**AI Raider generation:**
- Each AI Raider gets a random Hero class
- Weapons and Quests are randomly selected within budget constraints
- AI loadouts should span the full range from "smart picks" to "bad picks" to create a natural distribution

**AI damage calculation:**
- AI Raiders use the same damage pipeline as the player
- Their weapons generate damage from the same scoring events
- Their Quests resolve the same way
- Only difference: loadout was randomly generated instead of player-chosen

**Ranking:**
- All 20 Raiders (1 player + 19 AI) ranked by total damage dealt
- Player sees their rank updating in real-time during the Raid
- Final rank determines reward tier

**Founder's spec says 8-12 AI Raiders, but the vision document says 20 total Raiders.** Using 20 total (1 player + 19 AI) per the broader vision -- this makes the arena feel more alive and creates a more meaningful ranking spread.

**Open questions for review:**
- Should AI Raiders have visible loadouts (player can scout the competition)?
- Should AI difficulty be tunable (more "smart" picks vs more random)?
- Named AI Raiders (recurring characters) vs fully random?

---

## 12. Reward System

[DRAFT -- PENDING REVIEW]

The reward system is the key differentiator from a sportsbook. Everyone progresses. Always.

**Reward breakdown per Raid:**

| Reward | Condition | Amount |
|--------|-----------|--------|
| Base XP | Always (participation) | 100 XP |
| Quest Hit XP | Per quest completed | +50 XP each |
| Victory XP | Boss defeated | +200 XP |
| Gear Drop | 20% chance per Raid | Random item (name + rarity) |
| Pot Payout | Top 3 ranked | Simulated currency (display only) |

**XP and Leveling:**
- XP accumulates on the active Hero
- Level cap: 10 (prototype)
- XP per level: TBD (needs curve design)
- Levels are visual-only in v1 -- no gameplay effect
- Purpose: proves that players ALWAYS progress, even on a bad week

**Gear drops:**
- 20% drop chance per Raid (regardless of outcome)
- Items are cosmetic in v1 (name + rarity color: Common/Rare/Epic/Legendary)
- Gear collection screen accessible from main menu ("My Heroes")
- Purpose: collectible hook, loot dopamine, "I got something" even when I lost

**Pot payout:**
- Top 3 Raiders split the simulated pot
- Display only -- no real money in prototype
- Purpose: proves competitive stakes exist alongside progression safety net

**Design intent:** The dual reward structure (competitive pot + universal progression) is the core innovation. Sportsbooks are zero-sum: you win or you lose. RaidBall is positive-sum: you always gain XP, always have a gear drop chance, and ALSO compete for the pot. This changes the emotional frame from "gambling" to "playing."

**Open questions for review:**
- XP curve per level?
- Should gear drops have any effect in later versions (stat bonuses, visual flair)?
- Should ranking affect XP multiplier (top 5 get 2x XP)?

---

## 13. Data Architecture

[DRAFT -- PENDING REVIEW]

All game data is simulated from historical NFL stats. No live API calls in the prototype.

**Data scope:**
- NFL 2024 Season, Weeks 1-4
- Minimum 2 games per week
- Minimum 8 players per game covering all positions (QB, RB, WR, TE, K)

**JSON structure (per founder's spec):**

```
public/data/
  nfl-week1-2024.json
  nfl-week2-2024.json
  nfl-week3-2024.json
  nfl-week4-2024.json
  heroes.json
  gear-table.json
  quests-week1.json
  quests-week2.json
  ...
```

**Week data schema:**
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
      "players": [
        {
          "id": "player_mahomes",
          "name": "P. Mahomes",
          "team": "Kansas City Chiefs",
          "position": "QB",
          "raid_point_cost": 6,
          "final_stats": { "passing_yards": 291, "passing_tds": 3, "interceptions": 0 },
          "scoring_events": [
            { "time_seconds": 420, "type": "passing_td", "damage": 6, "description": "Mahomes 22yd TD pass -- CRITICAL STRIKE!" }
          ]
        }
      ],
      "scoring_timeline": []
    }
  ]
}
```

**Data pluggability:** Adding a new week means creating a new JSON file in the same schema. The game loads whichever week the player selects. No code changes needed for new data.

**Open questions for review:**
- Should scoring_timeline be a flattened, pre-sorted array of all events across all players in a game?
- Should quest definitions live in the week JSON or separate files?
- How accurate do timestamps need to be? Approximate quarter-based or play-by-play precise?

---

## 14. Prototype Build Phases

[DRAFT -- PENDING REVIEW]

Ordered build sequence. Each phase produces a testable deliverable.

**Phase 1: Data and Systems (no visuals)**
- Project scaffold (PixiJS 8 + TypeScript + Vite)
- NFL Week 1 JSON data (2 games, 8+ players each, full scoring timelines)
- Loadout system (point budget math, slot validation, hero selection)
- Damage system (scoring event to damage conversion, hero modifiers)
- Reward system (XP calculation, gear drop roll, ranking)
- Simulated Raiders (AI loadout generation, damage calculation)
- Deliverable: All systems testable via console/unit tests

**Phase 2: Core Screens (functional, placeholder visuals)**
- Main menu scene (buttons only, no art)
- Raid Lobby scene (hero selector, weapon/quest slots, point counter -- fully functional)
- Live Raid scene (event replay engine, placeholder boss, damage numbers)
- Results scene (rank, XP, gear drop display)
- Deliverable: Playable loop from lobby to results with placeholder graphics

**Phase 3: Demo Mode**
- Week 1 Demo flow (matchup display, loadout builder, replay, results)
- "Good pick vs bad pick" comparison screen
- Guided investor walkthrough mode
- Deliverable: 3-4 minute investor demo using real Week 1 data

**Phase 4: Visual Polish**
- Placeholder shapes replaced with styled geometric art (dark + gold palette)
- Damage number animations, hit effects, boss reactions
- Sound effects (hit sounds, quest complete, boss defeat, level up)
- UI polish (dark panels, gold trim, pixel font for game elements)
- Deliverable: Polished investor demo

**Phase 5: Content Expansion (if time permits)**
- Weeks 2-4 data
- Multiple raids selectable
- Hero progression visible across raids
- Gear collection screen
- Deliverable: Expanded demo showing depth and replayability

---

## 15. Visual Direction

[DRAFT -- PENDING REVIEW]

**Phase 1 (Prototype):** Placeholder shapes, clean UI, readable. No art assets needed.
- Heroes: Colored geometric shapes (circle with class icon or letter)
- Boss: Large red hexagon or similar with HP bar
- Raiders: Small colored dots with class indicators
- Arena: Dark background with simple grid/field lines
- UI: Clean sans-serif, dark panels, gold/amber accent color

**Phase 2 (Polish):** Styled placeholder art -- not pixel art yet, but visually coherent.
- Dark aesthetic with warm gold/amber accents
- Stadium-dungeon hybrid vibe (football field lines + fantasy dungeon framing)
- Torchlit ambiance (warm particle effects along edges)
- Boss gets a more detailed shape with team-color theming
- Damage numbers with weight and juice (scale, fade, color-coding)

**Phase 3 (Production Art -- post-prototype):** Pixel art per founder's art brief.
- High-detail pixel heroes per class
- Pixel boss creatures
- Stadium-dungeon environment art
- Animated attack sprites per weapon type

**Color palette:**
- Background: Near-black (#0A0A0F)
- Primary accent: Warm gold (#D4A843)
- Secondary accent: Amber (#CF7A30)
- Damage numbers: White (normal), Gold (critical), Red (curse)
- Boss HP bar: Red gradient
- Hero class colors:
  - Warrior: Steel grey (#8C8C8C)
  - Mage: Purple-blue (#6B4EAA)
  - Cleric: White-gold (#E8D5A3)
  - Rogue: Dark crimson (#8B1A2B)

**UI principles:**
- Must feel like a game HUD, not a sportsbook interface
- Dark panels with gold trim borders
- Pixel font for game elements, clean sans-serif for stats/data
- No generic mobile UI patterns

---

## 16. What This Proves to Investors

[DRAFT -- PENDING REVIEW]

The prototype must prove exactly three things in under 5 minutes:

### Point 1: The core loop is fun and understandable immediately
- Within 30 seconds of watching the Raid, an investor understands: "My picks are fighting the boss"
- The loadout screen is intuitive: pick hero, equip weapons, set quests, enter raid
- The visual spectacle of 20 raiders attacking a boss is inherently engaging
- **Test:** Can a non-gamer investor explain the loop after one demo?

### Point 2: Sports data naturally drives RPG progression
- Real NFL player names and stats are visible throughout
- Scoring events from real games create real raid damage
- The Week 1 Demo using historical data makes this tangible ("Look, Mahomes threw 3 TDs and that is why the boss took 18 damage")
- **Test:** Does the investor connect "real sports knowledge" to "in-game advantage"?

### Point 3: The experience feels like a game, not a sportsbook
- XP, leveling, gear drops -- RPG language throughout
- Visual arena with heroes and boss -- game aesthetic, not spreadsheet
- "You always progress" -- fundamentally different emotional contract than gambling
- Quests framed as RPG objectives, not "prop bets"
- **Test:** Does the investor say "this is a game" without being prompted?

### The Anti-Sportsbook Positioning
The tagline: **"We are not a sportsbook with gamification. We are a game studio building the esport of betting."**

This prototype is the proof. Every design decision -- from the dungeon aesthetic to the XP system to the "everyone progresses" reward structure -- exists to make an investor feel the difference between RaidBall and DraftKings.

---

## Game Pillars

[DRAFT -- PENDING REVIEW]

### Pillar 1: Your Sports Knowledge Is a Superpower
Every mechanical system must reinforce that the player's real-world sports insight directly translates to in-game power. Good picks = more damage = better rank. The game rewards knowledge, not luck.
- **Design test:** If we are choosing between a random loot mechanic and a knowledge-based mechanic, we choose knowledge-based.

### Pillar 2: Everyone Progresses, Always
No player should leave a Raid with nothing. XP, gear drops, and learning all accumulate regardless of outcome. This is the emotional contract that separates RaidBall from gambling.
- **Design test:** If a feature creates a scenario where a player gains zero value from a Raid, that feature is rejected.

### Pillar 3: Spectacle Over Spreadsheets
The Raid must look and feel like a fantasy RPG battle, not a stats dashboard. Visual drama, damage numbers, boss reactions, arena atmosphere -- the game sells itself through the experience of watching your picks fight.
- **Design test:** If we are choosing between showing more data and showing more visual action, we choose visual action.

### Pillar 4: Strategic Depth in Simple Choices
The 20-point budget creates meaningful tradeoffs with minimal complexity. Four heroes, a handful of weapons, a few quests -- but the combinations create genuine strategic variety. Depth from interaction, not from quantity.
- **Design test:** If adding a feature increases complexity without increasing strategic depth, it is cut.

### Anti-Pillars (What RaidBall Is NOT)
- **NOT a sportsbook.** No gambling language, no odds displays, no "bet slip" UI patterns.
- **NOT a stats simulator.** Data drives the game, but the player experiences a raid, not a spreadsheet.
- **NOT multiplayer (in prototype).** AI Raiders simulate competition. No social features, no chat, no lobbies.
- **NOT a mobile-first app (in prototype).** Web-native, desktop-friendly viewport. Mobile-responsive is a bonus, not a requirement.
- **NOT more than NFL.** One sport, one data source, four weeks. Prove the concept before expanding.

---

## MDA Aesthetic Targets

[DRAFT -- PENDING REVIEW]

Priority-ranked aesthetic goals (MDA Framework):

1. **Fantasy** (Primary) -- You are a raid leader whose weapons are NFL players. The RPG framing transforms sports data into adventure.
2. **Challenge** -- Strategic loadout building rewards knowledge and prediction skill. Ranking against 19 other raiders creates competitive tension.
3. **Sensation** -- The visual spectacle of the raid: damage numbers, boss reactions, critical strikes, quest completions. The "juice" that makes watching feel exciting.
4. **Discovery** -- Learning which player combinations and quest picks produce the best results. The meta-game of week-over-week improvement.
5. **Narrative** -- Each raid tells a story: "I was losing until the 4th quarter when my sleeper pick went off." Emergent narrative from real sports data.
6. **Submission** -- The fast-forward mode and progression systems create a "one more raid" compulsion loop.

---

## Competitive Positioning

[DRAFT -- PENDING REVIEW]

**Positioning statement:** RaidBall is "DraftKings meets World of Warcraft raid night." It occupies the space between Daily Fantasy Sports (skill-based, real sports data) and idle/incremental RPGs (visual progression, always rewarding).

**Key differentiators from DFS (DraftKings, FanDuel):**
- Visual raid experience instead of stat refreshing
- RPG progression (XP, levels, gear) instead of pure win/loss
- "Everyone progresses" instead of zero-sum competition
- Game aesthetic instead of sportsbook aesthetic

**Key differentiators from fantasy RPGs:**
- Real-world data drives gameplay (not random number generators)
- Sports knowledge is the skill expression
- Weekly content refresh tied to real NFL schedule
- Stakes and competition from real-money pot (future, not prototype)

**Comparable titles:**
- Sorare (fantasy sports + collectible cards) -- similar space, different execution
- Raid: Shadow Legends (raid aesthetic, gacha progression) -- visual reference, not gameplay reference
- Fantasy sports apps broadly -- the market RaidBall disrupts

---

*Document created: 2026-03-25*
*Status: Initial skeleton -- all sections pending collaborative review*
*Next: Review sections with founder, flesh out open questions, establish build priorities*
