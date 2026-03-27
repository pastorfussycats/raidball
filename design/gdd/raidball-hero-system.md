# RaidBall — Hero System Design Document

**Studio:** illi.gg
**Document Owner:** Game Designer
**Source Concept:** `design/gdd/raidball-concept.md`
**Reference:** `design/gdd/raid-arena.md`
**Status:** APPROVED — Core Design Spec for Prototype
**Date:** 2026-03-25

> **Note on file naming:** The existing `hero-system.md` in this directory belongs to the
> Generational Wealth project (rapture-survivors branch). This document covers the RaidBall
> hero system exclusively and is named `raidball-hero-system.md` to avoid collision.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Player Fantasy](#2-player-fantasy)
3. [Detailed Rules](#3-detailed-rules)
   - 3.1 The Fundamental Budget Rule
   - 3.2 Slot Configuration System
   - 3.3 The 20-Hero Roster
   - 3.4 Hero Slot Configuration Reference
   - 3.5 Balance Analysis — All Heroes Can Spend 20 Points
   - 3.6 Draft Strategy Archetypes
   - 3.7 Element and Role Distribution
   - 3.8 Hero Leveling System
   - 3.9 Item System
   - 3.10 Chest and Reward System
   - 3.11 FP Payout Distribution
   - 3.12 RP Chest Distribution
   - 3.13 Starting Conditions
   - 3.14 Hero Unlock System
4. [Formulas](#4-formulas)
5. [Edge Cases](#5-edge-cases)
6. [Dependencies](#6-dependencies)
7. [Tuning Knobs](#7-tuning-knobs)
8. [Acceptance Criteria](#8-acceptance-criteria)

---

## 1. Overview

The Hero System defines the full roster of 20 playable hero classes in RaidBall, governing hero selection, the slot configuration system, individual hero leveling, item slot progression, item acquisition through chests, and the post-raid reward pipeline. The central mechanic is the **20-Point Budget Rule**: every player receives exactly 20 Raid Points to spend on Weapons (NFL player slots) and Quests (prop bet slots). The hero is always free — it does not cost from this budget. Instead, the hero determines the shape of those 20 points: how many weapon and quest slots exist, what cost cap applies to each slot, and what passive, active, and combo abilities fire during the raid. The strategic depth is in how the player distributes 20 points across their hero's unique slot configuration — concentrating spend on one star player, spreading thin across five cheap picks, or betting heavily on prop outcomes. Heroes also determine element, combat role, and ability identity. Each hero levels independently through Raid Point conversion to XP, unlocking four item slots (Head, Chest, Legs, Pet) over time. Items are class-specific and acquired exclusively through the chest reward system at raid end. Five heroes are available at start (free); fifteen are locked behind gold earnable from raid payouts. All 20 heroes are fully designed from launch so the architecture scales cleanly. Every hero attribute is loaded from `public/data/heroes.json`. No hero attributes are hardcoded.

---

## 2. Player Fantasy

**Primary MDA Aesthetic: Expression**

The hero roster is the game's identity palette. Choosing a hero is not choosing a stat — it is choosing a draft philosophy. The Warlord player says: "Give me five cheap sleepers and let variance reward me." The Duelist player says: "I believe in one man. Everything else is noise." The Shaman player says: "I am going to bet on what happens in this game, not just who scores." These are genuinely different player identities, and the slot configuration system makes each of them mechanically distinct rather than cosmetically different.

**Secondary Aesthetics: Challenge, Discovery, Achievement**

**Challenge:** The loadout screen is the primary strategic layer. Within the structure their hero provides, players make optimization decisions: which cap to fill, which slot to underspend, whether to go max value on quests or weapon talent. The hero does not make the decision for them — it frames the decision space.

**Discovery:** The slot configuration creates emergent strategy that the player discovers through play rather than tutorial. A new Warlord player picking their five cheapest weapons eventually realizes that the cap matters as much as the count — and that a 3-point slot filled with a WR1 in a good matchup routinely outperforms a 7-point slot filled with a disappointing QB. This is systems literacy built through play.

**Achievement:** The leveling system converts every raid into permanent, visible progress. Items acquired through chests add another layer of theorycrafting — an item that fires on kill shots plays very differently on a five-slot Warlord (more kill shots, smaller individual damage) than on a two-slot Duelist (fewer kill shots, larger hits).

**The Roster Design Contract:**

Every hero must have a one-sentence draft strategy that a new player can understand immediately: "Go wide with cheap sleepers," "All-in on one star player," "Bet on the props." If the strategy cannot be stated in one sentence, the design is incomplete. The slot configuration must make that strategy feel mechanically real, not just flavor text.

---

## 3. Detailed Rules

---

### 3.1 The Fundamental Budget Rule

**Every player has exactly 20 Raid Points to spend. Always. Without exception.**

- The hero is free. Hero selection does NOT subtract from the 20-point budget.
- The player allocates their 20 points across weapon slots (NFL player picks) and quest slots (prop bets).
- Each slot has a **cost cap** — the maximum number of points that can be placed in that slot.
- A player may place **any amount from 1 to the slot's cap** in each slot.
- The player must spend **exactly 20 points** before entering the raid. Underspending is not permitted — every point must be allocated.
- The strategy is how to distribute those 20 points given the hero's slot configuration.

**Slot Cost Cap Mechanics:**

- A weapon slot with a cap of 5 accepts any NFL player projected to cost 1–5 points.
- A quest slot with a cap of 3 accepts any prop bet costing 1–3 points.
- NFL player costs are determined by the DFS pricing system (external to this document). Higher-projected players cost more points.
- Prop bet costs are determined by the quest system. Riskier props cost fewer points; safer props cost more.

**Why the Hero Is Free:**

The design goal is pure draft strategy expression. If the hero cost points, the "Wide" hero who gives you five slots would feel like a penalty (you paid for slots you might not fill well). Making the hero free separates the identity decision (who am I?) from the allocation decision (how do I spend my 20 points?). The hero frames the question; the 20 points answer it.

---

### 3.2 Slot Configuration System

Each hero has a **slot configuration** defining:
- Number of weapon slots and their individual cost caps
- Number of quest slots and their individual cost caps
- Total max capacity: the sum of all slot caps (must be >= 20)

**Slot Configuration Design Rules:**

1. Minimum 2 weapon slots on any hero. The raid is about NFL picks — everyone picks at least 2 players.
2. Minimum 1 quest slot on any hero. Everyone makes at least 1 prop prediction.
3. Total slots range from 3 (minimum, very specialized) to 8 (maximum, wide spread heroes).
4. Individual slot caps range from 2 (very restrictive) to 10 (one elite star slot).
5. Total max capacity must be 20–25. At 20, the player must allocate perfectly (every point is meaningful). At 25, there is minor flexibility but players still cannot waste more than 5 points.
6. The "natural spend" — the cost distribution that makes obvious sense given the hero's draft strategy — should total exactly 20.

**Reading a Slot Configuration:**

Example: A hero listed as **W(5/4/3) Q(4/4)** means:
- 3 weapon slots, with caps of 5, 4, and 3
- 2 quest slots, with caps of 4 and 4
- Total max capacity: 5+4+3+4+4 = 20

A player drafting this hero with perfectly filled slots spends exactly 20 points. They could also spend 4+4+3+3+3 = 17... but they must spend 20, so they'd need to adjust upward somewhere. The design intent is that filling each slot to cap is the obvious "correct" spend for a balanced hero.

**Notation Used in This Document:**

- **W(n/n/...)** — Weapon slots with their individual caps, listed largest to smallest
- **Q(n/n/...)** — Quest slots with their individual caps, listed largest to smallest
- **Total Max** — Sum of all slot caps

---

### 3.3 The 20-Hero Roster

All 20 heroes are defined below. Attributes are loaded from `public/data/heroes.json`.

**Attribute Definitions:**

| Attribute | Description |
|-----------|-------------|
| Type | Melee (front row) or Ranged (back row) — determines arena platform position |
| Role | DPS / Tank / Healer / Hybrid — determines FP translation behavior (see raid-arena.md §3.7) |
| Element | Fire / Ice / Earth / Dark — determines elemental mod bonus/penalty vs. mob types |
| Slot Configuration | Weapon slots (W) and quest slots (Q) with individual cost caps per slot |
| Total Max Capacity | Sum of all slot caps — maximum points a player could spend if every slot is capped |
| Passive Ability | Always active from raid start |
| Active Ability | Triggers when the stated condition is met |
| Combo Trigger | Bonus effect when a multi-weapon or multi-quest condition fires in the same data beat |
| Unlock | Free (starter) or Gold cost |
| Draft Strategy | One-sentence description of the intended pick philosophy |
| Flavor Text | Identity statement on the hero select screen |

---

#### FREE HEROES (5)

---

**1. Warlord**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Earth |
| Slot Config | W(4/4/3/3/3) Q(3) |
| Total Max Capacity | 20 |
| Passive | +8% damage from any weapon slot priced at 3 points or below ("value finds a way") |
| Active | Every 5th scoring event — across any weapon — deals +2 bonus damage to all mob rows (wide army, wide effect) |
| Combo Trigger | If 3+ weapon slots score in the same data beat, deal +4 bonus damage to the Boss |
| Unlock | Free (starter hero) |
| Draft Strategy | Go wide with five cheap sleepers — hit your cap on every slot and let variance reward you |
| Flavor Text | "Five blades. Somebody's hitting tonight." |

**Budget Proof:** W(4+4+3+3+3) + Q(3) = 20 exactly at cap. Natural spend: fill every slot to cap. This is the "Wide" archetype — players pick 5 low-cost NFL players hoping multiple hit. The single quest slot keeps quest complexity minimal.

---

**2. Paladin**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | Tank |
| Element | Earth |
| Slot Config | W(5/5/4) Q(3/3) |
| Total Max Capacity | 20 |
| Passive | Base armor is 25% damage reduction (vs. standard melee 15%); excess shield HP carries over to the next beat |
| Active | Every 5th scoring event generates a shield of (FP_raw × 8) HP on the hero with the lowest current HP |
| Combo Trigger | If hero HP drops below 25% of max, the next scoring event fires a 30 HP self-heal instead of its normal damage |
| Unlock | Free (starter hero) |
| Draft Strategy | Balanced distribution — two solid mid-tier players, a reliable third, two safe quest picks |
| Flavor Text | "The last one standing is never the strongest. It's the most prepared." |

**Budget Proof:** W(5+5+4) + Q(3+3) = 20 exactly at cap. The "Balanced" archetype. Three weapon slots at moderate caps invite solid-but-not-elite player picks. Two equal quest slots encourage two safe props.

---

**3. Duelist**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Fire |
| Slot Config | W(10/5) Q(5) |
| Total Max Capacity | 20 |
| Passive | The highest-cost weapon slot deals ×1.5 damage on every scoring event ("star carry bonus") |
| Active | After any scoring event from the 10-point weapon slot with FP_raw >= 6, trigger "Conviction": next event from that same weapon deals ×2.0 damage |
| Combo Trigger | If both weapon slots score in the same data beat, the 5-point slot's damage equals 50% of the 10-point slot's damage that beat (momentum transfer) |
| Unlock | Free (starter hero) |
| Draft Strategy | All-in on one elite star player — spend 10 points on your conviction pick and build around them |
| Flavor Text | "Find the best player on the field and trust them completely." |

**Budget Proof:** W(10+5) + Q(5) = 20 exactly at cap. The "Star" archetype. The 10-point slot is the defining decision — the player must pick one elite, expensive player and commit. The 5-point quest and 5-point second weapon fill the remaining budget.

---

**4. Cleric**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Healer |
| Element | Ice |
| Slot Config | W(4/4) Q(4/4/4) |
| Total Max Capacity | 20 |
| Passive | All FP events from weapon slots generate a heal of (FP_raw × 8) HP applied to the lowest-HP ally hero, in addition to reduced damage (×0.4 multiplier). Heals apply to AI heroes as well as the player's hero |
| Active | Every completed quest generates bonus healing of 20 HP applied to the two lowest-HP heroes ("answered prayer") |
| Combo Trigger | If 2+ quest slots resolve successfully in the same game quarter, all ally heroes gain +5 HP per remaining scoring event that quarter |
| Unlock | Free (starter hero) |
| Draft Strategy | Stack quests — three careful prop predictions plus two solid weapon picks, and keep the raid alive |
| Flavor Text | "Everyone else is fighting. I'm the reason they're still standing." |

**Budget Proof:** W(4+4) + Q(4+4+4) = 20 exactly at cap. The "Quest-Heavy" archetype within the free roster. Two moderate weapon slots plus three quest slots invites deep prop betting engagement. Cleric's quest-triggered healing makes prop accuracy directly relevant to raid survival.

---

**5. Necromancer**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | DPS |
| Element | Dark |
| Slot Config | W(4/3/3/3/3) Q(4) |
| Total Max Capacity | 20 |
| Passive | Turnover events (−4 FP) do not deal negative damage. Instead, each turnover summons a "Revenant" mob that fights for the Necromancer, dealing 3 damage per data beat for 2 beats before disappearing. Maximum 3 active Revenants at once — a 4th summon replaces the oldest |
| Active | When any of the Necromancer's weapons lands the kill shot on a mob, that mob's RP value is doubled for the Necromancer only |
| Combo Trigger | If 3+ weapon slots score in the same data beat, trigger "Dark Tide" — 5 damage to all mob rows simultaneously plus +10 RP flat bonus |
| Unlock | Free (starter hero — the surprising outlier that rewards early exploration) |
| Draft Strategy | Five cheap players including deliberate boom-or-bust picks — turnovers become weapons |
| Flavor Text | "They call it Dark. I call it efficient." |

**Budget Proof:** W(4+3+3+3+3) + Q(4) = 20 exactly at cap. Wide like Warlord but with the Dark element twist — turnovers are a feature, not a penalty. The slightly larger first weapon slot (4 vs. 3) lets the player pick one slightly stronger lead weapon.

---

#### LOCKED HEROES (15) — 150 Gold tier

---

**6. Gladiator**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Fire |
| Slot Config | W(4/4/4/4) Q(2/2) |
| Total Max Capacity | 20 |
| Passive | +5% damage per weapon slot currently filled at cap (max +20% with all 4 slots at cap). Partial fills get no bonus |
| Active | After clearing a full mob row, gain +15 RP and deal 10 bonus damage to the Boss |
| Combo Trigger | If 3+ weapon slots score in the same data beat, Fire element triggers a DOT: 2 damage per beat for 3 beats to the current mob row |
| Unlock | 150 Gold |
| Draft Strategy | Fill every weapon slot to exactly cap — cap discipline is the mechanic, not just efficiency |
| Flavor Text | "The arena is mine. Always has been." |

**Budget Proof:** W(4+4+4+4) + Q(2+2) = 20 exactly at cap. The passive rewards cap discipline — every slot must be exactly at its cap, not over, never under. Quest slots are intentionally small (2 each) because the four weapon slots demand the focus.

---

**7. Ranger**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | DPS |
| Element | Earth |
| Slot Config | W(6/5/4) Q(5) |
| Total Max Capacity | 20 |
| Passive | +20% damage from WR (Wide Receiver) weapons; +15% damage from TE (Tight End) weapons |
| Active | Once per raid, on any scoring event, trigger "Pinpoint Shot" — targets the mob with the lowest current HP for guaranteed instant kill (earns kill shot RP) |
| Combo Trigger | If a WR weapon and a TE weapon both score in the same data beat, fire "Double Tap" — a second attack for 50% of the original damage |
| Unlock | 150 Gold |
| Draft Strategy | Stack WRs and TEs in the aerial attack slots — position knowledge is the edge |
| Flavor Text | "No wasted shots. Every pick earns its slot." |

**Budget Proof:** W(6+5+4) + Q(5) = 20 exactly at cap. The six-point cap weapon slot accommodates an expensive WR1 or TE1. One large quest slot. Position-specialist design — players who know their WR and TE matchups get maximum value.

---

**8. Shadowknight**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Dark |
| Slot Config | W(5/5/5) Q(5) |
| Total Max Capacity | 20 |
| Passive | Dark element lifesteal: 20% of damage dealt restores HP to the Shadowknight |
| Active | Once per raid, on any scoring event with FP_raw >= 6, enter "Shadow Form" for 3 beats: all damage gains +50% and lifesteal increases to 40% |
| Combo Trigger | If hero HP is above 90% of max when Shadow Form triggers, gain an additional +10 RP ("predator bonus") |
| Unlock | 150 Gold |
| Draft Strategy | Three equal mid-tier players and one big quest — symmetric weapon loads find the equilibrium |
| Flavor Text | "The dark doesn't slow me down. It fuels me." |

**Budget Proof:** W(5+5+5) + Q(5) = 20 exactly at cap. Perfect symmetry — three equal weapon caps and one equal quest cap. All 5-point slots. Players pick three solid, similar-priced players and one meaningful quest.

---

#### LOCKED HEROES — 200 Gold tier

---

**9. Bard**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Hybrid |
| Element | Ice |
| Slot Config | W(5/4/4) Q(4/3) |
| Total Max Capacity | 20 |
| Passive | All ally heroes (AI and player) gain +5% to kill shot RP value while the Bard is alive |
| Active | Once per raid, after any 6-FP event, play "Battle Hymn" — all active heroes deal +2 bonus damage for the next 3 data beats |
| Combo Trigger | If 2+ weapon slots score in the same data beat, reduce the respawn timer of any currently dead hero by 1 beat |
| Unlock | 200 Gold |
| Draft Strategy | Lead with one quality weapon and support the whole raid — your value shows in others' numbers |
| Flavor Text | "They'll write songs about this raid. I already wrote one." |

**Budget Proof:** W(5+4+4) + Q(4+3) = 20 exactly at cap. Slight lead-weapon advantage (5-point cap) with solid mid-tier fills and two quest slots. The two quest slots invite prop variety.

---

**10. Druid**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Healer |
| Element | Earth |
| Slot Config | W(5/4/4) Q(4/3) |
| Total Max Capacity | 20 |
| Passive | 30% of damage dealt also generates self-healing: Druid restores HP equal to 30% of each damage value |
| Active | Every 4th scoring event, apply "Regrowth" to the most-damaged ally hero: restore 5 HP at the start of each beat for 3 consecutive beats |
| Combo Trigger | If all 3 weapon slots score in the same data beat, "Nature's Wrath" fires — deal 8 damage to all mob rows simultaneously |
| Unlock | 200 Gold |
| Draft Strategy | Balanced weapon picks with a utility lean — deal damage AND keep the raid alive |
| Flavor Text | "Root to grow. Strike to protect. Both at once." |

**Budget Proof:** W(5+4+4) + Q(4+3) = 20 exactly at cap. Identical slot configuration to Bard — but differentiated entirely through abilities. Druid is the damage-healer hybrid; Bard is the support-buffer. Same budget shape, different identity.

---

**11. Engineer**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Hybrid |
| Element | Fire |
| Slot Config | W(5/4/4) Q(4/3) |
| Total Max Capacity | 20 |
| Passive | At raid start, deploy 1 "Turret" — a passive construct that deals 1 damage per data beat automatically, regardless of NFL event results |
| Active | After any scoring event with FP_raw >= 3, upgrade the Turret: +1 damage per beat (max 4 damage per beat, requiring 3 upgrades) |
| Combo Trigger | If 2+ weapon slots score in the same data beat, deploy a second Turret for the remainder of the raid (adds a second passive damage tick each beat) |
| Unlock | 200 Gold |
| Draft Strategy | Moderate picks that consistently fire — the turret rewards frequency over peaks |
| Flavor Text | "Set it up right and the work does itself." |

**Budget Proof:** W(5+4+4) + Q(4+3) = 20 exactly at cap. Third hero with the same slot config as Bard/Druid — the trio (9/10/11) shares W(5/4/4) Q(4/3) and illustrates how slot configuration is necessary but not sufficient for identity. The Engineer's passive turret makes consistent moderate scoring (many 3+ FP events) more valuable than rare explosions.

---

**12. Alchemist**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Hybrid |
| Element | Fire |
| Slot Config | W(4/4/4) Q(4/4) |
| Total Max Capacity | 20 |
| Passive | Once per data beat, the Alchemist's single lowest-damage scoring event is converted to a Potion — generates +10 RP instead of dealing damage. Low FP events become RP gains |
| Active | Every 5th scoring event, throw a "Bomb" — deal 8 damage to the frontmost mob row regardless of the FP event type |
| Combo Trigger | If all 3 weapon slots score in the same data beat, "Catalyst" fires — all damage from this beat is doubled |
| Unlock | 200 Gold |
| Draft Strategy | Three equal weapon slots plus two equal quest slots — grind RP through consistency, not peaks |
| Flavor Text | "Every bad pick is just an ingredient I haven't used yet." |

**Budget Proof:** W(4+4+4) + Q(4+4) = 20 exactly at cap. Perfectly uniform — five slots all at 4 points. Any combination of 4-point players and quests is valid. The Potion passive makes low-scoring picks valuable rather than dead weight.

---

#### LOCKED HEROES — 250 Gold tier

---

**13. Assassin**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Dark |
| Slot Config | W(8/7) Q(5) |
| Total Max Capacity | 20 |
| Passive | Every 3rd scoring event is a Backstab: ×2.0 damage at level 1, scales to ×3.0 at level 5, ×4.0 at level 10 (see §4.6 for formula) |
| Active | After 3 consecutive kill shots, gain "Shadow Step" — next attack bypasses all mobs and strikes the Boss directly |
| Combo Trigger | If both weapon slots score in the same data beat, the Backstab counter resets to 1 (next event triggers the Backstab immediately) |
| Unlock | 250 Gold |
| Draft Strategy | Two expensive elite players and a big quest — conviction play, low slot count, maximum per-event impact |
| Flavor Text | "Two blades. One target. You do the math." |

**Budget Proof:** W(8+7) + Q(5) = 20 exactly at cap. The "Star" variant at the 250 tier. Two high-cap weapon slots demand elite player investments. The 5-point quest is large enough to be meaningful. Backstab scaling on level rewards long-term Assassin investment.

---

**14. Samurai**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Ice |
| Slot Config | W(7/6) Q(4/3) |
| Total Max Capacity | 20 |
| Passive | All damage values round up instead of to nearest integer (minimum fractional gain: +1 on any hit producing a non-zero fraction) |
| Active | Every 6th scoring event is a "Precision Strike" — deals damage equal to the targeted mob's remaining HP (instant kill), capped at 30 HP of overkill damage delivered to the next mob |
| Combo Trigger | If both weapon slots score in the same data beat, the Precision Strike counter advances by 2 instead of 1 |
| Unlock | 250 Gold |
| Draft Strategy | Two expensive players with efficiency in mind — Precision Strike rewards counting your events |
| Flavor Text | "One cut. No wasted motion." |

**Budget Proof:** W(7+6) + Q(4+3) = 20 exactly at cap. High-cap dual weapons with two quest slots. The split quest caps (4 and 3) invite one quality prop and one secondary prop rather than two equal ones.

---

**15. Monk**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | Hybrid |
| Element | Earth |
| Slot Config | W(9) Q(6/5) |
| Total Max Capacity | 20 |
| Passive | The single weapon slot deals ×2.0 damage on every scoring event |
| Active | Every scoring event heals the Monk for (FP_raw × 3) HP in addition to dealing damage |
| Combo Trigger | If the single weapon generates a turnover (−4 FP), the Monk reflects 4 damage to the Boss as a hardship counter ("the pain becomes power") |
| Unlock | 250 Gold |
| Draft Strategy | The ultimate conviction play — one elite player at 9 points carrying two substantial quests |
| Flavor Text | "One weapon. Perfect. What else do you need?" |

**Budget Proof:** W(9) + Q(6+5) = 20 exactly at cap. The most extreme "Star" configuration. The 9-point weapon slot demands the highest-tier NFL player. Two large quest slots (6 and 5) make the Monk simultaneously the game's most extreme conviction player AND the most quest-committed hero — both slots must be high-cost quests to fill the budget.

---

**16. Shaman**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Hybrid |
| Element | Earth |
| Slot Config | W(4/3) Q(5/4/4) |
| Total Max Capacity | 20 |
| Passive | On each scoring event, the hero's element (Earth) has a 25% chance to trigger one secondary effect based on arena state priority: critical ally HP → Ice (mob slowed 1 beat); mobs present → Fire (+1 DOT tick); Boss rage active → Dark (+2 RP); default → Earth (+5% damage reduction for 1 beat) |
| Active | Once per raid, trigger "Spirit Walk" — for 2 beats the Shaman cannot be targeted by mobs or the Boss, and all damage dealt heals the Shaman for 50% of the value |
| Combo Trigger | If 2+ weapon slots score in the same data beat, the secondary element effect is guaranteed to fire and automatically selects the most beneficial current state |
| Unlock | 250 Gold |
| Draft Strategy | Two modest weapon picks, then bet heavily on three prop outcomes — the quest-heavy path |
| Flavor Text | "The elements don't fight each other. Neither do I." |

**Budget Proof:** W(4+3) + Q(5+4+4) = 20 exactly at cap. The "Quest-Heavy" archetype at the 250 tier. Two small weapon caps (4 and 3) allow only moderate player picks. Three quest slots — including a large 5-point one — make prop accuracy the primary skill expression.

---

**17. Enchanter**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Hybrid |
| Element | Ice |
| Slot Config | W(5/4) Q(5/3/3) |
| Total Max Capacity | 20 |
| Passive | Ice element freeze chance: each scoring event has a 30% chance to freeze the frontmost mob (mob stops attacking for 1 beat) |
| Active | Once per raid, cast "Mass Hex" — all mobs currently on the field stop attacking and cannot deal damage for 3 full beats |
| Combo Trigger | If both weapon slots score in the same data beat, freeze chance increases to 100% for that beat (guaranteed freeze on frontmost mob) |
| Unlock | 250 Gold |
| Draft Strategy | Two solid players and three quests at different price points — spread the quest risk |
| Flavor Text | "I don't need to hit you hard. I just need you to stop moving." |

**Budget Proof:** W(5+4) + Q(5+3+3) = 20 exactly at cap. Three quest slots at different caps (5, 3, 3) invite mixed quest strategy: one high-confidence large prop and two smaller speculative props.

---

#### LOCKED HEROES — 300 Gold tier

---

**18. Mage**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | DPS |
| Element | Fire |
| Slot Config | W(10/5) Q(5) |
| Total Max Capacity | 20 |
| Passive | QB scoring events from the 10-point weapon slot deal ×1.5 damage; all other weapon events deal ×0.8 damage |
| Active | After any QB scoring event with FP_raw >= 6, "Channel" fires: the current mob row takes double damage on the next data beat |
| Combo Trigger | If the 10-point QB scores 2+ separate events in the same data beat, Channel applies to the Boss directly instead of a mob row (+50% damage vs. Boss for 1 beat) |
| Unlock | 300 Gold |
| Draft Strategy | Spend 10 points on the best QB you can find — everything else is secondary |
| Flavor Text | "Find the best QB in the game and trust him completely." |

**Budget Proof:** W(10+5) + Q(5) = 20 exactly at cap. Same slot config as Duelist but the Mage's passive is QB-specific — the 10-point slot is only worth using if it holds a top-tier QB. Rewards deep football knowledge. 300-Gold tier ensures players encounter this hero deliberately.

---

**19. Ninja**

| Attribute | Value |
|-----------|-------|
| Type | Melee |
| Role | DPS |
| Element | Dark |
| Slot Config | W(7/6/4) Q(3) |
| Total Max Capacity | 20 |
| Passive | The first scoring event processed in each data beat deals ×2 damage ("first strike advantage") |
| Active | Once per data beat, if the hero lands a kill shot on any mob, the next scoring event in that same beat is automatically a Critical Strike regardless of the crit counter |
| Combo Trigger | If 2+ weapon slots score in the same data beat, the hero becomes untargetable (cannot be targeted by mob attacks or Boss rage attacks) for the following 2 beats |
| Unlock | 300 Gold |
| Draft Strategy | Two elite players plus a mid-tier third — construct a scoring order that front-loads each beat |
| Flavor Text | "You never saw me coming. They never do." |

**Budget Proof:** W(7+6+4) + Q(3) = 20 exactly at cap. High-cap triple weapon slots with a minimal quest (3 points only). The Ninja's "first strike" mechanic rewards having multiple weapons score per beat, making the scoring order matter. The 300-Gold unlock ensures players have developed enough game feel to understand beat structure before encountering this hero.

---

**20. Warlock**

| Attribute | Value |
|-----------|-------|
| Type | Ranged |
| Role | Hybrid |
| Element | Dark |
| Slot Config | W(4/3) Q(6/4/3) |
| Total Max Capacity | 20 |
| Passive | Every quest slot that resolves successfully this raid permanently boosts weapon damage by +5% for the rest of the raid (stacks — max +15% if all three quests hit) |
| Active | Once per raid, on any quest resolution, trigger "Dark Pact" — convert the quest's RP value into bonus weapon damage for the next 3 data beats (+15% per 25 RP the quest was worth) |
| Combo Trigger | If 2+ quest slots resolve successfully in the same game quarter, all future weapon events this raid gain +10% damage |
| Unlock | 300 Gold |
| Draft Strategy | Three quests funding a weapon damage engine — prop accuracy is how you build your sword |
| Flavor Text | "Every contract I keep makes me stronger. Every one I break costs me nothing — but doesn't make me stronger either." |

**Budget Proof:** W(4+3) + Q(6+4+3) = 20 exactly at cap. The most quest-heavy hero on the roster. The 6-point quest cap requires the most expensive, highest-confidence prop prediction in the game. Two weapon slots with modest caps (4 and 3) — the Warlock is genuinely quest-first, using quest success to power up weapons rather than relying on weapons for primary damage.

---

### 3.4 Hero Slot Configuration Reference

Full table of all 20 heroes with slot configuration at a glance.

| # | Hero | Type | Role | Element | Slot Config | Total Max | Unlock |
|---|------|------|------|---------|-------------|-----------|--------|
| 1 | Warlord | Melee | DPS | Earth | W(4/4/3/3/3) Q(3) | 20 | Free |
| 2 | Paladin | Melee | Tank | Earth | W(5/5/4) Q(3/3) | 20 | Free |
| 3 | Duelist | Melee | DPS | Fire | W(10/5) Q(5) | 20 | Free |
| 4 | Cleric | Ranged | Healer | Ice | W(4/4) Q(4/4/4) | 20 | Free |
| 5 | Necromancer | Ranged | DPS | Dark | W(4/3/3/3/3) Q(4) | 20 | Free |
| 6 | Gladiator | Melee | DPS | Fire | W(4/4/4/4) Q(2/2) | 20 | 150g |
| 7 | Ranger | Ranged | DPS | Earth | W(6/5/4) Q(5) | 20 | 150g |
| 8 | Shadowknight | Melee | DPS | Dark | W(5/5/5) Q(5) | 20 | 150g |
| 9 | Bard | Ranged | Hybrid | Ice | W(5/4/4) Q(4/3) | 20 | 200g |
| 10 | Druid | Ranged | Healer | Earth | W(5/4/4) Q(4/3) | 20 | 200g |
| 11 | Engineer | Ranged | Hybrid | Fire | W(5/4/4) Q(4/3) | 20 | 200g |
| 12 | Alchemist | Ranged | Hybrid | Fire | W(4/4/4) Q(4/4) | 20 | 200g |
| 13 | Assassin | Melee | DPS | Dark | W(8/7) Q(5) | 20 | 250g |
| 14 | Samurai | Melee | DPS | Ice | W(7/6) Q(4/3) | 20 | 250g |
| 15 | Monk | Melee | Hybrid | Earth | W(9) Q(6/5) | 20 | 250g |
| 16 | Shaman | Ranged | Hybrid | Earth | W(4/3) Q(5/4/4) | 20 | 250g |
| 17 | Enchanter | Ranged | Hybrid | Ice | W(5/4) Q(5/3/3) | 20 | 250g |
| 18 | Mage | Ranged | DPS | Fire | W(10/5) Q(5) | 20 | 300g |
| 19 | Ninja | Melee | DPS | Dark | W(7/6/4) Q(3) | 20 | 300g |
| 20 | Warlock | Ranged | Hybrid | Dark | W(4/3) Q(6/4/3) | 20 | 300g |

---

### 3.5 Balance Analysis — All Heroes Can Spend 20 Points

**Verification:** Every hero's total max capacity equals exactly 20 Raid Points.

| Hero | Weapon Cap Sum | Quest Cap Sum | Total Max | Verified |
|------|---------------|--------------|-----------|---------|
| Warlord | 4+4+3+3+3 = 17 | 3 = 3 | 20 | PASS |
| Paladin | 5+5+4 = 14 | 3+3 = 6 | 20 | PASS |
| Duelist | 10+5 = 15 | 5 = 5 | 20 | PASS |
| Cleric | 4+4 = 8 | 4+4+4 = 12 | 20 | PASS |
| Necromancer | 4+3+3+3+3 = 16 | 4 = 4 | 20 | PASS |
| Gladiator | 4+4+4+4 = 16 | 2+2 = 4 | 20 | PASS |
| Ranger | 6+5+4 = 15 | 5 = 5 | 20 | PASS |
| Shadowknight | 5+5+5 = 15 | 5 = 5 | 20 | PASS |
| Bard | 5+4+4 = 13 | 4+3 = 7 | 20 | PASS |
| Druid | 5+4+4 = 13 | 4+3 = 7 | 20 | PASS |
| Engineer | 5+4+4 = 13 | 4+3 = 7 | 20 | PASS |
| Alchemist | 4+4+4 = 12 | 4+4 = 8 | 20 | PASS |
| Assassin | 8+7 = 15 | 5 = 5 | 20 | PASS |
| Samurai | 7+6 = 13 | 4+3 = 7 | 20 | PASS |
| Monk | 9 = 9 | 6+5 = 11 | 20 | PASS |
| Shaman | 4+3 = 7 | 5+4+4 = 13 | 20 | PASS |
| Enchanter | 5+4 = 9 | 5+3+3 = 11 | 20 | PASS |
| Mage | 10+5 = 15 | 5 = 5 | 20 | PASS |
| Ninja | 7+6+4 = 17 | 3 = 3 | 20 | PASS |
| Warlock | 4+3 = 7 | 6+4+3 = 13 | 20 | PASS |

**All 20 heroes: Total Max = 20. PASS.**

**Allocation Flexibility Note:**

Because every hero's total max equals exactly 20, a player who fills every slot to cap spends exactly 20 points — there is no slack. This is the "tight" end of the design intention (20 = player must allocate precisely). Players who do not fill every slot to cap still spend exactly 20 by overspending other slots — which is not possible since the caps are the maximum. Therefore: to spend exactly 20, players must fill every slot at or near its cap. The design intent is that the "obvious" allocation — filling every slot at cap — exactly spends the budget. Underfilling any slot by 1 point requires finding an extra point elsewhere, and since slots are capped, the only resolution is to distribute differently across slots within their caps.

**Design Note on Player Experience:** The DFS pricing system should be calibrated so that for each hero, it is always possible to find NFL players and quests that fit within each slot's cap and sum to exactly 20. The DFS pricing team must ensure adequate player count at each point tier (particularly 3, 4, 5 points) to support the wide heroes (Warlord, Necromancer, Gladiator).

---

### 3.6 Draft Strategy Archetypes

The 20 heroes are deliberately distributed across five strategic archetypes. Understanding the archetype predicts the hero's draft behavior.

**Wide (Go wide with cheap sleepers — 5+ weapon slots):**
- Warlord: W(4/4/3/3/3) Q(3) — 5 weapons, 1 quest. Maximum weapon breadth, minimal quests.
- Necromancer: W(4/3/3/3/3) Q(4) — 5 weapons, 1 quest. Wide with Dark element twist.
- Gladiator: W(4/4/4/4) Q(2/2) — 4 weapons, 2 quests. Near-wide with equal caps and cap-discipline passive.

**Star (All-in on one elite pick — 1–2 weapons, high caps):**
- Duelist: W(10/5) Q(5) — The quintessential star build. 10-point weapon slot.
- Monk: W(9) Q(6/5) — Star + quest conviction. 9-point weapon plus two large quests.
- Mage: W(10/5) Q(5) — Star with QB specificity. Same config as Duelist, different hero identity.

**Balanced (Standard DFS approach — 3 weapons, moderate caps):**
- Paladin: W(5/5/4) Q(3/3) — Clean balanced template.
- Ranger: W(6/5/4) Q(5) — Slight lean toward position specialists.
- Shadowknight: W(5/5/5) Q(5) — Perfect symmetry.
- Bard / Druid / Engineer: W(5/4/4) Q(4/3) — The trio of balanced ranged heroes.
- Ninja: W(7/6/4) Q(3) — High-end balanced with one small quest.

**Quest-Heavy (More quest slots than weapon slots, or very large quest caps):**
- Cleric: W(4/4) Q(4/4/4) — Three quest slots. Quest focus with healing identity.
- Shaman: W(4/3) Q(5/4/4) — Three quests, large first quest. Prop-bet primary.
- Enchanter: W(5/4) Q(5/3/3) — Three quests at split caps.
- Warlock: W(4/3) Q(6/4/3) — Most quest-heavy hero. 6-point quest cap.

**Specialist (Unique configurations or exceptional ability identity):**
- Alchemist: W(4/4/4) Q(4/4) — Five equal slots; passive converts weak scores to RP.
- Assassin: W(8/7) Q(5) — Specialist high-cap dual weapons with level-scaling backstab.
- Samurai: W(7/6) Q(4/3) — Precision kill timing creates beat-counting meta-skill.

---

### 3.7 Element and Role Distribution

**Element Distribution:**

| Element | Heroes | Count |
|---------|--------|-------|
| Fire | Duelist, Gladiator, Engineer, Alchemist, Mage | 5 |
| Ice | Cleric, Bard, Samurai, Enchanter | 4 |
| Earth | Warlord, Paladin, Ranger, Druid, Monk, Shaman | 6 |
| Dark | Necromancer, Shadowknight, Assassin, Ninja, Warlock | 5 |

**Distribution Commentary:** Earth skews toward 6 because it is the most accessible element (defense and balance) and covers the wide range from Warlord (wide DPS) to Shaman (quest-heavy hybrid) to Monk (star melee). Fire and Dark both hit 5. Ice has 4 heroes but includes the most unique mechanics — freeze effects, Precision Strike timing, and Mass Hex crowd control. The distribution prioritizes design diversity over exact symmetry.

**Role Distribution:**

| Role | Heroes | Count |
|------|--------|-------|
| DPS | Warlord, Duelist, Necromancer, Gladiator, Ranger, Shadowknight, Assassin, Samurai, Mage, Ninja | 10 |
| Tank | Paladin | 1 |
| Healer | Cleric, Druid | 2 |
| Hybrid | Bard, Engineer, Alchemist, Monk, Shaman, Enchanter, Warlock | 7 |

**Distribution Commentary:** DPS is the largest category — most players skew toward damage expression and the raid's core loop rewards kill shots. One dedicated Tank (Paladin) is sufficient for the prototype — the Paladin's shield passive creates a meaningfully different playstyle without requiring a full Tank category. Two Healers (Cleric and Druid) represent healing specialists: Cleric is pure support, Druid is the damage-healer hybrid. Hybrid is the second-largest category because it covers the widest design space — Warlock and Shaman (quest-powered), Engineer (turret builder), Monk (single-weapon meditator), Bard (raid buffer), Alchemist (RP generator), Enchanter (crowd controller).

**Free Hero Coverage:**
- Elements represented: Earth (Warlord, Paladin), Fire (Duelist), Ice (Cleric), Dark (Necromancer) — all 4 elements.
- Roles represented: DPS × 3 (Warlord, Duelist, Necromancer), Tank × 1 (Paladin), Healer × 1 (Cleric).
- Draft archetypes represented: Wide (Warlord), Balanced (Paladin), Star (Duelist), Quest-Heavy (Cleric), Wide+Dark (Necromancer).
- New players see the full strategic spectrum within the free roster.

---

### 3.8 Hero Leveling System

**XP Source:**

All RP earned during a raid converts 1:1 to XP on the hero used in that raid, applied at raid end. RP earned during hero death periods is excluded (dead heroes do not generate RP — see raid-arena.md §3.5).

```
XP_gained_this_raid = RP_earned_this_raid (excluding death periods)
```

XP is hero-specific and persists across sessions. Playing Warlord does not advance Paladin.

**Level Table:**

| Level | Cumulative XP Required | XP to Next Level | Unlock |
|-------|----------------------|-----------------|--------|
| 1 | 0 | 500 | (hero available at base — no item slots) |
| 2 | 500 | 700 | Head Slot unlocked |
| 3 | 1,200 | 800 | Chest Slot unlocked |
| 4 | 2,000 | 1,200 | (milestone badge only — no slot unlock) |
| 5 | 3,200 | 1,600 | Legs Slot unlocked |
| 6 | 4,800 | 2,000 | (no unlock) |
| 7 | 6,800 | 2,400 | (no unlock) |
| 8 | 9,200 | 2,800 | Pet Slot unlocked |
| 9 | 12,000 | 3,000 | (no unlock) |
| 10 | 15,000 | — | Prestige Badge (cosmetic — level cap reached) |

**Pacing Targets:**

- Level 2 (Head Slot): 5–10 raids for an average player. An average raid generates 80–120 RP; 5–7 raids reaches 500 XP. The XP bar after raid 1 should show at least 15–20% progress.
- Level 5 (Legs Slot): 25–35 raids. Represents 3–4 active NFL Sundays of play.
- Level 8 (Pet Slot): 60–80 raids. A prestige unlock for dedicated players. Should feel earned.
- Level 10 (Prestige): 110–130 raids. The cap signals completion. Prestige Badge is the visible achievement marker.

**Leveling Does Not Change Base Stats:**

Hero leveling unlocks item slots only. Base attributes (HP, armor, damage multipliers, ability triggers, slot configuration) are fixed at hero design and do not change with level. Power comes from NFL picks and items, not grind investment. A level-1 player with excellent sports knowledge can rank higher on FP than a level-9 player with poor picks.

**Assassin Backstab Scaling — The One Exception:**

The Assassin's Backstab multiplier scales with hero level. This is the single intentional exception to the "levels don't change stats" rule. Rationale: the Assassin is a low-slot hero (2 weapons) whose identity is entirely the Backstab mechanic. Without scaling, there is no reason to invest in Assassin after early sessions. The scaling (×2 → ×3 → ×4) is modest enough to not break parity — the improvement matters at the margins but cannot outpace a player with better NFL picks.

This exception is implemented as a configurable `abilityScaling` field in the hero's JSON entry, not as hardcoded Assassin-specific logic.

---

### 3.9 Item System

**Item Slots and Unlock Levels:**

| Slot | Unlock Level | Design Intent |
|------|-------------|---------------|
| Head | 2 | RP generation bonuses, kill shot effects |
| Chest | 3 | HP, armor, damage modifiers |
| Legs | 5 | Trigger timing, initiative on kill shots, RP-per-beat bonuses |
| Pet | 8 | Cosmetic companion with a minor passive aura or one active effect per raid |

**Item Data Schema:**

Every item must have all required fields populated. All items are loaded from `public/data/items.json`. No item attributes are hardcoded.

| Property | Type | Description |
|----------|------|-------------|
| `id` | string | Unique identifier (e.g., `"iron_skullcap_warlord"`) |
| `name` | string | Display name shown in UI |
| `slot` | enum | `HEAD`, `CHEST`, `LEGS`, `PET` |
| `classRestriction` | string[] | Array of hero IDs that can equip this item. Minimum 1 entry required. |
| `rarity` | enum | `COMMON`, `UNCOMMON`, `RARE`, `EPIC`, `LEGENDARY` |
| `effect` | string | Human-readable description of the passive effect |
| `effectType` | enum | `FLAT_RP`, `PERCENT_DAMAGE`, `FLAT_HP`, `FLAT_ARMOR`, `TRIGGER`, `PASSIVE_AURA`, `ACTIVE_ONCE` |
| `effectValue` | number | Numeric value of the effect |
| `effectCondition` | string | Trigger condition if effectType is `TRIGGER` (e.g., `"ON_KILL_SHOT"`, `"ON_DATA_BEAT_SURVIVED"`) |
| `ownerId` | string or null | Player account ID if owned; null if unowned / in loot pool |
| `transferable` | boolean | Whether this item can be listed on the future auction house |
| `acquiredRaid` | string or null | Raid ID where this item was acquired (for future trade history) |

**Class Restriction Rules:**

- Every item is class-specific. An item with `classRestriction: ["warlord"]` cannot be equipped on any other hero.
- Some items may be category-restricted (e.g., all melee heroes). These are expressed by listing all valid hero IDs in the `classRestriction` array.
- Items dropped at raid end are filtered to the hero class used in that raid. A Warlord player only receives items from the Warlord loot table.
- In a future auction house, class restrictions are enforced at purchase, not at listing.

**Rarity Tiers:**

| Rarity | Color | Design Intent |
|--------|-------|---------------|
| Common | White | Marginal improvement. Always useful, never exciting. The baseline. |
| Uncommon | Green | Noticeable effect. Starts to shape playstyle choices. |
| Rare | Blue | Meaningful impact. First blue drop should feel like a notable event. |
| Epic | Purple | Build-defining. Should prompt loadout and strategy reconsideration. |
| Legendary | Gold | Game-altering. Maximum 1 Legendary equipped per hero simultaneously — future rule, not enforced in prototype. |

**Prototype Item Examples:**

| Name | Slot | Class | Rarity | Effect |
|------|------|-------|--------|--------|
| Fieldhand's Cap | Head | Warlord | Common | +2 RP per kill shot |
| War Chieftain's Crown | Head | Warlord | Rare | When 3+ weapon slots score in the same beat, heal 10 HP |
| Shadow Cowl | Head | Necromancer, Assassin, Ninja | Uncommon | +5% damage on any scoring event that follows a kill shot |
| Arcane Helm | Head | Mage, Enchanter | Rare | Channel fires 1 beat earlier (FP threshold reduced by 1) |
| Bone Tiara | Head | Necromancer | Uncommon | +2 RP whenever a Revenant mob deals damage |
| Duelist's Gorget | Head | Duelist, Assassin | Uncommon | The star-carry bonus fires even if the 10-point slot has not yet scored this beat |
| Raider's Breastplate | Chest | Warlord, Gladiator | Common | +8% damage reduction |
| Berserker Plate | Chest | Warlord, Necromancer | Rare | +15% damage dealt, −10% max HP |
| Shadowmail | Chest | Assassin, Shadowknight, Ninja | Uncommon | +5% lifesteal |
| Paladin's Aegis | Chest | Paladin | Epic | Shield ability fires every 4th event instead of 5th |
| Cleric's Vestment | Chest | Cleric, Druid | Uncommon | +10% heal coefficient |
| Precision Cuirass | Chest | Samurai | Rare | Precision Strike counter fires 1 beat earlier per equipped Rare+ item |
| Sprinter's Boots | Legs | Warlord, Necromancer | Common | Kill shot streak resets after 4 kills instead of 3 |
| Shadow Greaves | Legs | Shadowknight, Assassin | Uncommon | +2 RP per survived data beat |
| Gladiator's Sabatons | Legs | Gladiator | Rare | Row-clear RP bonus increases from +15 to +25 |
| Mystic Sandals | Legs | Mage, Enchanter, Bard | Common | +10% freeze chance on any scoring event |
| Warlock's Treads | Legs | Warlock, Shaman | Rare | Each successful quest this raid also reduces the Dark Pact cooldown by 1 use |
| Goblin Familiar | Pet | All heroes | Common | Once per raid: taunts one mob row (mobs stop attacking for 1 beat) |
| Spectral Wolf | Pet | Warlord, Shadowknight | Uncommon | Passive lifesteal aura: 5% of damage dealt heals hero |
| Tiny Bard | Pet | Bard | Rare | Battle Hymn can fire twice per raid instead of once |
| Revenant Whelp | Pet | Necromancer | Rare | Each Revenant mob deals 4 damage per beat instead of 3 |
| Stone Tortoise | Pet | Paladin, Druid | Uncommon | Boss rage attack damage reduced by 5 HP |
| Phoenix Chick | Pet | All heroes | Epic | Once per raid: automatically respawns hero with 30 HP if hero would die |

**Auction House Architecture Note (future-proofing, not in scope for prototype):**

The data model supports the auction house from day one without code changes:
- `ownerId` enables auction listing validation
- `transferable` distinguishes bound items from tradeable drops
- `acquiredRaid` enables provenance display and trade history
- `classRestriction` is enforced at the point of purchase on the auction house

---

### 3.10 Chest and Reward System

**Chest Types:**

| Chest | Source | Guaranteed Floor | XP Bonus |
|-------|--------|-----------------|----------|
| Legendary Chest | RP Rank 1st | 1 Epic+ item (100% chance) + 2 additional Rare+ rolls | +400 XP |
| Epic Chest | RP Rank 2nd | 1 Rare+ item (100% chance) + 1 additional Rare+ roll | +250 XP |
| Rare Chest | RP Rank 3rd | 1 Uncommon+ item (100% chance) + 1 Common roll | +150 XP |
| Common Chest | RP Rank 4th or 5th | 2 Common rolls | +75 XP |
| Participation Chest | All players (20% drop rate per raid) | 1 Common roll | +25 XP |

**Rarity Roll Tables:**

| Table Name | Common | Uncommon | Rare | Epic | Legendary |
|------------|--------|----------|------|------|-----------|
| Epic+ Guaranteed (Legendary Chest first slot) | 0% | 0% | 0% | 75% | 25% |
| Rare+ Table (Legendary Chest additional rolls + Epic Chest) | 0% | 0% | 60% | 32% | 8% |
| Uncommon+ Guaranteed (Rare Chest first slot) | 0% | 55% | 35% | 9% | 1% |
| Common Table (Rare Chest second roll, Common Chest, Participation) | 60% | 28% | 10% | 2% | 0% |

**Pity Timer:**

A pity counter tracks consecutive raids where the player received no Rare-or-higher item drop from any chest. When the pity counter reaches `PITY_THRESHOLD` (default 5), the next Common Table roll automatically upgrades to a Rare+ Table roll instead. The pity counter resets to 0 on any raid where any Rare+ item is acquired from any chest. The pity counter is tracked per player account, not per hero.

**Gold Drops from Chests:**

| Chest | Gold Drop Chance | Gold Amount Range |
|-------|-----------------|------------------|
| Legendary Chest | 100% | 50–80 Gold |
| Epic Chest | 100% | 30–50 Gold |
| Rare Chest | 75% | 15–30 Gold |
| Common Chest | 50% | 5–15 Gold |
| Participation Chest | 25% | 5–10 Gold |

---

### 3.11 FP Payout Distribution

FP rank is determined by the player's total Fantasy Points among all 20 raiders at raid end. This is the sportsbook side of the economy.

**Entry fee per raid:** $10 (simulated currency)
**Total pot per raid:** 20 × $10 = $200

| FP Rank | Payout | Net Gain/Loss | % of Pot |
|---------|--------|--------------|----------|
| 1st | $80 | +$70 | 40.0% |
| 2nd | $50 | +$40 | 25.0% |
| 3rd | $30 | +$20 | 15.0% |
| 4th | $25 | +$15 | 12.5% |
| 5th | $10 | $0 (entry fee returned) | 5.0% |
| 6th–20th | $0 | −$10 | 0% |

**House Rake:** $80 + $50 + $30 + $25 + $10 = $195 paid out. The remaining $5 (2.5% of pot) is the arena fee displayed in results as "Arena Fees."

---

### 3.12 RP Chest Distribution

RP rank is determined by total Raid Points earned by the player's hero during the raid. RP rank is fully independent of FP rank.

| RP Rank | Chest Awarded |
|---------|--------------|
| 1st | Legendary Chest |
| 2nd | Epic Chest |
| 3rd | Rare Chest |
| 4th | Common Chest |
| 5th | Common Chest |
| 6th–20th | No guaranteed chest (Participation Chest 20% drop rate applies to all) |

**Rationale for Separate FP and RP Rankings:**

The dual ranking system is architecturally essential to the "Everyone Progresses, Always" pillar. A player with bad NFL picks can still earn RP through active play. Separating the rankings ensures:

1. Sports knowledge dominates FP and payout — the game's core skill expression.
2. Active arena play dominates RP and progression — rewards engagement even when picks miss.
3. Players who excel at both score highest on the Contribution Score display (see raid-arena.md §3.4), signaling mastery of the full game.

---

### 3.13 Starting Conditions

**Initial player state on first session:**

| State | Value |
|-------|-------|
| Starting balance | $50 |
| Heroes unlocked | 5 (Warlord, Paladin, Duelist, Cleric, Necromancer) |
| Heroes locked | 15 (unlock with Gold) |
| Items equipped | None |
| XP on all heroes | 0 (all heroes at level 1) |
| Pity counter | 0 |

**Goblin Bail-Out (zero balance safety net):**

If the player's balance drops to $0, they receive a "Goblin Bail-Out" — $10 added to balance with a narrative moment (goblins in the stands throw coins onto the arena floor; King Orc reacts with disgust). Maximum 3 bail-outs per session. After 3, the player is prompted to reset their balance (simulates a free re-entry for new or unlucky players in the prototype).

---

### 3.14 Hero Unlock System

15 heroes are locked at game start. Unlock with Gold earned from raid payouts and chest gold drops.

**Unlock Cost Table:**

| Gold Cost | Heroes |
|-----------|--------|
| 150 Gold | Gladiator, Ranger, Shadowknight |
| 200 Gold | Bard, Druid, Engineer, Alchemist |
| 250 Gold | Assassin, Samurai, Monk, Shaman, Enchanter |
| 300 Gold | Mage, Ninja, Warlock |

**Design Rationale for Unlock Tiers:**

- **150 Gold** heroes introduce alternative DPS configurations and position-specialist picks. Achievable after a handful of early raids.
- **200 Gold** heroes expand strategic vocabulary with support, hybrid, and RP-generation styles. Require sustained play to unlock.
- **250 Gold** heroes are specialists that reward football knowledge and mechanical depth. Assassin's backstab timing, Samurai's precision count, Monk's single-player conviction, Shaman's element reading, Enchanter's crowd control. Players should have developed sports literacy before encountering these.
- **300 Gold** heroes are puzzle and prestige classes: Mage (QB-only specialist), Ninja (beat-timing expert), Warlock (quest-powered damage engine). Their complexity warrants the highest unlock cost to ensure deliberate discovery.

**Gold Accumulation Rate:**

Expected gold per raid (across all outcome probabilities) is approximately 7–8 Gold (see §4.5 for the derivation formula). A player targeting a 150-Gold hero needs approximately 20 raids of average play. Achievable within 2–3 sessions.

---

## 4. Formulas

### 4.1 XP Per Raid Formula

```
XP_gained = RP_earned_this_raid

Where:
  RP_earned_this_raid = sum of all RP sources during the raid
                        (kill shots, quests, survival beats, healing, shields)
                        with RP from death periods excluded at the source
                        (dead heroes generate no RP — exclusion is implicit)

Example:
  Kill shots (5 small mobs × 5 RP):    25 RP
  Kill shot streak bonus (1 × 10 RP):  10 RP
  Quest completed (1 × 25 RP):         25 RP
  Survival beats (12 beats × 1 RP):    12 RP
  Total RP earned:                      72 RP
  XP_gained:                            72 XP
```

---

### 4.2 XP Level Curve

The canonical level table in §3.8 is authoritative for prototype levels 1–10. The XP-to-next-level values follow a near-linear increasing pattern with a step-up structure:

```
XP_to_next_level by level:
  L1 → L2:  500 XP
  L2 → L3:  700 XP
  L3 → L4:  800 XP
  L4 → L5:  1,200 XP
  L5 → L6:  1,600 XP
  L6 → L7:  2,000 XP
  L7 → L8:  2,400 XP
  L8 → L9:  2,800 XP
  L9 → L10: 3,000 XP
```

For extending beyond level 10 (post-prototype), use:
```
XP_to_next_level(current_level) = 500 + 300 × (current_level - 1)
```

---

### 4.3 Pity Timer Formula

```
Pity_triggered = (raids_since_last_rare_plus >= PITY_THRESHOLD)

Where:
  raids_since_last_rare_plus = count of consecutive raids ending with no Rare+ item
                               acquired from any chest source
  PITY_THRESHOLD             = 5 (tuning knob)

Pity counter behavior:
  Increments by 1 per raid when no Rare+ item acquired (any chest)
  Resets to 0 the raid any Rare+ item is acquired (any chest)

When pity triggers:
  The next Common Table roll upgrades to a Rare+ Table roll
  Counter resets to 0 after the pity roll resolves (regardless of outcome)

Example:
  Raids 1–5: all Common results → pity counter reaches 5
  Raid 6: Common Chest rolls → auto-upgrades to Rare+ table roll → result is Rare
  Counter resets to 0
```

---

### 4.4 Gold Drop Formula

```
Gold_drop = GOLD_MIN + floor(random() × (GOLD_MAX - GOLD_MIN + 1))

Where:
  GOLD_MIN  = minimum gold amount for this chest tier (see §3.10)
  GOLD_MAX  = maximum gold amount for this chest tier
  random()  = uniform [0, 1) random float

Example (Rare Chest: 15–30 Gold range):
  Gold_drop = 15 + floor(random() × 16)
  Produces: integer in [15, 30] with uniform distribution
```

---

### 4.5 Expected Gold Per Raid (Hero Unlock Pacing)

```
Expected_gold_per_raid = P(top5_FP) × avg_gold_top5 + P(non_top5) × P(participation_chest) × avg_gold_common

Where:
  P(top5_FP)             = 0.33  (probability player finishes top 5 — approximate for a skilled player)
  avg_gold_top5          = 20    (average gold from Rare+ chests that come with top 5 finishes)
  P(non_top5)            = 0.67
  P(participation_chest) = 0.20  (base Participation Chest drop rate)
  avg_gold_common        = 7.5   (midpoint of 5–10 Gold range)

Expected_gold_per_raid = (0.33 × 20) + (0.67 × 0.20 × 7.5)
                       = 6.60 + 1.01
                       ≈ 7.6 Gold per raid

Raids to unlock by cost:
  150 Gold hero: 150 / 7.6 ≈ 20 raids
  200 Gold hero: 200 / 7.6 ≈ 26 raids
  250 Gold hero: 250 / 7.6 ≈ 33 raids
  300 Gold hero: 300 / 7.6 ≈ 40 raids
```

---

### 4.6 Assassin Backstab Scaling Formula

```
Backstab_multiplier =
  BACKSTAB_BASE + BACKSTAB_SCALING × floor(hero_level / BACKSTAB_LEVEL_THRESHOLD)

Where:
  BACKSTAB_BASE            = 2.0   (×2.0 damage at level 1)
  BACKSTAB_SCALING         = 1.0   (adds 1.0 to multiplier per threshold reached)
  BACKSTAB_LEVEL_THRESHOLD = 5     (one step per 5 levels)
  hero_level               = current Assassin level (1–10)

Results:
  Levels 1–4:  2.0 + (1.0 × floor(1/5)) = 2.0 + 0 = ×2.0
  Levels 5–9:  2.0 + (1.0 × floor(5/5)) = 2.0 + 1.0 = ×3.0
  Level 10:    2.0 + (1.0 × floor(10/5)) = 2.0 + 2.0 = ×4.0
```

---

### 4.7 Contribution Score Formula

(Reproduced from raid-arena.md §3.4 for completeness — authoritative version is in raid-arena.md)

```
Contribution_Score = (FP_raw_total × FP_WEIGHT) + (RP_total × RP_WEIGHT)

Where:
  FP_raw_total = sum of all raw FP earned this raid
  RP_total     = sum of all RP earned this raid (death periods excluded)
  FP_WEIGHT    = 0.7 (default)
  RP_WEIGHT    = 0.3 (default)

Example:
  FP_raw_total = 85, RP_total = 210
  Score = (85 × 0.7) + (210 × 0.3) = 59.5 + 63.0 = 122.5
```

---

### 4.8 Slot Budget Verification Formula

For any hero configuration, the following must hold:

```
Total_Max_Capacity = sum(weapon_slot_caps) + sum(quest_slot_caps)

Constraint 1: Total_Max_Capacity >= 20
Constraint 2: Total_Max_Capacity <= 25
Constraint 3: count(weapon_slots) >= 2
Constraint 4: count(quest_slots) >= 1
Constraint 5: min(weapon_slot_cap) >= 2
Constraint 6: max(weapon_slot_cap) <= 10
Constraint 7: min(quest_slot_cap) >= 2
Constraint 8: max(quest_slot_cap) <= 7

Player spend: must equal exactly 20.
  For each hero, if all caps are filled exactly: spend = Total_Max_Capacity.
  Since all current heroes have Total_Max_Capacity = 20, filling every slot at cap
  produces exactly 20 spend. This is the intended "natural allocation."
```

---

## 5. Edge Cases

### 5.1 Minimum Spend Per Slot (1 Point Minimum)

**Situation:** Can a player put 0 points in a slot to "skip" it and put more elsewhere? A hero has a 4-point cap slot — can they put 0 in it?

**Rule:** No. Every slot must receive at least 1 point. The player cannot skip a slot. Empty slots are not allowed — they represent NFL players or prop bets, and every slot must be filled before entering the raid.

**Implication:** For a hero with W(4/4/3/3/3) Q(3), the minimum allocation is W(1/1/1/1/1) Q(1) = 6 points. But the player must spend exactly 20 points — so they must distribute the remaining 14 points across slots without exceeding any cap. The minimum allocation design means no hero has so many slots that spending 20 points is impossible (minimum slot count is 3; minimum spend if all slots get 1 point is 3; 20 – 3 = 17 points remain to distribute, which is easily distributed across 3 slots without exceeding moderate caps).

---

### 5.2 Single-Weapon Hero (Monk)

**Situation:** The Monk has W(9) Q(6/5). With one weapon slot and two quest slots, the Monk's weapon damage is doubled by passive. What happens if the 9-point weapon slot is filled with a player who generates zero scoring events (unusual but possible in a very low-scoring game)?

**Rule:** The Monk deals zero damage for all beats where no scoring event fires from the 9-point weapon. The doubling passive has nothing to double. The Monk still earns RP from survival beats (1 RP per beat survived). Quest slots continue resolving at raid end. The Monk can still earn Participation Chest RP from the quest system and survival if the hero survives.

**Design intent:** This scenario is rare and self-selected — the player chose a 9-point weapon knowing the risk. The Monk's flavor ("one weapon, perfect") is the design contract. Turnovers still trigger the 4-damage Boss counter, maintaining floor contribution even in disaster scenarios.

---

### 5.3 Wide Hero Spread — Warlord/Necromancer Kill Shot Frequency

**Situation:** The Warlord has 5 weapon slots, each scoring independently. A smaller individual hit means each weapon generates less damage per event, but hit frequency is higher. Does this create a kill shot advantage vs. the Assassin with 2 high-cap weapons?

**Rule:** Kill shots are determined by which hero deals the final HP point to a mob, not by hit size. More frequent hits from wide heroes mean more opportunities to land the final hit — yes, wide heroes (Warlord, Necromancer, Gladiator) have a structural advantage in kill shot frequency vs. star heroes (Assassin, Mage, Duelist). This is intentional: wide heroes trade per-event damage magnitude for kill shot frequency. The Gladiator's cap-discipline passive (+5% damage per capped slot) is the mechanical compensation for its moderate individual hit values.

**Star hero compensation:** Assassin's Shadow Step (direct Boss hit after 3 kill shots) and Backstab (×2–4 multiplier every 3rd event) give star heroes burst-damage moments that wide heroes cannot achieve. Wide heroes win on volume; star heroes win on peaks.

---

### 5.4 Quest-Heavy Hero — No Weapon Scoring

**Situation:** Shaman has W(4/3) Q(5/4/4). If both weapon slots generate no scoring events this beat (their NFL players are not active in this game segment), does the Shaman contribute nothing?

**Rule:** Between-beat behavior continues regardless of weapon scoring. The Shaman's Earth element passive (25% secondary effect chance) fires on every scoring event — so in a beat with zero weapon events, zero secondary effects trigger. However, the Shaman still earns survival RP (1 per beat), and quest resolution happens at game milestones, not per-beat. A Shaman with two bad weapon picks in a low-scoring early segment is temporarily quiet but not eliminated.

**Mitigation:** Players picking Shaman (or any quest-heavy hero) should intentionally pick weapon-slot players who appear in high-frequency games (Monday Night Football, primetime games) to ensure weapon event density. This is part of the draft knowledge skill expression.

---

### 5.5 Gladiator Cap-Discipline Passive Edge Case

**Situation:** Gladiator's passive grants +5% damage per weapon slot filled at exactly its cap. A player fills three weapon slots at cap (4/4/4) but fills the fourth slot with 3 points instead of 4 (because no 4-point player appeals to them). Do they get +15% or +20%?

**Rule:** +15%. The passive checks each slot individually. Three slots at cap = +5% × 3 = +15%. The fourth slot at 3 instead of 4 earns no bonus. This is intentional — the Gladiator's identity is cap discipline. The UI should display a slot-by-slot cap indicator ("4/4 — BONUS" vs. "3/4 — NO BONUS") to make this transparent.

---

### 5.6 Necromancer Revenant Cap (Unchanged from Previous Version)

**Situation:** The Necromancer generates 5 turnovers simultaneously (all 5 weapons turn over). Cap is 3 active Revenants simultaneously.

**Rule:** The 4th and 5th summons are queued. When an active Revenant's 2-beat duration expires, the next queued Revenant activates. Total Boss damage from 5 turnovers: approximately 30 (3 damage × 2 beats × 5 Revenants in sequence, with no overlap beyond cap). No negative damage is ever applied.

---

### 5.7 RP Rank Tie

**Situation:** Two raiders end the raid with identical RP totals. Tiebreaker hierarchy:

1. Higher FP total wins the higher RP rank.
2. If FP totals are also tied, higher number of kill shots wins.
3. If kill shots are also tied, earlier kill shot (chronological order within the raid) wins.
4. If all above are tied, alphabetical hero name order wins (deterministic, prevents infinite recursion).

---

### 5.8 Engineer Turret Persistence Through Hero Death

**Situation:** The Engineer hero dies. Do deployed Turrets continue operating?

**Rule:** Turrets persist through hero death and continue dealing their passive damage per beat even while the hero is dead and on respawn timer. The Turret is a deployed construct, not the hero's body. The Turret does not earn RP for the hero during death (RP is blocked during death periods), but its damage contribution to Boss HP continues.

---

### 5.9 Item Received for Slot Not Yet Unlocked

**Situation:** A player at hero level 1 earns a Participation Chest with a Head Slot item. Head Slot unlocks at level 2.

**Rule:** The item is stored in the player's inventory. The equip button is disabled with tooltip: "Unlock the Head Slot by reaching Level 2." The item is held and becomes equippable once the hero reaches level 2. Inventory capacity has no cap in the prototype.

---

### 5.10 Item Modifier Overflow

**Situation:** A player equips items across four slots combining for more than 80% total damage bonus.

**Rule:** The prototype enforces no hard code cap on total item modifier accumulation. Items are designed with individual maximums of +20% damage. Four fully-optimized damage items = +80% maximum by current design. The Item_Modifier expression is `1.0 + sum(item_damage_modifiers)`, yielding maximum 1.80. If a Legendary item with +30% is introduced, a soft cap of 1.80 should be added to the damage formula at that time. The damage formula implementation should include a commented reference to this limit.

---

### 5.11 Warlock Quest — No Quests Hit

**Situation:** Warlock's passive gives +5% damage per resolved successful quest. If all three quests fail (prop predictions miss), the Warlock never gains the weapon damage buff.

**Rule:** No buff stacks. Warlock deals base damage from its W(4/3) weapon slots with no passive enhancement. The Dark Pact active ability is also quest-triggered — if no quests resolve successfully, it never fires. The Warlock in a miss-all-quests scenario is the weakest hero in the raid by design — the entire identity is quest success cascading into weapon power. This extreme downside mirrors the Monk's single-player risk. Players choosing Warlock are explicitly betting on their prop prediction accuracy.

---

### 5.12 Legendary Chest and Pity Counter Interaction

**Situation:** Pity counter is at 4 (one below threshold). Player finishes 1st RP rank, receives a Legendary Chest, and the guaranteed Epic+ slot produces an Epic item.

**Rule:** Any Rare-or-higher item from any chest resets the pity counter to 0. An Epic from the Legendary Chest's guaranteed slot counts. Pity is about "time since last Rare+ drop," not about whether the Rare+ was guaranteed.

---

## 6. Dependencies

### What the Hero System Provides to Other Systems

| Dependent System | What It Receives from Hero System |
|-----------------|----------------------------------|
| Raid Arena (raid-arena.md) | Hero attributes (HP, armor, role, element, damage multipliers, ability trigger conditions, slot configuration) from heroes.json |
| Loadout Screen | Slot configuration (weapon slot count, caps, quest slot count, caps) per hero; total max capacity; natural allocation for display |
| Damage Calculator | Class_DMG_Multiplier, Elemental_Modifier, active ability trigger conditions, Backstab multiplier (Assassin), star-carry bonus (Duelist/Mage), turret base damage (Engineer) |
| RP System | Hero-specific RP modifiers — Necromancer doubles kill shot RP, Bard adds +5% to all hero kill shot RP, Engineer turret damage does not generate RP during death periods |
| XP / Leveling System | RP-to-XP conversion (1:1), level table thresholds, item slot unlock levels per hero |
| Item System | classRestriction validation, item slot availability by hero level, equipped item effect application |
| Chest / Reward System | Hero used in raid (determines which class loot table to filter item drops against) |
| Payout System | Hero used in raid (for results screen display — payout itself is FP-based) |
| UI — Hero Select Screen | Full 20-hero roster, unlock status per hero, level/XP progress per hero, equipped items per slot, slot configuration display |
| UI — Loadout Screen | Slot configuration, cost caps per slot, running budget total (must equal 20 before raid entry) |
| UI — Results Screen | Hero name, level achieved this raid, XP gained, items received |

### What the Hero System Requires from Other Systems

| Provider System | What Hero System Requires |
|----------------|--------------------------|
| Raid Arena | FP events from scoring pipeline to trigger hero abilities; RP events to accumulate XP |
| Scoring Event Pipeline | Timestamped NFL events with player_id, event type, raw FP value |
| DFS Pricing System | NFL player costs (1–10 point range) aligned to hero slot caps; must ensure adequate player count at each tier |
| Quest System | Prop bet costs (2–7 point range) aligned to hero quest slot caps; Warlock requires 6-point quests to exist |
| Economy System | Player gold balance (for hero unlock validation and deduction) |
| Session State / Persistence | Hero XP totals, hero levels, equipped items, owned hero list per player |
| Chest System | Post-raid chest type (determined by RP rank) to trigger item roll and delivery |
| Pity Counter Store | Current pity counter value per player account (read at chest open, written at roll resolve) |

### Bidirectional Dependency Notes

- **raid-arena.md §3.10** documents Hero Leveling and Item Slots from the arena's perspective. This document is the authoritative spec for hero attributes, leveling rules, and item data schema. If the two documents conflict: this document governs hero data definitions; raid-arena.md governs arena behavior.
- **raid-arena.md §3.7** defines Class Roles and FP Translation. That section governs how FP events become arena actions per role. This document defines which heroes have which roles. The role assignments here are the source of truth.
- **raid-arena.md §3.4** defines the Contribution Score formula. That formula is reproduced in §4.7 of this document for reference. If the formula changes, both documents must be updated.
- **Loadout Screen** reads slot configuration from this document via heroes.json and enforces the 20-point budget rule. The loadout screen is the primary enforcement point for the budget constraint — raid entry must be blocked until exactly 20 points are allocated.

---

## 7. Tuning Knobs

All tuning values must reside in `public/data/heroes.json` or `public/data/balance.json`. None are hardcoded in TypeScript.

### Starting Economy Knobs

| Knob | File | Default | Safe Range | Category | Effect |
|------|------|---------|------------|----------|--------|
| `HERO_STARTING_BALANCE` | balance.json | 50 | 30–100 | Gate | Player's starting cash; affects how many losses can be absorbed before Bail-Out |
| `RAID_ENTRY_FEE` | balance.json | 10 | 5–20 | Gate | Cost per raid entry; must match the payout math (pot = 20 × fee) |
| `GOBLIN_BAILOUT_AMOUNT` | balance.json | 10 | 5–20 | Gate | Gold added on Bail-Out; minimum 1 entry fee |
| `GOBLIN_BAILOUT_MAX` | balance.json | 3 | 1–5 | Gate | Maximum Bail-Outs per session before reset prompt |

### Slot Configuration Knobs

| Knob | File | Default | Safe Range | Category | Effect |
|------|------|---------|------------|----------|--------|
| `SLOT_MINIMUM_SPEND` | balance.json | 1 | 1–2 | Gate | Minimum points per slot; increasing to 2 forces players to commit more per slot |
| `BUDGET_TOTAL` | balance.json | 20 | 18–24 | Gate | Total points each player distributes; changing requires recalculating all slot caps across all heroes |
| `HERO_SLOT_CAPS` | heroes.json | Per hero (see §3.4) | ±1 per slot | Feel | Individual cap per slot; adjusting shifts draft strategy within the hero's archetype |

> **WARNING:** `BUDGET_TOTAL` is a global knob that requires synchronized changes to every hero's slot configuration. Do not change it without recalculating all 20 heroes' total max capacity. This knob should be treated as a structural constant in the prototype.

### Leveling Curve Knobs

| Knob | File | Default | Safe Range | Category | Effect |
|------|------|---------|------------|----------|--------|
| `XP_LEVEL_TABLE` | balance.json | [500,700,800,1200,1600,2000,2400,2800,3000] | ±30% per level | Curve | Controls slot unlock pace; reducing early values accelerates new player progression |
| `XP_RP_CONVERSION_RATE` | balance.json | 1.0 | 0.5–2.0 | Curve | Multiplier on RP-to-XP conversion; increase to accelerate all hero leveling |

### Assassin Backstab Knobs

| Knob | File | Default | Safe Range | Category | Effect |
|------|------|---------|------------|----------|--------|
| `ASSASSIN_BACKSTAB_BASE` | balance.json | 2.0 | 1.5–3.0 | Feel | Level-1 Backstab multiplier; increasing front-loads Assassin power |
| `ASSASSIN_BACKSTAB_SCALING` | balance.json | 1.0 | 0.5–1.5 | Curve | Per-threshold multiplier increase; decrease to flatten the level scaling reward |
| `ASSASSIN_BACKSTAB_THRESHOLD` | balance.json | 5 | 3–8 | Gate | Hero levels between each Backstab scaling step |

### Chest and Loot Knobs

| Knob | File | Default | Safe Range | Category | Effect |
|------|------|---------|------------|----------|--------|
| `PITY_THRESHOLD` | balance.json | 5 | 3–10 | Gate | Consecutive raids without Rare+ before pity triggers; decrease to reduce frustration |
| `PARTICIPATION_CHEST_DROP_RATE` | balance.json | 0.20 | 0.10–0.40 | Gate | Probability of Participation Chest at end of any raid; affects "always progress" feel |
| `LEGENDARY_CHEST_EPIC_RATE` | balance.json | 0.75 | 0.60–0.85 | Curve | Probability Epic (vs. Legendary) on Legendary Chest guaranteed slot |
| `RARE_PLUS_TABLE_LEGENDARY_RATE` | balance.json | 0.08 | 0.05–0.15 | Curve | Probability of Legendary on Rare+ table rolls |
| `COMMON_TABLE_RARE_RATE` | balance.json | 0.10 | 0.05–0.20 | Curve | Probability of Rare on Common Table rolls |
| `CHEST_GOLD_RANGES` | balance.json | See §3.10 | ±30% per tier | Curve | Gold drop ranges per chest tier; adjust to change hero unlock pace |
| `CHEST_GOLD_DROP_CHANCES` | balance.json | See §3.10 | ±20% per tier | Gate | Probability of gold drop per chest tier |

### Hero Unlock Knobs

| Knob | File | Default | Safe Range | Category | Effect |
|------|------|---------|------------|----------|--------|
| `HERO_UNLOCK_COSTS` | balance.json | [150,200,250,300] | ±50 per tier | Gate | Gold cost per unlock tier; adjust to accelerate or slow hero variety acquisition |

---

## 8. Acceptance Criteria

### Functional Criteria

**FC-1: Hero Roster Loading**
All 20 heroes load from heroes.json at game start. The hero select screen displays all 20 heroes with correct name, type, role, element, slot configuration (weapon slot count + caps, quest slot count + caps), passive, active, and unlock status. No hero attribute is hardcoded in TypeScript.
- Pass: `heroes.json` parsed produces exactly 20 `HeroConfig` objects; all required fields present on every object; changing a hero's slot cap in JSON is reflected in-game without code changes.
- Fail: Any hero missing a required attribute; any hero attribute hardcoded.

**FC-2: 20-Point Budget Enforcement (NEW)**
The loadout screen starts every player with exactly 20 Raid Points to allocate. The hero selection does NOT deduct from this budget. The player allocates points to weapon and quest slots. Entry into the raid is blocked until exactly 20 points are allocated. Underfilling (< 20) or overfilling (> 20 or any slot over its cap) must prevent raid entry.
- Pass: Selecting any hero shows 20 Raid Points available. Attempting to over-cap a slot produces "Slot at maximum capacity" and the allocation is rejected. Attempting to enter the raid with 19 points allocated produces "You must allocate all 20 Raid Points." Attempting to enter with 21 produces the same.
- Fail: Any loadout with != 20 total points reaches the raid. Any slot with points exceeding its cap reaches the raid. Hero selection deducts any amount from the 20-point budget.

**FC-3: Slot Cap Enforcement Per Slot (NEW)**
Each weapon slot and quest slot enforces its individual cost cap. A Duelist's 10-point weapon slot accepts 1–10 point players. Attempting to place an 11-point player in any slot (if such a player exists) is rejected. A Warlord's 4-point cap slot does not accept any player priced above 4 points.
- Pass: Warlord 4-point cap slot rejects any player priced at 5+ points with "Exceeds slot limit." Duelist 10-point slot accepts all players priced 1–10.
- Fail: Any player placed in a slot exceeding that slot's cap reaches the raid.

**FC-4: Minimum One Point Per Slot (NEW)**
Every slot on the selected hero must have at least 1 point allocated before raid entry is permitted. A slot with 0 points allocated prevents raid entry.
- Pass: Attempting raid entry with any slot at 0 points produces "Each slot must have at least 1 point." After allocating 1 point to each slot, if the total is less than 20, the player must overspend remaining slots to reach 20 within their caps.
- Fail: A 0-point slot passes through to the raid. A player can "skip" a slot.

**FC-5: Hero Leveling Persistence**
RP earned during a raid converts 1:1 to XP on the hero used. XP persists across sessions. The hero advances to the next level when cumulative XP meets the threshold. The correct item slot unlocks at the correct level.
- Pass: Earning 500 RP on a fresh Warlord in raid 1 produces level 2 and unlocks the Head Slot. Closing and reopening the session shows the Warlord still at level 2 with 500 cumulative XP.
- Fail: XP not persisted; item slot unlocked at wrong level; XP lost on session end.

**FC-6: Assassin Backstab Scaling**
Backstab multiplier reads `ASSASSIN_BACKSTAB_BASE`, `ASSASSIN_BACKSTAB_SCALING`, and `ASSASSIN_BACKSTAB_THRESHOLD` from balance.json. Changing these values in JSON changes the multiplier without code changes.
- Pass: Assassin at level 1 produces ×2.0 on the 3rd event; at level 5 produces ×3.0; at level 10 produces ×4.0, all matching the formula in §4.6.
- Fail: Multiplier is hardcoded; level 4 and level 5 produce identical multipliers.

**FC-7: Item Class Restriction**
Items can only be equipped to heroes matching their `classRestriction` array. The equip UI does not display incompatible items on a hero's equipment panel.
- Pass: An item with `classRestriction: ["warlord"]` is not visible as equippable on the Mage equipment screen.
- Fail: Cross-class equip is possible through any UI path.

**FC-8: Item Persistence**
Equipped items persist on their hero across sessions. Unequipped items remain in inventory and do not disappear.
- Pass: Equipping Fieldhand's Cap on Warlord, ending session, and returning shows the item equipped on the Warlord.
- Fail: Item disappears from hero or inventory after session end.

**FC-9: Chest Drop Table Distribution**
Legendary Chest guaranteed first-slot roll produces only Epic or Legendary items. Common Table produces Common items approximately 60% of the time over 1,000 simulated rolls (within ±5% statistical tolerance).
- Pass: 1,000 Legendary Chest first-slot rolls contain zero Common or Uncommon items; 1,000 Common Table rolls produce 550–650 Common items.
- Fail: Any Common item on a Legendary Chest guaranteed slot; distribution outside the ±5% band.

**FC-10: Pity Timer**
After 5 consecutive raids with no Rare+ drop from any source, the next Common/Participation Chest roll automatically upgrades to the Rare+ table. Pity counter resets to 0 on any Rare+ acquisition.
- Pass: Simulating 5 raids with only Common outcomes and verifying the 6th raid's Common Chest roll produces Rare or higher; confirming counter resets after a Rare+ is acquired.
- Fail: 6th raid uses Common table despite pity threshold reached; counter does not reset on Rare+.

**FC-11: FP Payout Arithmetic**
Top-5 payouts sum to $195. The $5 difference is displayed as "Arena Fees." Player balance updates correctly after each raid.
- Pass: $80 + $50 + $30 + $25 + $10 = $195 verified in test; a player starting at $50 finishing 6th ends at $40.
- Fail: Payouts do not sum correctly; balance not updated; Arena Fees not displayed.

**FC-12: RP Rank to Chest Assignment**
RP rank 1st–5th receives the correct chest tier. Ties resolve using the documented hierarchy (FP total → kill shot count → earliest kill shot → alphabetical hero name).
- Pass: A simulated raid with known RP totals produces Legendary Chest for rank 1, Epic for rank 2, Rare for rank 3, Common for ranks 4 and 5.
- Fail: Incorrect chest tier assigned to any rank; tie not resolved by documented hierarchy.

**FC-13: Gold Drop Ranges**
Gold drops are integers within the documented ranges per chest tier. Gold accumulates on the player account and is deducted on hero unlock.
- Pass: 1,000 Rare Chest gold drops all fall in [15, 30]; purchasing a 150-Gold hero deducts exactly 150 from balance.
- Fail: Gold amount outside documented range; hero unlock does not deduct gold; Gold does not persist.

**FC-14: Necromancer Revenant Cap**
The Necromancer cannot have more than 3 active Revenants simultaneously. A 4th summon replaces the oldest active Revenant.
- Pass: Triggering 4 consecutive turnovers with the Necromancer results in 3 active Revenants on the field — not 4.
- Fail: 4 or more Revenants present simultaneously.

**FC-15: Gladiator Cap-Discipline Passive**
The Gladiator's passive grants +5% damage only to weapon slots filled at exactly their cap. Slots filled below cap generate no bonus.
- Pass: Gladiator with 3 of 4 slots at cap shows +15% total damage bonus. Slot filled at 3/4 of cap shows no individual slot bonus.
- Fail: Partial-cap slots receive the +5% bonus. All-slots bonus applies when any slot is underfilled.

### Experiential Criteria

**EC-1: Draft Strategy Legibility**
After reading a hero's slot configuration and one-sentence draft strategy, a new player can correctly describe who they would pick at the loadout screen without additional instruction.
- Validate via playtesting: give 5 new players the hero card for Duelist. Ask "who would you pick in the 10-point slot?" Expected answer: the most expensive, highest-projected player in the pool. If 4/5 players answer correctly, the design communicates.

**EC-2: 20-Point Allocation Feel**
Players report that filling every slot "feels right" and does not feel like a chore or a puzzle with no obvious answer.
- Validate via playtesting: observe whether players spend > 30 seconds on allocation decisions in early sessions. Long allocation time suggests slot configuration is confusing. Rapid, confident allocation suggests the design is communicating naturally.

**EC-3: Strategic Variety**
After 3 raids with a Wide hero (Warlord) and 3 raids with a Star hero (Duelist), players can articulate a meaningful strategic difference between the two without prompting.
- Validate via playtesting: post-session interview. If players cannot identify the difference, the slot configurations are not communicating different strategies.

**EC-4: Quest Slot Engagement (Cleric/Shaman/Warlock)**
Players using quest-heavy heroes report that the quest slots feel "important" and that hitting quests creates a different emotional experience than weapon scoring.
- Validate via playtesting: observe emotional reaction (verbal or behavioral) when quests resolve. Quest-heavy hero players should react to quest resolution differently than weapon scoring — more anticipation, more elation or frustration at resolution.
