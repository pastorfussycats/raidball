# Level Environments Design Document

## Overview

Generational Wealth features 4 large, scrolling isometric levels -- one per generation.
Each level is a vast traversable environment that tells the story of its era through
tileset, obstacles, breakables, and a signature geographic feature. Levels should feel
almost endless; the player discovers new areas throughout the full 15-minute run.

## Player Fantasy

Feel transported into a generation's world. Recognize the cultural details. Use the
terrain strategically -- chokepoints for melee, open areas for kiting, obstacles for
cover. The environment is not just a backdrop; it shapes how you fight.

## Detailed Rules

### Common Level Rules

- **Size:** Large enough that a player moving at base speed for 15 minutes cannot
  fully explore every area. The map should feel boundless.
- **Viewpoint:** Isometric 2D sprites with tile-based rendering
- **Obstacles:** Indestructible. Block movement and (usually) projectiles. Define
  combat spaces.
- **Breakables:** Destructible objects. Drop from Breakable Loot Table (gold / food /
  boosters). Each has a hit count to destroy.
- **Timer:** 15 minutes. New wave every minute. Minibosses at 5 and 10 min. Boss at
  15 min.
- **Wrapping:** Levels may wrap or use soft boundaries (environmental decay, void edges)
  to contain the play area while feeling infinite.

---

## Level 1: Boomer Generation -- "The Neighborhood"

### Tileset Theme

Sprawling 1960s-70s American suburban neighborhood. Green lawns, concrete driveways,
ranch-style houses, chain-link fences. Palette: warm amber, olive green, harvest gold,
avocado. Mad Men meets Leave It to Beaver, stretching forever.

### Core Map Element: The Ceaseless Cul-de-Sac

Massive winding road network that loops and branches but never leads anywhere. Roads
form primary navigation corridors with houses and yards as terrain between them. The
map wraps so it feels like going deeper into infinite suburbs.

Key areas:
- **Central Park:** Large open combat arena surrounded by tighter residential streets
- **The Boulevard:** Long straight road stretching across a large map section -- natural
  kiting lane for ranged builds

### Obstacles (Indestructible)

| Obstacle | Size | Description | Gameplay Effect |
|----------|------|-------------|-----------------|
| Ranch Houses | Large | Rectangular, spaced with yards between | Block movement + projectiles. Most common obstacle. |
| Station Wagons | Medium | Parked on driveways and roadsides | Partial cover. Some in driveways (tight), some on roads. |
| Oak Trees | Large | Old trees in yards and park | Block movement at trunk. Canopy overlaps sprites visually. |
| Chain-Link Fences | Linear | Along property lines | Create corridors, force pathing. Cannot cross but enemies see through. |

### Breakables (Drop Loot)

| Breakable | Hits | Loot | Visual |
|-----------|------|------|--------|
| Mailboxes | 1 | Low gold (1-3) | Small metal boxes on curbs |
| Lawn Flamingos | 1 | Low gold or food | Pink plastic flamingos in yards |
| Barbecue Grills | 2-3 | Guaranteed food + moderate gold | Smoking grills on patios |
| Garden Sheds | 4-5 | High gold + booster chance | Wooden sheds, reward for exploration |

### Visual Storytelling

- American flags on porches
- "For Sale" signs on lawns (neighborhood slowly emptying)
- Sprinklers running on lawns with nobody home
- Newspapers piling up on doorsteps
- Church steeple in background (parallax layer)
- Water tower with town name
- Further from center: houses show age -- peeling paint, overgrown lawns
- Edge of map: suburbs decaying into forgotten exurbia
- Faint oldies radio music in background

### Gameplay Implications

- Street grid creates lanes and corridors. Enemies funnel down roads -- frontal melee
  and projectile weapons strong.
- Yards between houses create small arena pockets where player can get surrounded.
- Central park is main open-field fight space. Waves converge there. Aura builds thrive.
- Chain-link fence corridors reward terrain use -- kite along fence, enemies stack up
  for piercing projectiles.
- Boulevard is the "kiting highway" -- ranged players love it, melee players avoid it.

### Best Weapon Types

Projectile (boulevards), Frontal Melee (streets)

---

## Level 2: Gen X Generation -- "The Strip Mall Wasteland"

### Tileset Theme

Decaying 1980s-90s commercial district. Strip malls, parking lots, shuttered movie
theater, abandoned storefronts, highway overpass. Palette: muted teal, concrete gray,
faded neon pink, rust orange. The forgotten parts of American sprawl. Perpetual late
afternoon light.

### Core Map Element: The Overpass

Massive concrete highway overpass cuts diagonally across the entire map, creating
two-level combat. Players travel along surface streets below (shadowed, enclosed) or
find ramps up to the overpass road (elevated, exposed, long sightlines).

The overpass divides the map in half. To cross: go under via underpasses or ramp up
and over. Creates two distinct combat zones with controlled access points.

Key areas:
- **Parking Lots:** Large open areas for kiting
- **Strip Mall Corridors:** Covered walkways in front of stores (tight chokepoints)
- **Pillar Forest:** Under the overpass, thick cylindrical pillars create a weaving
  combat zone
- **Overpass Road:** Elevated long lane, exposed with limited escape (two ramps)

### Obstacles (Indestructible)

| Obstacle | Size | Description | Gameplay Effect |
|----------|------|-------------|-----------------|
| Strip Mall Buildings | Very Large | Long rectangular, faded signage | Walls defining major map sections. Covered walkways create corridors. |
| Dumpsters | Medium | Metal, behind buildings | Provide cover. Clustered in back-alleys. |
| Highway Pillars | Large/Cylindrical | Thick concrete pillars under overpass | Create pillar forest -- weave between them. Unique combat zone. |
| Jersey Barriers | Low/Linear | Concrete walls on roads | Block movement but projectiles fly over. Half-cover situations. |

### Breakables (Drop Loot)

| Breakable | Hits | Loot | Visual |
|-----------|------|------|--------|
| Newspaper Boxes | 1 | Low gold | Small metal boxes on sidewalks |
| Shopping Carts | 1 | Low gold + knockback burst | Scattered across parking lots. Rolls into nearby enemies on break. |
| Arcade Cabinets | 3-4 | Moderate gold | Near theater/storefronts. Pixel-explosion effect. |
| Neon Signs | 2-3 | Guaranteed gold | On facades or fallen. Electric spark on destruction. |

### Visual Storytelling

- "Going Out of Business" and "Space Available" signs on storefronts
- Blockbuster-like video store with lights half-on
- Graffiti on overpass pillars -- band logos, anarchy symbols, "Class of '92"
- Movie theater marquee with missing letters
- Broken payphones
- Laundromat with clothes still in machines (through window)
- Crows on power lines. Stray cat sprite in background.
- Overpass road empty -- no cars, just trash blowing across
- Everything feels like it was busy once and then just... wasn't

### Gameplay Implications

- Parking lots: large open areas for kiting and area-denial. Drop/Zone weapons
  create minefields across asphalt.
- Strip mall walkways: tight corridors where melee builds dominate, enemies stack up.
- Pillar forest (underpass): unique weaving zone. Side-melee and orbital weapons excel.
  Ranged weapons have lines of fire broken.
- Overpass road: massive exposed lane. Great for projectile builds, dangerous if
  surrounded (limited escape via two ramps).
- Access points between halves create strategic chokepoints during boss fights.

### Best Weapon Types

Zone/Drop (parking lots), Side Melee (walkways)

---

## Level 3: Millennial Generation -- "The Open Office"

### Tileset Theme

Surreal, impossibly large open-plan office that blends into coworking cafes, food
courts, and startup incubators. Palette: millennial pink, subway tile white, exposed
brick orange, Edison-bulb amber. Everything is "designed" but goes on forever,
becoming a capitalist fever dream. WeWork meets IKEA meets infinite content.

### Core Map Element: The Forever Food Court

Massive central hub -- open food court / social space with communal tables, food truck
stalls, and a stage area. Largest open combat zone in the level. Connects all quadrants
via hub-and-spoke layout.

Key areas:
- **Food Court Hub:** Big arena for wave fights
- **Open Office Zones:** Dense desk cluster fields in each spoke
- **Server Room Corridors:** Tight, dark, maze-like single-file passages
- **Breakout Zones:** Scattered open areas with "fun" furniture

### Obstacles (Indestructible)

| Obstacle | Size | Description | Gameplay Effect |
|----------|------|-------------|-----------------|
| Standing Desks | Medium | Rectangular, in cluster patterns | Most common. Some isolated, some form long rows (walls). Projectiles clear them. |
| Server Racks | Large | Tall black monoliths in server rooms | Block everything. Create dark maze corridors. |
| Exposed Brick Walls | Medium/Linear | Decorative half-walls and partitions | Define spaces without fully enclosing. |
| Foosball/Ping-Pong Tables | Medium | "Fun" office furniture in breakout areas | Ironic obstacles given the combat around them. |

### Breakables (Drop Loot)

| Breakable | Hits | Loot | Visual |
|-----------|------|------|--------|
| Succulents | 1 | Tiny gold | Potted plants on desks. EVERYWHERE. Satisfying pot-shatter. |
| Bean Bag Chairs | 2 | Low-moderate gold | In creative zones. Burst into bean shower. |
| Espresso Machines | 3 | Guaranteed food (coffee heals) | On countertops. Steam burst visual. |
| Inspirational Quote Signs | 2 | Gold | "Live Laugh Love" / "Hustle Harder" / "We're a Family Here." Text cracks before shattering. Deeply satisfying. |

### Visual Storytelling

- Whiteboards with "Q3 OKRs" and "SYNERGY" half-erased. Post-it notes everywhere.
- Kombucha station. Meditation room (tiny glass box with single cushion).
- Motivational posters that become desperate deeper in ("YOU ARE ENOUGH" near center,
  "WHY AREN'T YOU ENOUGH" near edges).
- Screens showing perpetual loading bars, Slack notifications, declining stock tickers.
- Warm Edison bulbs in center, harsh fluorescent at edges -- cool startup facade
  wearing thin.
- Avocado toast debris on tables. Bike rack with one remaining fixie.
- Far reaches: office clearly abandoned -- desks overturned, "FINAL NOTICE" papers,
  a single crooked poster: "It's Going to Be Okay."

### Gameplay Implications

- Desk clusters create dense obstacle field. No long kiting lines. Favors aura weapons,
  orbital weapons, and side-melee.
- Server room corridors: tightest spaces in the game. Single-file enemy funnels.
  Frontal melee and piercing projectiles dominate.
- Food court hub: biggest open arena. Ideal for drop/zone weapons and large-wave fights.
- Hub-and-spoke means players choose their terrain: "fight in the open" vs "pull enemies
  into corridors."
- Highest breakable density of all levels (succulents everywhere). Best level for
  farming breakable loot.

### Best Weapon Types

Aura (desk mazes), Frontal Melee (server rooms)

---

## Level 4: Gen Z Generation -- "The Infinite Feed"

### Tileset Theme

Surreal digital/physical hybrid landscape. The internet became a place. Neon-lit streets
blend into AR overlays, holographic billboards, impossible architecture. Palette: electric
purple, cyan, hot pink, deep black. Akihabara crossed with Tron crossed with a TikTok
For You Page made physical. Most visually intense level. Final stage.

### Core Map Element: The Algorithm Bridge

Massive suspension bridge made of light and data spanning a dark void cutting through
the map center. Wide enough for combat but no side rails -- enemies can be knocked off
edges (instant kill, no loot drop -- risk/reward for knockback builds).

Below the bridge: the void is traversable on floating platform islands (small,
disconnected, dangerous). Bridge is main highway between map halves; brave players take
the "low road" across platforms for riskier route with bonus loot spawns.

Key areas:
- **The Bridge:** Wide elevated combat lane with edge kills
- **Void Platforms:** Small floating islands with bonus loot, fall damage risk
- **Main Land:** Moderate obstacle density with most variety
- **Decomposing Edges:** Map borders where reality breaks down -- final boss arena

### Obstacles (Indestructible)

| Obstacle | Size | Description | Gameplay Effect |
|----------|------|-------------|-----------------|
| Holographic Billboards | Large | Floating screens, scrolling content | Block movement + projectiles. **ROTATE SLOWLY** -- combat landscape changes over time. Only moving obstacles in the game. |
| Ring Light Towers | Medium/Cylindrical | Tall pillars with glowing rings | Vertical obstacles dotting landscape. Visual atmosphere. |
| Streaming Pods | Medium | Enclosed glass booths | Some have flickering holographic "people" inside. |
| Data Monoliths | Very Large | Black slabs covered in scrolling code | Create walls near void edges. Occasionally pulse with light. |

### Breakables (Drop Loot)

| Breakable | Hits | Loot | Visual |
|-----------|------|------|--------|
| Notification Bubbles | 1 | Low gold | Floating red circles with numbers. Pop satisfyingly. Everywhere. |
| Clout Crystals | 2-3 | Moderate gold | Geometric crystals, social media colors. Prismatic shard shatter. |
| Meme Terminals | 3 | Good gold | Standing screens with rotating images. Burst of pixelated data. |
| Hype Crates | 4-5 | High gold + booster chance | Neon-edged crates that pulse. Vibrate more as you hit them. |

### Visual Storytelling

- Ground shifts between real materials and digital patterns (pixel grids, scrolling code)
- Chat messages scroll in background: "GG" "POG" "first" "who asked" (atmosphere only)
- Cancel symbols (red circles with lines) as graffiti, more frequent near void
- Void contains swirling data streams, floating emoji, ghostly distant "feeds"
- Near edges: environment decomposes -- textures become pixels, geometry becomes
  wireframe, colors desaturate. Reaching the edge of the content.
- Giant moon/planet in sky that is clearly a profile picture. It watches.
- Slight chromatic aberration effect everywhere. Beautiful but not quite right.

### Gameplay Implications

- Algorithm Bridge: signature space. Knockback builds lethal (push enemies off edge).
  Player can also be cornered. High risk, high reward.
- Rotating holographic billboards: ONLY level where obstacle layout changes during play.
  Combat spaces open and close. Requires adaptation.
- Void platforms: risk/reward exploration. Small platforms = tight fights. Walking off
  edge costs HP. Bonus loot incentivizes going there. Orbital and aura builds safest.
- Most aggressive enemy spawns. Environment matches the chaos. Sensory overload is
  intentional -- mirrors information overload theme.
- Decomposing edges serve as "don't go here" signal AND final boss arena -- fighting
  at the edge of reality.

### Best Weapon Types

Orbital (platforms), Knockback (bridge)

---

## Level Comparison Matrix

| Feature | Neighborhood (Boomer) | Strip Mall (Gen X) | Open Office (Mill) | Infinite Feed (Gen Z) |
|---|---|---|---|---|
| Palette | Amber/olive/gold | Teal/gray/rust | Pink/white/brick | Purple/cyan/pink |
| Openness | Mixed | Very open + tight alleys | Dense obstacles + big hub | Mixed + void zones |
| Chokepoints | Fences, streets | Underpasses, walkways | Server rooms, desk rows | Bridge, platforms |
| Unique Mechanic | None (introductory) | Two-level overpass | Hub-and-spoke | Rotating obstacles, void edges |
| Breakable Density | Low-moderate | Moderate | High | Moderate-high |
| Mood | Nostalgic, fading warmth | Abandoned, melancholic | Ironic dread, exhaustion | Overwhelming chaos |
| Difficulty | Easiest (starter) | Medium | Medium-hard | Hardest |

## Formulas

- Map size: defined in tiles. Target: large enough that base-speed hero cannot traverse
  fully in 15 minutes.
- Breakable respawn: breakables do NOT respawn. Once broken, they stay broken for the run.
- Breakable loot table: defined in `public/data/breakable-loot.json`
- Obstacle density per zone: tunable per-area in level config

## Edge Cases

- Player reaches map edge: soft boundary (environmental decay for Gen Z; road that
  loops back for Boomer; dead-end parking lot for Gen X; wall of servers for Millennial)
- Rotating billboards (Gen Z): if an enemy or player is at the billboard position when
  it rotates, they are pushed to the nearest open space (no damage, just displacement)
- Void fall (Gen Z platforms): costs 10% of max HP, respawns player at nearest
  land/bridge tile. Not instant death for player (only for enemies knocked off).
- Breakable blocking projectile: breakables do NOT block projectiles. Only obstacles do.

## Dependencies

- Tile rendering system (isometric grid)
- Collision system (obstacle + breakable interaction)
- Parallax background system (visual depth layers)
- Loot table system (breakable drops)
- Enemy spawning system (wave locations relative to map features)
- Camera system (scrolling, following player across large maps)

## Tuning Knobs

- Map dimensions per level
- Obstacle density and placement
- Breakable count and distribution
- Breakable HP values
- Loot table weights
- Void platform spacing (Gen Z)
- Billboard rotation speed (Gen Z)
- Parallax scroll speeds

## Acceptance Criteria

- [ ] Each level loads with correct tileset and color palette
- [ ] Core map element (cul-de-sac / overpass / food court / bridge) is functional
- [ ] All 4 obstacle types per level block movement correctly
- [ ] All 4 breakable types per level are destructible and drop loot
- [ ] Levels feel large -- player cannot fully explore in 15 minutes
- [ ] Visual storytelling details are present and readable at gameplay speed
- [ ] Gen Z rotating billboards change combat space dynamically
- [ ] Gen Z void platforms allow traversal with fall-HP-cost
- [ ] Each level favors different weapon archetypes through layout
- [ ] Performance: 60fps maintained with full mob count on all levels
