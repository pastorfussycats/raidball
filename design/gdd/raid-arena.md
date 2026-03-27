# Raid Arena — Game Design Document

**Studio:** illi.gg
**Document Owner:** Game Designer
**Source Concept:** `design/gdd/raidball-concept.md`
**Status:** APPROVED — Core Design Spec for Prototype
**Date:** 2026-03-25

---

## Table of Contents

1. [Overview](#1-overview)
2. [Player Fantasy](#2-player-fantasy)
3. [Detailed Rules](#3-detailed-rules)
   - 3.1 Arena Layout
   - 3.2 Mob Wave System
   - 3.3 Scoring Cadence (The 20–30 Second Beat)
   - 3.4 Dual Point System (Fantasy Points + Raid Points)
   - 3.5 Death and Respawn
   - 3.6 Elemental System
   - 3.7 Class Roles and FP Translation
   - 3.8 Kill Shot System
   - 3.9 Entry Fee and Payout Economy
   - 3.10 Hero Leveling and Item Slots
   - 3.11 Second Screen Engagement
   - 3.12 Fast Forward Speed Control
   - 3.13 Boss Rage Phase
   - 3.14 NFL Sunday Timeline
4. [Formulas](#4-formulas)
5. [Edge Cases](#5-edge-cases)
6. [Dependencies](#6-dependencies)
7. [Tuning Knobs](#7-tuning-knobs)
8. [Acceptance Criteria](#8-acceptance-criteria)

---

## 1. Overview

The Raid Arena is the visual and mechanical heart of RaidBall. It is an isometric diorama battle arena where 20 Raiders (1 player + 19 AI opponents) cooperatively attack a Boss and its waves of mobs, while NFL scoring events from the player's selected picks drive damage, healing, and abilities in real time. The arena runs as a synchronized simulation: every 20–30 seconds, a batch of NFL data arrives, display panels update, heroes animate, and damage resolves — then the arena breathes, mobs counter-attack, status effects tick, and goblins do something funny before the next beat. Two scoring currencies run in parallel: Fantasy Points (FP), derived from NFL pick performance and immutable once locked, drive the "sportsbook side" that determines payout rank and class abilities; Raid Points (RP), earned through RPG actions like kill shots, heals, and combos, drive hero XP and long-term meta progression. The experience transforms watching an NFL Sunday from passive stat-refreshing into active raid management — your sports knowledge is the loadout, the arena is the battlefield, and every touchdown is a critical strike.

---

## 2. Player Fantasy

**Primary MDA Aesthetic: Fantasy**
The player is a dungeon raider. Their weapons are NFL players. Their team is their raid party. The knowledge they have built over years of watching football — knowing Mahomes is reliable in the second half, knowing this WR is the clear target in the red zone — is expressed as visible, violent, satisfying combat power. This is the core emotional promise. Good picks hit harder. Bad picks die first.

**Secondary Aesthetics: Sensation, Challenge, Narrative**

**Sensation:** The arena must feel alive at all times. When the KC drive ends in a touchdown, the Mahomes Blade does not quietly add 6 to a spreadsheet — it blazes across the screen as a beam of golden energy, the Boss staggers, numbers fly, the goblins in the stands go berserk, and the King Orc shifts nervously on his throne. Every scoring event is a performance.

**Challenge:** The loadout screen is the strategic layer. The player must balance hero cost, weapon selection, and quest predictions within a 20-point budget — then live with their choices under raid conditions. Mid-raid, the challenge shifts: managing death timers, reading the current FP rank, deciding whether to grind RP or protect their hero from mob damage. There is always a decision to make.

**Narrative:** The raid tells a story every week. "I was 8th place at halftime. My sleeper TE went off in the third quarter for two touchdowns, and I jumped to 3rd. Then my QB threw a pick in the fourth and I held on for 4th and just missed the payout." That is an emergent narrative the player will tell their friends. No design team wrote it. The data wrote it.

**The Two Sides of Engagement:**
Players who care deeply about football will lean into the FP system — studying matchups, optimizing picks, strategizing for the payout. Players who engage more with the RPG layer will lean into RP farming — chasing kill shots, optimizing class synergies, grinding hero XP for item slot unlocks. The best players do both. The system rewards either path.

---

## 3. Detailed Rules

---

### 3.1 Arena Layout

The arena is rendered in isometric perspective. It is a self-contained gladiatorial diorama — a dungeon stadium hybrid with football field markings visible on the floor beneath fantasy architecture.

**Spatial Zones (front to back, isometric depth order):**

```
[KING ORC THRONE -- elevated platform, rear-center]
         |
[GOBLIN STANDS -- flanking both sides, tiered rows]
         |
[DISPLAY PANELS -- two large boards, left and right of Boss platform]
         |
[MOB PLATFORM -- center, raised dais where mobs spawn and stand]
         |
[ENTRY DOOR -- rear of mob platform, arched dungeon gate]
         |
[BOSS ANCHOR POINT -- center-rear of mob platform, Boss stands here]
         |
[MELEE HERO ROW -- front-center, 3-4 hero slots for melee classes]
         |
[RANGED HERO ROW -- one row behind melee (visually above), 3-4 slots for ranged classes]
         |
[CROWD ZONE -- foreground, implied spectator area, no gameplay relevance]
```

**Platform Details:**

- **Floor:** Dark stone tiles with faint football field yard line markings at 50%, 25%, and end zone. The markings are subtle — texture only, not lit — so they read as flavor without breaking the fantasy aesthetic.
- **Hero Platforms:** Individual raised hexagonal pads, one per hero. Melee row is 3-4 pads arranged in a slight arc at front. Ranged row is 3-4 pads in a parallel arc one row behind. Player's hero pad is slightly larger and more ornate than AI hero pads.
- **Mob Platform:** A raised central dais. Mobs spawn from the Entry Door at the rear and march forward to engage heroes. Three mob rows can be active simultaneously.
- **Entry Door:** A large arched dungeon gate at the rear-center of the mob platform. Mobs emerge from this door in sequential waves. The door glows when a new wave is incoming.
- **Boss Anchor:** The Boss occupies the rear-center of the mob platform, behind the active mob rows. The Boss does not move from its anchor point — it attacks heroes from range once rage phase triggers.
- **Display Panels:** Two large stone-and-metal boards flanking the arena. They show live NFL score updates, current FP rankings, and scoring event descriptions. These are the "sports ticker" made physical — they update as data arrives and serve as the narrative source of truth for why damage is happening.
- **King Orc Throne:** A large elevated throne platform at the rear-center, above and behind the Boss. The King Orc sits here at all times. He does not enter the arena — he watches and reacts. His throne is flanked by two large banners displaying the raid pot amount.
- **Goblin Stands:** Tiered stone bleachers on both sides of the arena. Populated by 12–20 goblin sprites of varying sizes and colors. These are persistent characters who animate throughout the raid.

**Visual Depth Rule:** Isometric rendering must ensure that melee heroes in the front row are never occluded by mobs, and mobs are never occluded by the Boss. Z-ordering follows depth position: heroes front, mobs middle, boss back.

---

### 3.2 Mob Wave System

Mobs are the arena's combat hazard. They attack heroes between NFL data beats, dealing HP damage that can trigger death timers. Defeating mobs earns Raid Points through the Kill Shot system.

**Mob Types:**

| Type | Sprites Per Row | Rows Active | HP Per Mob | Attack Damage | RP Value (Kill Shot) |
|------|----------------|-------------|------------|---------------|----------------------|
| Small Mob | 3–4 | Up to 3 | 5 | 2 per tick | 5 RP |
| Medium Mob | 2 | Up to 3 | 15 | 5 per tick | 12 RP |
| Boss | 1 | 1 (Boss platform) | See Section 3.13 | 10–25 per tick | N/A (not a kill shot target) |

**Wave Sequence:**

Each raid begins with small mob waves and escalates to medium mobs as the raid progresses through quarters. The exact sequence is configured per-raid in JSON but the default prototype pattern is:

- **Waves 1–3:** Small mobs only (3–4 per row, up to 3 rows = 9–12 mobs simultaneously)
- **Waves 4–6:** Mixed small + medium (2 medium mobs replace one small row)
- **Waves 7+:** Medium mob majority with small mob flanks
- **Final Phase:** Boss rage (Section 3.13) — no new mob waves, Boss attacks directly

**Wave Spawn Logic:**

1. A wave spawns when the Entry Door opens (triggered on a data beat, not a timer).
2. Mobs animate through the door one by one with a 0.3-second stagger between sprites.
3. Mobs march to their row positions and stop, facing the hero rows.
4. Mobs remain in their row until their HP reaches zero.
5. When an entire row is cleared, the next row advances forward one position.
6. When all active rows are cleared, the Entry Door opens for the next wave after a 2-second pause.

**Mob Attack Logic:**

Between data beats, mobs are active. Each mob ticks damage against the hero in the corresponding column (melee hero directly opposite the mob's column). If no hero is in the column, the mob targets the nearest hero.

- Tick interval: every 3 seconds in 1x speed (scales with fast-forward multiplier)
- Damage target: Random hero in the mob's column, prioritizing melee row
- Damage amount: See table above
- Mob attacks do NOT interrupt hero animations from data beats — they resolve as separate floating damage numbers in a different color (mob damage = orange, hero damage = white/gold/red per type)

**Row Clearing and Kill Shots:**

When a mob's HP reaches zero, the final hit is the Kill Shot (Section 3.8). The mob plays a death animation and is removed. Mobs do not respawn within a wave — they are cleared permanently. The wave does not end until all mobs in all active rows are cleared.

---

### 3.3 Scoring Cadence — The 20–30 Second Beat

The cadence is the heartbeat of the raid. It is the rhythm that synchronizes NFL reality with arena fantasy. Every player learns to anticipate it within the first three minutes of play.

**Cadence Interval:** 20–30 seconds at 1x speed. The interval is not fixed — it varies slightly to match the density of NFL scoring events in the current game segment. Stretches with no scoring events compress (events are grouped into batches); heavy scoring stretches space out. Minimum interval is 15 seconds; maximum is 45 seconds before a "pulse" animation keeps the arena feeling alive.

**The 6-Step Beat (fires on each cadence interval):**

```
STEP 1: DATA ARRIVES
  NFL scoring event(s) for this interval are resolved.
  Each event is mapped to the weapon/hero that owns that NFL player.
  Damage, healing, or shield values are calculated.
  FP deltas are computed for all 20 raiders.

STEP 2: DISPLAY PANELS UPDATE
  Both arena display panels animate in the new event data.
  Text scrolls: "MAHOMES — 44YD TD PASS — +6 FP — 6 RAD DMG"
  FP rankings on the panel re-sort with animated number transitions.
  Panel update takes 1.2 seconds.

STEP 3: HEROES ANIMATE
  Heroes whose weapons triggered in this beat play their attack animation.
  Melee heroes lunge forward toward mob row.
  Ranged heroes raise weapon/cast pose, projectile fires.
  Animations are simultaneous but staggered by 0.1 seconds each for visual clarity.

STEP 4: DAMAGE FLIES
  Damage numbers float up from mob/Boss hit points.
  Numbers scale with damage amount (6 damage = large number, 1 damage = small).
  Color coding: normal = white, critical = gold, heal = green, shield = blue, curse = red.
  Numbers arc and fade over 1 second.
  Boss HP bar or mob HP pip updates.

STEP 5: ABILITIES TRIGGER
  Class abilities that are threshold-triggered resolve after the primary damage.
  Healer: FP-triggered heal applies to lowest-HP hero, green beam animation.
  Tank: FP-triggered shield applies to most-damaged hero, blue ring animation.
  Kill shots resolve if any mob HP reached zero in this beat.
  Quest completions resolve: burst effect fires, bonus RP added.
  Ability animations take 0.8–1.2 seconds.

STEP 6: PAUSE / TENSION
  A 1.5-second held moment before the next beat.
  Camera subtly holds on the Boss HP bar.
  If this was a high-damage beat, the King Orc reacts.
  If a hero died this beat, death animation completes here.
  The "breath" between beats.
```

**Total beat duration at 1x speed:** approximately 5–6 seconds of animation, then 15–25 seconds of between-beat activity before the next beat fires.

**Between Beats (the "living arena" window):**
This is not dead time. The following all happen between beats:
- Mob attack ticks fire (mob damage to heroes)
- Status effects (DOT, freeze, lifesteal) tick once per 3 seconds
- Goblin animations play (Section 3.11)
- King Orc idle reactions play
- Hero idle animations cycle
- FP leaderboard panel subtly animates (breathing, not updating)
- Ambient particle effects: torchlight flicker, dust motes

**Dead Time Prevention:** If more than 20 seconds pass with no data event and no mob activity, the system fires a "pulse" — a low-key arena ambient event. Examples: a goblin vendor walks across the stands, the King Orc leans forward and peers at the arena, torches flare briefly. These are cosmetic only and do not affect gameplay state.

---

### 3.4 Dual Point System

Two currencies run simultaneously throughout the raid. They serve different functions, feed different systems, and appeal to different player motivations. A player who only cares about the NFL picks can focus on FP. A player who wants to grind RPG progression focuses on RP. The ideal player optimizes both.

---

#### Fantasy Points (FP)

**Source:** NFL scoring events processed through the player's weapon loadout.
**Nature:** Immutable once locked. The player's pre-raid picks determine FP generation. No in-arena action can change which picks were made.
**Display multiplier:** FP values are displayed at 10x their raw value. If a QB TD generates 6 raw FP, the display shows "+60 Fantasy Points." This makes small increments feel substantial and keeps the visual spectacle proportionate to the sports event.

**FP Generation Table (Raw Values — displayed at ×10):**

| NFL Scoring Event | Raw FP | Displayed FP |
|-------------------|--------|--------------|
| Passing TD | 6 | 60 |
| Rushing TD | 6 | 60 |
| Receiving TD | 6 | 60 |
| 100+ Rushing Yards bonus | 3 | 30 |
| 100+ Receiving Yards bonus | 3 | 30 |
| Each 25 Passing Yards | 1 | 10 |
| Each 10 Rushing/Receiving Yards | 1 | 10 |
| Field Goal Made | 2 | 20 |
| PAT (Extra Point) | 1 | 10 |
| 2-Point Conversion | 2 | 20 |
| Turnover (INT or Fumble lost) | -4 | -40 |

**FP and Class Role Translation:**
FP does not deal damage directly. Instead, FP events trigger class-specific abilities and modify damage multipliers. Each class translates FP differently (detailed in Section 3.7).

**FP Ranking:**
All 20 raiders are ranked by cumulative FP at all times. The display panels in the arena show the live top-10 ranking. The full ranking (all 20) is accessible via a leaderboard panel overlay. FP rank determines the payout (Section 3.9). FP rank is visible in real-time, creating tension as events shift the standings.

---

#### Raid Points (RP)

**Source:** In-arena RPG actions. RP is earned through combat participation, not NFL picks.
**Nature:** Dynamic, player-skill-influenced. Active play increases RP.

**RP Generation Table:**

| Action | RP Earned |
|--------|-----------|
| Kill Shot (final blow on Small Mob) | 5 RP |
| Kill Shot (final blow on Medium Mob) | 12 RP |
| Kill Shot Streak (3 consecutive Kill Shots) | +10 RP bonus |
| Quest Completed | 25 RP |
| Heal applied to an ally hero (Healer class) | 3 RP per 10 HP healed |
| Shield applied to an ally hero (Tank class) | 2 RP per 10 shield absorbed |
| Survival round while not dead | 1 RP per data beat survived |
| Boss below 50% HP while hero is alive | +2 RP per beat (bonus for being present) |

**RP Post-Raid Conversion:**
At raid end, all earned RP converts to XP for the hero used in that raid. RP earned during death periods (Section 3.5) is blocked — dead heroes do not generate RP.

**Contribution Ranking:**
A secondary ranking displayed in the HUD combines FP and RP into a weighted Contribution Score. This is the "overall performance" metric, distinct from the pure FP payout rank.

```
Contribution Score = (FP_raw × FP_weight) + (RP_total × RP_weight)
```

Default weights: FP_weight = 0.7, RP_weight = 0.3. (Tunable — see Section 7.)

---

### 3.5 Death and Respawn

Heroes have HP. Mob attacks deplete HP over time. If a hero's HP reaches zero, the hero dies and a respawn timer begins. Death is a meaningful penalty but not a run-ender.

**Hero HP by Class:**

| Class | Max HP | Base Armor |
|-------|--------|------------|
| Warrior | 200 | 15% damage reduction |
| Mage | 100 | 0% |
| Cleric | 150 | 5% |
| Rogue | 130 | 8% |
| Hybrid | 160 | 10% |

**Death Rules:**
- When hero HP reaches 0, the death animation plays (hero falls, platform dims).
- Respawn timer begins: **2 data beats** for the first death, **3 data beats** for the second and subsequent deaths in the same raid.
- During the death period:
  - Hero deals ZERO damage.
  - Hero generates ZERO RP.
  - Hero FP continues accumulating (NFL picks are still resolving — the player's sports knowledge doesn't die with their hero).
  - Hero cannot be targeted by mob attacks.
  - Hero cannot trigger abilities.
- Respawn timer is displayed as a glowing timer ring around the hero's darkened pad.
- On respawn, the hero rises with a flash animation. HP restores to 50% of max. Armor restores to full.
- If the player's hero dies while in the top 3 FP ranking, a special "fallen warrior" visual emote fires — the King Orc laughs and goblins react.

**Death and Payout:**
Death has NO effect on FP accumulation or the payout ranking. The payout is determined purely by NFL pick performance. A player whose hero dies repeatedly but had excellent picks will still rank highly for payout. Death only hurts RP generation (progression) and Contribution Score.

**AI Hero Death:**
AI Raiders follow the same death rules. When prominent AI heroes die, their platforms dim and the arena feels less crowded — visual feedback that the raid is thinning. AI deaths create "breathing room" for the player's hero to land kill shots.

---

### 3.6 Elemental System

The elemental system adds depth to combat interactions without requiring the player to understand it at the prototype stage. It is architected from day one but presented as v2 depth. In prototype, all elements are active but tooltips and explicit counter-type UI are hidden.

**The Four Elements:**

| Element | Primary Effect | Visual | Color |
|---------|---------------|--------|-------|
| Fire | Damage Over Time (DOT) | Flame particles, burn glow | Orange-red |
| Ice | Freeze (mob stops attacking for 2 beats) | Ice crystal overlay | Blue-white |
| Earth | Shield/Defense (damage reduction for 1 beat) | Stone skin texture | Brown-gold |
| Dark | Lifesteal (portion of damage dealt returns as HP) | Dark tendrils, void pulse | Purple-black |

**Element Assignment:**
- Each hero class has an elemental affinity (see Section 3.7).
- Each mob type has an elemental weakness. Small mobs are weak to Fire. Medium mobs are weak to Ice. The Boss cycles through elemental weaknesses by quarter.
- Elemental weakness: +25% damage when attacking a weak element.
- Elemental resistance: -15% damage when attacking an element the mob resists.

**Counter Table:**

| Mob Type | Weak vs | Resistant to |
|----------|---------|--------------|
| Small Mob | Fire | Ice |
| Medium Mob | Ice | Earth |
| Boss Phase 1 | Earth | Dark |
| Boss Phase 2 (rage) | Dark | Fire |

**Implementation Note for v2 UI:** When elemental system is surfaced, add a small elemental badge to each mob sprite and a counter indicator during attacks. For prototype, the math runs silently — players will notice their damage varies but won't know why until v2 explains it. This creates organic discovery.

**Architecture requirement:** Damage calculation must always pass an element parameter through the pipeline even if it has no effect in v1. This prevents a refactor when v2 activates the system.

---

### 3.7 Class Roles and FP Translation

Each class translates the same FP events into different arena actions. This is what makes the class choice meaningful beyond stat differences.

---

#### DPS Class (Warrior, Rogue)

**Role:** Direct damage dealers. Kill shots, burst damage, mob clearing.
**Elemental Affinity:** Warrior = Earth; Rogue = Fire.
**FP Translation:**

- Each FP event fires a direct attack on the frontmost mob row.
- Damage = (FP_raw × class_damage_multiplier) with hero modifiers applied.
- Warrior class_damage_multiplier = 1.0 (balanced)
- Rogue class_damage_multiplier = 0.9 base but every 3rd FP event = Critical (×2.0 multiplier)
- DPS classes target mobs first; overflow damage passes to Boss when no mobs are present.
- Kill Shots are more frequent for DPS classes due to higher single-hit damage.

**RP Sources for DPS:**
- Kill shots (primary RP source)
- Kill shot streaks
- Survival rounds

---

#### Healer Class (Cleric)

**Role:** Sustain. Keeps heroes alive, earns RP from healing, reduces death timer frequency for the whole raid.
**Elemental Affinity:** Ice.
**FP Translation:**

- Each FP event fires a heal instead of an attack. The heal targets the ally hero with the lowest current HP percentage.
- Heal amount = (FP_raw × 8) HP restored. Example: a 6-FP passing TD heals 48 HP.
- Heals apply to AI heroes as well as the player's hero, creating a genuine cooperative moment.
- Cleric ALSO deals reduced damage (FP_raw × 0.4) to the current mob row alongside the heal, so they still contribute to Boss HP depletion.
- Cleric's "Survives One Missed Quest" ability: if the player's first Quest in the raid misses, it does not waste the RP slot — the Cleric's healing focus makes up for the miss with sustain value. Mechanically: the first missed Quest does not reduce Contribution Score.

**RP Sources for Healer:**
- Healing applied (3 RP per 10 HP healed)
- Quest completions
- Survival rounds
- Kill shots (rare, low damage, but still possible)

---

#### Tank Class (Warrior variant — renamed for clarity as "Guardian" in v2)

**Note:** The prototype's Warrior class functions as a hybrid DPS/Tank. A dedicated Tank class is a v2 addition. For prototype, apply these rules to a Warrior with the Shield ability unlocked via item (Section 3.10).

**Role:** Shield application, damage absorption, keeping the raid alive by protecting vulnerable heroes.
**FP Translation (when Shield ability active):**

- Every 3rd FP event fires a shield on the most-recently-damaged ally hero instead of a direct attack.
- Shield absorbs (FP_raw × 6) HP of the next incoming damage. Shields do not stack — a new shield replaces the old one.
- Remaining FP events deal direct damage.

**RP Sources for Tank:**
- Shield absorption (2 RP per 10 shield absorbed)
- Kill shots
- Survival rounds (bonus due to high HP pool)

---

#### Hybrid Class (v2 — architecture defined here)

**Role:** Flexible. Adapts between damage, healing, and shielding based on the raid state.
**FP Translation:** Dynamically assigns FP events based on a priority queue: if an ally hero HP < 40%, next FP event heals; if Boss HP < 20%, next FP event deals bonus damage; otherwise standard damage.

This class is not in the prototype player roster but the FP translation priority queue architecture must be designed into the system from day one to avoid a refactor.

---

### 3.8 Kill Shot System

The kill shot is the moment a hero deals the final point of damage to a mob, dropping its HP to exactly zero (or into negative). It is a distinct mechanical event with its own rewards, visual treatment, and stat tracking.

**Kill Shot Rules:**

1. The kill shot is awarded to the hero whose attack reduced the mob's HP to zero or below in a single event.
2. In the case of simultaneous damage (multiple heroes attack in the same data beat), the kill shot goes to the hero with the highest single-hit damage in that beat.
3. If two heroes deal exactly equal damage in the same beat, the kill shot goes to the hero in the front melee row; if both are in the same row, it goes to the hero with the higher current FP rank.

**Kill Shot Rewards:**

| Mob Type | RP Bonus | Visual |
|----------|----------|--------|
| Small Mob Kill Shot | 5 RP | Yellow flash, "+KILL SHOT" floating text |
| Medium Mob Kill Shot | 12 RP | Orange explosion, "+KILL SHOT" text with star burst |
| Kill Shot Streak (3 in a row) | +10 RP additional | Full-arena brief flash, "STREAK!" text, goblins cheer |

**Kill Shot Ability Trigger:**
Certain item effects (Section 3.10) trigger on kill shots. For example: a "Headhunter's Crown" head item might restore 15 HP on every kill shot. The kill shot event must broadcast a `KillShotEvent` to all equipped item listeners.

**Kill Shot Tracking:**
Kill shots per hero are tracked as a raid stat. The results screen shows total kill shots alongside damage dealt, FP earned, and final rank. Kill shots are also tracked in the hero's lifetime stats for meta progression display.

**No Kill Shot Sniping Mitigation:**
High-FP events from a single player dominating kill shots creates a rich-get-richer dynamic. Mitigation: kill shot RP value diminishes after 5 consecutive kill shots by the same hero in a single wave (streak resets on wave clear, not per mob). After 5, each additional kill shot in that wave earns 50% RP until the wave ends.

---

### 3.9 Entry Fee and Payout Economy

The entry fee system is the simulated economy that gives the FP ranking stakes beyond a leaderboard position. It creates the "sportsbook side" of RaidBall without using real money in the prototype.

**Entry Fee:**
- Cost per raid: $10 (simulated currency)
- Player starting balance: $50
- 20 raiders enter each raid: 1 player + 19 AI raiders
- Total pot per raid: 20 × $10 = $200

**Payout Structure (top 5 by FP rank):**

| FP Rank | Payout | Net Gain/Loss |
|---------|--------|--------------|
| 1st | $80 | +$70 |
| 2nd | $50 | +$40 |
| 3rd | $30 | +$20 |
| 4th | $25 | +$15 |
| 5th | $10 | $0 (entry fee returned) |
| 6th–20th | $0 | -$10 |

**Economy Math Verification:**
Pot = $200. Payouts = $80 + $50 + $30 + $25 + $10 = $195. The remaining $5 is the house rake — this is intentionally built in to create long-term economic sustainability in the real-money version. For prototype, the $5 difference is displayed as "Arena Fees" in the results screen.

**Balance on Zero:**
If the player's balance drops to $0 (they cannot afford the $10 entry fee), they receive a free re-entry with $10 to their balance and a one-time "Goblin Bail-Out" narrative moment where the goblins in the stands throw coins onto the arena floor. This prevents dead-end states in the prototype. Maximum 3 bail-outs per session. After 3, prompt to reset.

**AI Raider Balances:**
AI raiders each have a simulated starting balance. They always enter every available raid. Their balance fluctuates based on their randomized FP performance. This is a background simulation that creates the impression of a persistent competitive field. AI balances reset to $50 at session start.

**Prototype Display:**
The player's balance is shown in the main menu lobby. During the pre-raid lobby, the pot amount ($200) and entry fee ($10) are displayed prominently. The payout structure is displayed as a static table in the pre-raid lobby: "1st: $80 — 2nd: $50 — 3rd: $30 — 4th: $25 — 5th: $10." After the raid, the results screen shows the player's final FP rank, payout received (or $0), and updated balance.

---

### 3.10 Hero Leveling and Item Slots

Hero leveling is the long-arc progression system. It converts raid performance into permanent hero growth, creating a reason to return week over week and a sense that time invested in RaidBall builds something durable.

**RP-to-XP Conversion:**
At raid end, total RP earned during the raid converts 1:1 to XP on the hero used.

```
XP_gained = RP_earned_this_raid
```

RP earned during death periods is excluded (blocked at source — dead heroes generate no RP, so no additional exclusion calculation is needed).

**Hero Level Caps and XP Requirements:**

| Level | XP Required (Cumulative) | Unlock |
|-------|--------------------------|--------|
| 1 → 2 | 500 XP | Head Slot |
| 2 → 3 | 1,200 XP | Chest Slot |
| 3 → 4 | 2,000 XP | (No unlock — milestone only) |
| 4 → 5 | 3,200 XP | Legs Slot |
| 5 → 6 | 4,800 XP | (No unlock) |
| 6 → 7 | 6,800 XP | (No unlock) |
| 7 → 8 | 9,200 XP | Pet Slot |
| 8 → 9 | 12,000 XP | (No unlock — cap imminent) |
| 9 → 10 | 15,000 XP | Prestige Badge (cosmetic) |

**Hero Independence:**
Each hero has its own XP pool and level. Playing Warrior does not advance Mage. The hero selection screen shows each hero's current level and XP progress bar. This creates an investment identity per class — players who have leveled their Warrior to 7 feel reluctant to switch to Mage (zero level), which is intentional retention mechanics.

**Item Slots:**

| Slot | Unlock Level | Description |
|------|-------------|-------------|
| Head | 2 | Helmet-type item. Typically affects RP generation or kill shot bonuses. |
| Chest | 3 | Armor-type item. Typically affects HP, defense, or damage modifiers. |
| Legs | 5 | Boot-type item. Typically affects mobility-flavored effects: speed of ability triggers, initiative on kill shots. |
| Pet | 8 | Companion. Can have active ability or passive aura. Visual flair (floats beside hero). |

**Item Passive Effects (examples for prototype — tunable via JSON):**

| Item Name | Slot | Effect |
|-----------|------|--------|
| Iron Skullcap | Head | +3 RP per kill shot |
| Headhunter's Crown | Head | Restore 15 HP on kill shot |
| Raider's Breastplate | Chest | +8% damage reduction |
| Berserker Plate | Chest | +15% damage dealt, -10% HP max |
| Sprinter's Boots | Legs | Kill shot streak resets after 4 kills instead of 3 |
| Shadow Greaves | Legs | +2 RP per survived data beat |
| Goblin Familiar | Pet | Once per raid: taunts one mob row (mobs stop attacking for 1 beat) |
| Spectral Wolf | Pet | Passive lifesteal aura: 5% of damage dealt heals hero |

**Item Acquisition (Prototype):**
Items drop as rewards from raid completion. Drop chance: base 20% per raid, +5% for each placement in top 5 FP rank. Items are drawn from a loot table filtered by the hero class used. Rarity tiers: Common (60%), Rare (28%), Epic (10%), Legendary (2%). A pity timer guarantees at least one Rare or higher drop every 5 raids without a Rare.

**Items DO NOT affect stats that change the FP calculation.** Items only affect RP generation, HP, damage multipliers in the arena, and kill shot mechanics. FP is purely your NFL picks — items can never make bad picks perform better.

---

### 3.11 Second Screen Engagement

This section addresses a core design challenge specific to NFL Sundays: engagement during commercial breaks, halftimes, and low-scoring stretches. The raid is not a 4-hour continuous event — it is punctuated by long periods where nothing happens in the NFL data. The arena must fill this time with enough activity that players keep the app open and occasionally glance at it.

**EXPLORATION FLAG: The mechanics in this section are exploratory. The prototype will test which of these engagement hooks work. All four subsystems are designed here but only one or two should be fully implemented in v1. Playtest data determines which to invest in further.**

---

#### 3.11.1 Tap Rewards (Active Watching Reward)

**Concept:** During between-beat windows, occasional interactive moments appear that reward players who are actively watching.

**Mechanic:**
- With a 15–25% probability per between-beat window, a "tap reward" prompt appears somewhere on screen.
- The prompt is subtle — a glowing coin on the arena floor, a goblin holding up a sign with a question mark, or a small chest landing in the crowd.
- Player has 8 seconds to tap/click it.
- Reward: 10–30 RP bonus, or a small FP multiplier for the next data beat.
- No penalty for missing. Passive players are not penalized; active players get occasional bonuses.
- Spawn rate caps at 2 per data beat window to avoid overwhelming the screen.

**Design Rationale:** Satisfies the active-watching fantasy ("I'm in control of my raid even between plays") without punishing passive play. Based on idle game research: brief active moments in passive systems dramatically increase session length without increasing cognitive load.

---

#### 3.11.2 Halftime Mini-Games

**Concept:** NFL halftime is 15–20 minutes of real time. The app offers optional mini-games during this window.

**Halftime Mini-Game Menu (appears automatically at the halftime data marker):**

- **Prediction Challenge:** 3 quick-fire second-half predictions with multiple choice answers. "Which team scores first in the second half? A / B / Too close to call." Each correct prediction earns 50 RP. All three take under 60 seconds.
- **Goblin Trivia:** The King Orc poses an NFL trivia question voiced by a goblin herald. Correct answer: 75 RP. Wrong: no penalty. Question is thematic to current week's matchups.
- **Arena Challenge:** A 30-second arcade mini-game where the player's hero fights a wave of goblins (no NFL data, pure tap mechanics). Mobs spawn fast, kills earn RP. Leaderboard shows how other raiders scored.

**Halftime mini-games are always optional.** Players who want to check their phone or get snacks are not penalized. The mini-game button persists for the entire halftime window and disappears when second half data resumes.

---

#### 3.11.3 Goblin Comedy System

**Concept:** The goblins in the stands are the arena's personality engine. They make the arena feel alive during every second of the experience, but especially during downtime.

**Goblin Cast:**
Six named recurring goblins live permanently in the stands. They have consistent positions and distinct visual designs:

| Goblin | Position | Personality | Trigger Behavior |
|--------|----------|-------------|-----------------|
| Grudnuk | Front row left | Overly excited, big sign holder | Leaps up on every big hit, sign reads current top raider's name |
| Skeevix | Vendor aisle | Greedy snack vendor | Waddles through stands selling "Dungeon Dogs," drops items when startled |
| Zortch | Top row center | Grumpy and dismissive | Waves hand dismissively at bad plays, cheers sarcastically |
| Pip | Next to King Orc throne | The herald, tiny horn | Blows horn for big events, gets knocked off perch by King Orc's armrest slam |
| Wrenk | Front row right | Cheerleader with pom-poms | Leads crowd chants, does backflips on big moments |
| Glumtoe | Underneath stands | Maintenance goblin | Only visible through a crack; reacts to events by poking head out |

**Goblin Animation Triggers:**

| Event | Goblin Reaction |
|-------|----------------|
| 10+ FP event (big TD) | All goblins stand and cheer. Grudnuk waves sign. Wrenk backflip. |
| Turnover / Curse | Goblins boo. Zortch waves hand. Skeevix drops his snacks. |
| Hero death (player) | King Orc laughs. Pip blows sad trombone horn. Goblins point and jeer. |
| Kill Shot Streak | Wrenk leads chant. Grudnuk's sign updates to streak count. |
| Boss below 30% HP | Goblins get nervous. Stop cheering. Skeevix hides behind seat. |
| Boss defeat | Full goblin riot: confetti, horn blowing, Skeevix falls off stand. |
| No events for 30+ seconds | Goblins entertain themselves: Grudnuk and Zortch argue, Pip falls asleep. |
| Halftime | Goblins perform a brief halftime skit: Skeevix tries to sell food to Zortch who refuses. |

**Goblin Comedy Tone:** The goblins are the arena's warmth. They are not mean-spirited or punishing toward the player — they are the enthusiastic crowd that makes the player feel like they are performing for an audience. The player should grow to recognize and like them. By week 3, players should be saying "Skeevix fell again" with affection.

---

#### 3.11.4 The King Orc

**Concept:** The King Orc is the "house" — the entity who set the Boss HP, collected the entry fees, and wants the Boss to win. He is the character players love to hate. He is nervous when things go well for the raiders and delighted when the Boss is ahead.

**King Orc Reaction States:**

| Arena State | King Orc Reaction |
|-------------|------------------|
| Boss HP > 70% | Smug. Leans back, arms crossed, goblet in hand. Occasionally toasts the Boss. |
| Boss HP 50–70% | Attentive. Leans forward slightly. Sets down goblet. |
| Boss HP 30–50% | Concerned. Stands up briefly. Gestures toward the Boss. Pip blows a warning note. |
| Boss HP < 30% | Panicked. Paces behind throne. Shakes fist at goblins. |
| Boss HP < 10% | Fury. Stands on throne, bellows (text bubble: "IMPOSSIBLE!"). |
| Boss defeated | Rage quit animation: throws goblet, storms off throne, Pip runs after him. |
| Hero dies | Throws head back laughing. Slaps armrest. Pip is knocked off perch. |
| Kill Shot Streak | Points at the player's hero, shakes head. Clearly upset. |
| Player is in 1st FP | Stares directly at player's hero. Chin resting on fist. Unhappy. |
| Player is in last FP | Laughs condescendingly. Points down at the arena. |

**King Orc Design Goal:** The player should want to defeat the Boss partly to spite the King Orc. Every time they see him worried, it reinforces that they are winning. When they see him laughing after a death, they want revenge. He is the antagonist — not evil, just greedy and condescending — and every player fantasy includes making him regret setting the Boss HP.

---

### 3.12 Fast Forward Speed Control

Fast forward allows players to experience a full NFL Sunday in a condensed session. The prototype supports 1x, 2x, 4x, and 8x speeds.

**Speed Rules:**

| Speed | Events Playback | Cadence Interval | Animation Duration | Use Case |
|-------|----------------|------------------|--------------------|----------|
| 1x | Real-time with delays | 20–30 seconds | Full (5–6 sec beat) | Active watching |
| 2x | 2× compressed | 10–15 seconds | 60% of full | Watching but moving it along |
| 4x | 4× compressed | 5–8 seconds | 30% of full | Skimming, getting to results |
| 8x | 8× compressed | 2–4 seconds | 15% of full | Purely results-oriented |

**Speed Rules:**
1. All 6-step beat events still fire at every speed. No events are skipped. The same damage, FP, and RP values are generated regardless of speed.
2. Only animation duration and cadence interval compress. The math is identical at all speeds.
3. Goblin animations are abbreviated but still play at 4x and 8x. At 8x, goblins play only 1-frame reactions (quick flash of the reaction pose).
4. King Orc reactions are abbreviated at 4x and skipped at 8x (he still changes states; the animation just doesn't play).
5. Fast forward can be changed at any time during the raid. Speed changes take effect at the next beat.
6. Tap rewards (Section 3.11.1) still appear at 2x but window is 4 seconds instead of 8. At 4x and 8x, tap rewards are disabled — the cadence is too fast for reliable interaction.
7. Halftime mini-games pause fast forward: the speed drops to 1x when a halftime mini-game is active. It resumes at the previously set speed when the mini-game is dismissed.

---

### 3.13 Boss Rage Phase

The Boss has a standard combat phase and a rage phase. The transition at 30% HP creates a notable escalation moment — a visual, auditory, and mechanical shift that signals the raid's climax.

**Boss HP Structure:**
Boss HP is set based on total expected damage from all 20 raiders across a full NFL Sunday game slate. The default value for the prototype is calculated so that the Boss has approximately 30–40% HP remaining at halftime and is defeated (or barely survives) by the end of the final slate game.

See Section 4 for the Boss HP calibration formula.

**Standard Phase (Boss HP > 30%):**
- Boss animates with a slow idle: breathing, occasional weapon raise.
- Boss deals no damage to heroes. (Prototype: Boss is passive in standard phase.)
- Boss HP bar displays in red above the arena.
- Visual: The Boss's eyes are normal color (glowing amber).

**Rage Phase Trigger (Boss HP ≤ 30%):**
The rage phase triggers when Boss HP drops to or below 30% of max HP.

**Trigger Sequence:**
1. Screen shake: 0.5 seconds of camera shake.
2. Boss visual shift: Body shifts to red-orange tint. Eyes turn bright red. Particle effects (embers, dark energy) erupt from Boss.
3. Display panels flash red: "BOSS ENRAGED — DANGER" text.
4. King Orc reaction: King Orc stands, gestures at the Boss, looks hopeful.
5. Goblins scatter: brief chaos animation — some fall off stands, some hide.
6. Audio cue: Heavy bass rumble, then a roar.

**Rage Phase Mechanics:**
- Boss begins actively attacking heroes. This is the prototype's introduction of Boss attacks.
- Boss attack: Targets a random hero (weighted toward melee row, 70% melee / 30% ranged).
- Boss attack triggers on every data beat (not between beats — mob attacks handle between-beat damage).
- Rage phase attack damage: 25 HP per hit (before armor reduction).
- Bosss attack visual: Red energy beam from Boss to targeted hero. Distinct from mob attacks (which are melee swings).
- The mob wave system pauses during rage phase: no new mob waves spawn. Existing mobs continue attacking until cleared.
- Rage phase creates a "final sprint" dynamic: the raid is close to ending, Boss is more dangerous, goblins are panicking, King Orc is sweating. The emotional arc peaks here.

**Second Rage Threshold (optional, v2):**
At 15% Boss HP, consider a "death throes" phase with AoE attacks. Not in prototype. Architecture must not prevent this addition.

---

### 3.14 NFL Sunday Timeline

The raid maps to a real NFL Sunday's structure. Understanding this timeline is essential for tuning the cadence and ensuring the raid feels paced across a full day, not just a single game.

**NFL Sunday Slate Structure:**

| Slot | Real Time (ET) | Game Duration | RaidBall Equivalent |
|------|---------------|---------------|---------------------|
| Early Slate | 1:00 PM – 4:30 PM | ~3.5 hrs | First portion of mob waves, early Boss damage |
| Late Afternoon Slate | 4:25 PM – 8:00 PM | ~3.5 hrs | Mid-raid, Boss approaches 50% HP |
| Sunday Night Football (SNF) | 8:20 PM – 11:30 PM | ~3.5 hrs | Rage phase, final sprint, Boss defeat/survival |

**Raid Pacing by Slot:**

**Early Slate (Waves 1–3):**
- Scoring events from 4–7 simultaneous early games create a dense stream of FP events.
- Small mob waves are the active combat hazard.
- FP rankings shift rapidly as different players' picks perform.
- The "morning momentum" beat: whoever has the best early-game picks takes an early lead.
- Prototype uses Weeks 1–4 historical data; all three slots are represented.

**Afternoon Slate (Waves 4–6):**
- Early games end. A natural lull occurs as early-slate players' weapons go cold.
- FP rankings stabilize briefly, then shift as afternoon games begin.
- Medium mobs appear. Combat difficulty increases.
- Halftime of early games created the halftime mini-game window.
- The "comeback window": players with heavy afternoon picks begin climbing the FP ranking.

**Sunday Night Football — The Final Push:**
- SNF is the last game of the day. It is the only game with action. All 20 raiders watching the same game creates a "shared moment" feeling.
- Boss is typically in or near rage phase by the SNF kickoff.
- SNF scoring events have outsized drama: every TD feels like a raid event because there is no other action to dilute it.
- Players who loaded up on SNF players are either the comeback heroes or the desperate gamblers.
- The raid ends when the final SNF scoring event processes. If Boss HP > 0, Boss survives and no one gets the victory bonus XP. If Boss HP ≤ 0, Boss was defeated.

**Timeline Display in Arena:**
A small "Sunday Timeline" indicator in the HUD shows the current game slot. As the early slate, afternoon slate, and SNF progress, a subtle progress bar moves. This makes the full-day scope visible without cluttering the screen.

**Prototype Mode — Compressed Historical Playback:**
In the prototype, all three slates are simulated from historical Week 1–4 data. The player selects which week to simulate. The compressed playback preserves the timeline structure: early events, a halftime pause, afternoon events, SNF climax. The compression just removes real-time waiting — the events play at 1x/2x/4x/8x speed but in correct chronological order.

---

## 4. Formulas

### 4.1 Damage Formula

All damage dealt by a hero to mobs or the Boss flows through a single calculation:

```
Damage = Base_FP × Class_DMG_Multiplier × Elemental_Modifier × Crit_Multiplier × Item_Modifier

Where:
  Base_FP             = Raw FP value of the scoring event (range: 1–6)
  Class_DMG_Multiplier = Class-specific constant:
                         Warrior = 1.0
                         Rogue   = 0.9 (base), 1.8 (on crit beat)
                         Cleric  = 0.4
                         Mage    = 1.2 (QB events), 0.7 (non-QB events)
  Elemental_Modifier  = 1.25 (weak), 1.0 (neutral), 0.85 (resistant)
  Crit_Multiplier     = 2.0 if Rogue every-3rd-event crit fires; else 1.0
  Item_Modifier       = 1.0 + sum of all equipped item damage modifiers (range: 0–0.4)

Example:
  Mahomes 44yd TD pass → Base_FP = 6
  Mage class, QB event → Class_DMG_Multiplier = 1.2
  Small Mob (weak to Fire) → player is Mage (Ice) → neutral → Elemental_Modifier = 1.0
  No crit → Crit_Multiplier = 1.0
  Berserker Plate equipped (+15% damage) → Item_Modifier = 1.15
  Damage = 6 × 1.2 × 1.0 × 1.0 × 1.15 = 8.28 → rounds to 8
```

**Rounding Rule:** All damage values round to the nearest integer. Minimum damage is 1 (cannot deal 0 damage from a positive FP event unless a special rule explicitly states zero).

---

### 4.2 Heal Formula (Healer Class)

```
Heal_Amount = Base_FP × HEAL_COEFFICIENT

Where:
  Base_FP          = Raw FP value of the scoring event (range: 1–6)
  HEAL_COEFFICIENT = 8 (tuning knob — see Section 7)

Example:
  6-FP passing TD → Heal = 6 × 8 = 48 HP restored to lowest-HP hero
```

---

### 4.3 Shield Formula (Tank / Guardian)

```
Shield_Amount = Base_FP × SHIELD_COEFFICIENT

Where:
  SHIELD_COEFFICIENT = 6 (tuning knob — see Section 7)

Example:
  3-FP field goal event → Shield = 3 × 6 = 18 HP of damage absorption
```

---

### 4.4 Contribution Score Formula

```
Contribution_Score = (FP_raw_total × FP_WEIGHT) + (RP_total × RP_WEIGHT)

Where:
  FP_raw_total = Sum of all raw FP earned this raid (not ×10 display value)
  RP_total     = Sum of all RP earned this raid (excluding death periods)
  FP_WEIGHT    = 0.7 (default)
  RP_WEIGHT    = 0.3 (default)

Example:
  FP_raw_total = 85, RP_total = 210
  Score = (85 × 0.7) + (210 × 0.3) = 59.5 + 63 = 122.5
```

---

### 4.5 Boss HP Calibration Formula

Boss HP is set so that the raid is compelling — not trivially easy (Boss dies in first quarter) or impossible (Boss ends at 50% HP).

**Target:** Boss HP reaches ~30% (rage phase threshold) at the start of SNF. Boss is defeated by the end of SNF in ~75% of simulated raids.

```
Boss_HP_Target = Average_Total_Raid_Damage × 0.75 / (1 - RAGE_THRESHOLD)

Where:
  Average_Total_Raid_Damage = Average sum of all 20 raiders' damage over a full Sunday
  0.75                      = We want Boss to survive to ~75% damage dealt before HP is gone
                              (this puts the rage phase at correct timing)
  RAGE_THRESHOLD            = 0.30

Calibration procedure:
  1. Run 100 simulated raids with historical Week 1 data.
  2. Calculate average total damage across all 100 simulations.
  3. Apply formula to determine Boss_HP_Target.
  4. Adjust by ±10% based on playtest feedback.

Prototype starting value: Boss_HP = 1000 (subject to calibration)
```

---

### 4.6 XP Curve Formula

```
XP_required(level) = BASE_XP × level^XP_EXPONENT

Where:
  BASE_XP      = 500
  XP_EXPONENT  = 1.35

Level  | Formula Result | Rounded Value
1 → 2  | 500 × 1^1.35  = 500           | 500 XP
2 → 3  | 500 × 2^1.35  = 500 × 2.55   = 1,275 → 1,200 (rounded for pacing)
3 → 4  | 500 × 3^1.35  = 500 × 4.17   = 2,085 → 2,000
4 → 5  | 500 × 4^1.35  = 500 × 6.15   = 3,075 → 3,200
5 → 6  | 500 × 5^1.35  = 500 × 8.47   = 4,235 → 4,800 (tuned up — slot unlock pacing)
```

Note: Values are design-tuned around the formula, not strictly derived. The formula provides the shape; the designer tunes the exact values at item unlock levels (2, 3, 5, 8) to ensure those milestones feel meaningful without being excessively grindy.

**Target time-to-unlock:** A player earning average RP per raid should unlock their first item slot (Level 2, 500 XP) after 2–3 raids. Pet slot (Level 8, 9,200 XP cumulative) should require approximately 15–20 raids of active play.

---

### 4.7 Item Drop Rate with Pity Timer

```
Base_Drop_Chance = 0.20 (20%)
Rank_Bonus       = 0.05 per placement in top 5 (5th = +0.05, 1st = +0.25)
Effective_Chance = min(Base_Drop_Chance + Rank_Bonus, 0.60)

Pity Timer:
  After 5 consecutive raids with only Common drops (or no drop), the next drop
  is guaranteed Rare or higher.
  Pity resets after any Rare or higher drop.

Rarity Weights (after pity is not active):
  Common    = 60%
  Rare      = 28%
  Epic      = 10%
  Legendary = 2%

Rarity Weights (pity timer active):
  Common    = 0%
  Rare      = 70%
  Epic      = 25%
  Legendary = 5%
```

---

## 5. Edge Cases

### 5.1 Zero FP Events in a Data Beat

**Situation:** A data beat fires but no scoring events occurred for any of the player's weapons.

**Resolution:** The beat still fires through all 6 steps. Steps 3, 4, and 5 are empty (no animations, no damage numbers, no abilities trigger). Step 2 updates the display panels with a "Quiet period — no scoring" message. Mob attacks still tick between beats. Goblins play their idle animations. The beat is acknowledged but visually minimal. The King Orc yawns.

---

### 5.2 Simultaneous Kill Shot — Exact Tie

**Situation:** Two heroes deal exactly equal damage to the same mob in the same data beat, dropping it to zero.

**Resolution:** Kill shot is awarded to the hero in the melee row (frontmost position). If both heroes are in the same row, award to the hero with higher current FP rank. If FP rank is also tied (extremely unlikely), award randomly with 50/50 roll. Log the tie in debug mode.

---

### 5.3 Hero Dies During Rage Phase

**Situation:** A hero is killed by a Boss rage attack. The hero was the player's hero.

**Resolution:** Standard death rules apply (Section 3.5). Respawn timer begins. FP continues accumulating. The visual treatment escalates: the King Orc reacts with extended celebration animation. The goblin crowd jeers more intensely. The player sees the respawn timer and knows they are missing RP. This is an intentional high-stakes moment.

---

### 5.4 All Heroes Dead Simultaneously

**Situation:** Multiple heroes die in the same data beat, and respawn timers are not yet expired when the next beat fires. Theoretically, all heroes could be dead simultaneously.

**Resolution:** The raid does not end if all heroes are temporarily dead. The raid continues: mobs stop attacking (no valid targets), the Boss pauses, data beats continue processing FP but all damage is zero. Heroes respawn on their individual timers. The arena displays a "Raiders Down" overlay. No rage quit. The game cannot end in a wipe — only the Boss defeat or the end of NFL data ends the raid.

---

### 5.5 Boss HP Drops Below Zero

**Situation:** A data beat deals more damage than the Boss's remaining HP, pushing HP into negative values.

**Resolution:** Boss HP is floored at 0. The kill shot on the Boss is awarded to the hero whose attack dealt the final positive damage (the attack that started when Boss HP was still > 0 and ended it). Negative overflow is discarded. Boss death sequence triggers immediately.

---

### 5.6 Player Balance Drops to Zero

**Situation:** The player loses enough raids to deplete their simulated $50 starting balance.

**Resolution:** Goblin Bail-Out activates (Section 3.9). Maximum 3 bail-outs per session. After 3 bail-outs, display the "Season's End" screen with the option to reset the season (restoring $50 balance and clearing hero item slots) or continue watching raids without the entry fee system active (exhibition mode). Exhibition mode has no payout but full RP/XP generation.

---

### 5.7 FP Ranking — Perfect Tie Between Two Raiders

**Situation:** Two raiders have exactly the same cumulative raw FP total at the end of the raid.

**Resolution:** Both raiders share the higher rank. Both receive the higher payout. The pot absorbs the additional cost (covered by the $5 house rake and any rounding). If both are tied at 5th place, both receive $10. If the pot cannot cover both payouts, split the combined payout amount equally. Log the tie.

---

### 5.8 Quest Completed During Hero Death

**Situation:** A Quest condition is satisfied (NFL event fires) while the player's hero is dead.

**Resolution:** Quest completion is registered. The quest-complete visual fires (burst effect) but the hero does not animate. The RP bonus from quest completion is blocked during death (consistent with all RP being blocked during death). FP from the associated scoring event still accumulates normally. The quest-complete RP is not retroactively awarded on respawn — it is lost for that death period.

---

### 5.9 NFl Data Has More Events Than Expected

**Situation:** Historical data for a given week has significantly more scoring events than average (high-scoring Sunday), causing the Boss to die very early.

**Resolution:** The Boss HP calibration formula (Section 4.5) uses average damage, so some weeks will be above average. If the Boss dies before SNF begins, the raid continues in "Bonus Round" mode: the Boss is replaced by an Elite Mob (same HP as a fresh medium wave), and defeating it earns bonus RP. The pot payout still triggers at the normal end time (end of SNF data). This ensures high-scoring weeks are fun rather than anticlimactic.

---

### 5.10 Fast Forward + Tap Rewards

**Situation:** Player is at 4x or 8x speed and tap rewards would normally spawn.

**Resolution:** Tap rewards are disabled at 4x and 8x speeds (Section 3.12). The reward spawn logic checks current speed before spawning. No catch-up mechanic is needed — the player who chooses high speed is trading engagement mechanics for time efficiency, which is an explicit design trade-off.

---

## 6. Dependencies

### 6.1 Systems This Document Depends On

| System | Dependency | Data Flow Direction |
|--------|-----------|---------------------|
| `damage-system.md` | Damage formula execution, elemental modifier lookup, kill shot event broadcasting | Arena → Damage System (sends event parameters, receives resolved damage value) |
| `xp-level-system.md` | RP-to-XP conversion, level-up triggers, item slot unlock events | Arena → XP System (sends RP total on raid end, receives level-up notifications) |
| `wave-spawner.md` | Mob wave generation, mob HP initialization, row management | Arena → Wave Spawner (sends wave-clear events, receives next-wave mobs) |
| `hero-system.md` | Hero HP tracking, class modifier lookup, death state management | Arena ↔ Hero System (bidirectional: arena sends damage events, hero system sends death/respawn events) |
| `ability-system.md` | Class ability triggers (heal, shield, crit), item passive triggers | Arena → Ability System (sends FP event as trigger input, receives ability resolution) |
| `config-loader.md` | Loading raid JSON, weapon tables, quest definitions, tuning values | Arena reads config on scene init |
| `scene-manager.md` | Scene transitions (lobby → arena → results) | Arena sends "raid complete" event to scene manager |

### 6.2 Systems That Depend On This Document

| System | What They Consume from Raid Arena |
|--------|----------------------------------|
| `hud.md` | FP rank, RP total, hero HP, Boss HP, death timer, speed control state |
| `loot-pickup-system.md` | Raid completion event (for drop roll trigger), final FP rank (for drop rate modifier) |
| `isometric-renderer.md` | Arena layout coordinates, mob row positions, hero pad positions, Boss anchor |
| `wave-spawner.md` | Uses arena layout zones to know where to spawn mobs and what the mob platform dimensions are |
| `economy-system` (future) | Final FP rank → payout calculation, balance update |

### 6.3 Data Files Required

| File | Purpose |
|------|---------|
| `public/data/nfl-weekN-2024.json` | NFL scoring events, player stats, timestamps |
| `public/data/heroes.json` | Class stats, multipliers, elemental affinities |
| `public/data/items.json` | Item definitions, slot types, passive effects |
| `public/data/quests-weekN.json` | Quest conditions, costs, RP rewards |
| `public/data/mobs.json` | Mob types, HP, attack damage, RP values, elemental weaknesses |
| `public/data/boss.json` | Boss HP (or calibration parameters), rage threshold, attack damage |
| `public/data/economy.json` | Entry fee, payout structure, starting balance, bail-out rules |
| `public/data/goblins.json` | Goblin cast definitions, animation triggers, reaction mappings |

---

## 7. Tuning Knobs

All values in this section must live in external JSON config files under `public/data/`. No tuning value may be hardcoded.

### Feel Knobs (moment-to-moment experience)

| Knob | Location | Default | Safe Range | Effect |
|------|----------|---------|------------|--------|
| `beat_animation_duration_1x` | `raid-config.json` | 5.5 seconds | 3–8 seconds | Duration of the 6-step beat at 1x speed. Shorter = snappier; longer = more dramatic. |
| `tension_pause_duration` | `raid-config.json` | 1.5 seconds | 0.5–3 seconds | The "breath" between beat resolution and next beat. Affects pacing feel. |
| `damage_number_float_height` | `vfx-config.json` | 80px | 40–150px | How high damage numbers float. Affects readability and drama. |
| `screen_shake_intensity` | `vfx-config.json` | 6px | 0–15px | Shake amount on rage phase trigger. 0 disables. |
| `goblin_reaction_frequency` | `goblins.json` | 0.7 | 0.3–1.0 | Probability that a triggered goblin plays its full animation vs abbreviated. |

### Curve Knobs (progression shape)

| Knob | Location | Default | Safe Range | Effect |
|------|----------|---------|------------|--------|
| `xp_base` | `progression.json` | 500 | 200–800 | Base XP for level 1→2. All subsequent levels scale from this. |
| `xp_exponent` | `progression.json` | 1.35 | 1.1–1.6 | Exponential factor for XP curve. Higher = slower leveling at high levels. |
| `heal_coefficient` | `combat.json` | 8 | 4–14 | HP healed per raw FP point. Affects Cleric sustain power. |
| `shield_coefficient` | `combat.json` | 6 | 3–10 | Shield HP per raw FP point. Affects Tank/Guardian ability strength. |
| `fp_weight` | `scoring.json` | 0.7 | 0.5–0.9 | Weight of FP in Contribution Score. Higher = more sports-pick dominant. |
| `rp_weight` | `scoring.json` | 0.3 | 0.1–0.5 | Weight of RP in Contribution Score. Must sum with fp_weight = 1.0. |

### Gate Knobs (pacing and access)

| Knob | Location | Default | Safe Range | Effect |
|------|----------|---------|------------|--------|
| `death_respawn_beats_first` | `combat.json` | 2 | 1–4 | Number of data beats hero is dead on first death. Lower = less punishing. |
| `death_respawn_beats_repeat` | `combat.json` | 3 | 2–5 | Beats dead on second and subsequent deaths. |
| `boss_rage_threshold` | `boss.json` | 0.30 | 0.20–0.45 | Boss HP percentage that triggers rage. |
| `boss_hp_base` | `boss.json` | 1000 | 600–1600 | Starting Boss HP (must be calibrated per data set). |
| `kill_shot_diminish_after` | `combat.json` | 5 | 3–8 | Kill shots in one wave before diminishing returns kick in. |
| `kill_shot_diminish_rate` | `combat.json` | 0.50 | 0.3–0.8 | RP multiplier after diminish threshold. |
| `pity_timer_threshold` | `loot.json` | 5 | 3–8 | Consecutive raids without Rare+ drop before pity activates. |
| `tap_reward_window_seconds` | `engagement.json` | 8 | 4–15 | Seconds the player has to tap a tap reward prompt. |
| `bail_out_max` | `economy.json` | 3 | 1–5 | Max Goblin Bail-Outs per session before exhibition mode activates. |
| `cadence_min_interval` | `raid-config.json` | 15 | 10–25 | Minimum seconds between data beats at 1x. |
| `cadence_max_interval` | `raid-config.json` | 45 | 30–60 | Maximum seconds before a pulse animation fires. |

---

## 8. Acceptance Criteria

### 8.1 Functional Criteria (Does it do the right thing?)

**Arena Layout:**
- [ ] Arena renders in isometric perspective with all zones visible: melee row, ranged row, mob platform, Boss anchor, Entry Door, Display Panels, King Orc throne, Goblin stands.
- [ ] Z-ordering is correct: heroes are never occluded by mobs, mobs are never occluded by the Boss.
- [ ] Player hero pad is visually distinct from AI hero pads.

**Scoring Cadence:**
- [ ] All 6 beat steps fire in sequence on every data beat.
- [ ] Display panels animate and update with event text on Step 2.
- [ ] Hero animations play on Step 3.
- [ ] Damage numbers float and fade on Step 4.
- [ ] Ability animations play after primary damage on Step 5.
- [ ] No damage is applied or RP awarded between beats except mob attack ticks and status effect ticks.

**Dual Point System:**
- [ ] FP values match the NFL scoring event damage table exactly.
- [ ] FP displayed at ×10 raw value on all UI panels.
- [ ] RP is earned for kill shots, heals, shields, quest completions, survival rounds.
- [ ] RP is blocked during hero death periods.
- [ ] FP rank updates in real time on display panels after every beat.

**Death and Respawn:**
- [ ] Hero HP decrements correctly from mob attack ticks.
- [ ] Death triggers at HP = 0.
- [ ] Respawn timer counts in data beats (not wall clock seconds).
- [ ] FP accumulates during death. RP does not.
- [ ] Hero respawns at 50% max HP.

**Kill Shot System:**
- [ ] Kill shot is awarded to the correct hero per the tiebreaker rules.
- [ ] Kill shot RP bonus is applied immediately.
- [ ] Kill shot streak is tracked and resets correctly on wave clear.
- [ ] Diminishing returns apply after the configured threshold.
- [ ] Item kill shot triggers broadcast correctly (`KillShotEvent`).

**Entry Fee and Payout:**
- [ ] Player balance decrements by $10 on raid entry.
- [ ] Pot displays as $200 pre-raid.
- [ ] Final FP rank correctly maps to payout table.
- [ ] Player balance increments by payout amount post-raid.
- [ ] Players ranked 6th–20th receive $0.
- [ ] $5 house rake is displayed as "Arena Fees" on results screen.
- [ ] Goblin Bail-Out activates when balance reaches $0.

**Hero Leveling:**
- [ ] RP converts 1:1 to XP on the correct hero post-raid.
- [ ] XP does not apply to heroes not used in the raid.
- [ ] Level up triggers at correct XP thresholds.
- [ ] Item slots unlock at correct levels (Head: 2, Chest: 3, Legs: 5, Pet: 8).
- [ ] Equipped items apply their passive effects correctly.

**Boss Rage Phase:**
- [ ] Rage phase triggers when Boss HP ≤ 30% of max.
- [ ] Boss visual shift, screen shake, display panel flash all fire on trigger.
- [ ] Boss begins attacking heroes on every data beat after rage trigger.
- [ ] Boss attack damage is correct (25 HP before armor).
- [ ] No new mob waves spawn during rage phase.

**Fast Forward:**
- [ ] All 4 speed settings are selectable and take effect on the next beat.
- [ ] All 6 beat steps still fire at all speeds.
- [ ] Math output (damage, FP, RP) is identical at all speeds.
- [ ] Tap rewards are disabled at 4x and 8x.
- [ ] Halftime mini-games pause speed to 1x.

### 8.2 Experiential Criteria (Does it feel right?)

**Playtest validation targets — these must be verified with human playtesters, not automated tests:**

- [ ] A new player who has never seen RaidBall understands "my NFL picks are fighting the Boss" within 60 seconds of watching the arena.
- [ ] Players spontaneously describe an event during the raid as "my [hero/player] just hit for [amount]" — using possessive language, indicating investment in the outcome.
- [ ] At least 3 out of 5 playtesters express a reaction (verbal or physical) to a Kill Shot Streak event.
- [ ] The King Orc's nervous reaction at low Boss HP causes at least one playtester to smile or comment without prompting.
- [ ] Playtesters who fall to the bottom half of the FP ranking still report wanting to "try again" rather than feeling the session was wasted.
- [ ] The goblin comedy system is mentioned unprompted by at least one playtester in post-session feedback.
- [ ] The transition to Boss rage phase is perceived as a "climax moment" — playtesters increase attention or lean forward.
- [ ] Fast forward at 4x is used by at least one playtester without prompting — the control must be discoverable.
- [ ] Post-session: ask "what would you do differently next raid?" At least 4 out of 5 playtesters have a specific answer involving loadout choices (not just "pick better players") — this validates that the strategic layer is understood.

---

*Document created: 2026-03-25*
*Status: APPROVED — Core Design Spec for Prototype*
*Lead Programmer Reference: All tuning values in Section 7 must live in `public/data/`. All formulas in Section 4 are implementation targets. All functional criteria in Section 8.1 are required for v1 ship.*
