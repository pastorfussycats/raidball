# Art Pipeline Priorities

## Current State
All visuals are programmatic (Graphics primitives). The animation system
supports directional facing, walk cycles, and hit states via CharacterSprite.
When real art arrives, swap the `_draw()` method for sprite sheet textures.

## Priority Tiers

### Tier 1 — Hero & Enemy Sprites (Highest Impact)
These are on screen 100% of the time. Biggest visual upgrade per asset.

| Asset | Current | Target | Frames Needed |
|-------|---------|--------|---------------|
| Earl (Boomer) | Blue circle body | Isometric character, 4-dir walk (4 frames each), idle, hit | ~20 frames |
| Karen (Gen X) | Pink circle body | Same rig, different character design | ~20 frames |
| Chad (Millennial) | Green circle body | Same rig | ~20 frames |
| Zoe (Gen Z) | Purple circle body | Same rig | ~20 frames |
| Basic Enemy | Red circle body | Generic mob, 4-dir walk | ~12 frames |
| Fast Enemy | Yellow circle body | Lean/quick mob variant | ~12 frames |
| Meaty Enemy | Brown circle body (larger) | Bulky mob variant | ~12 frames |
| Ranged Enemy | Purple circle body | Ranged mob with visible projectile | ~12 frames |
| Miniboss | Orange circle (large) | Distinct miniboss design | ~16 frames |
| Boss | Red circle (very large) | Full boss design with attack anims | ~24 frames |

### Tier 2 — Weapon Effects (Gameplay Clarity)
Players need to see what their weapons are doing.

| Asset | Current | Target |
|-------|---------|--------|
| Melee swing arc | White translucent arc | Colored arc matching weapon, trail effect |
| Aura ring | Blue ellipse | Pulsing ring with generation-themed particles |
| Projectile bullet | Orange ellipse | Distinct per weapon (phone dial, tape, etc.) |
| Orbital discs | Cyan circles | Floppy disk / fidget spinner sprite |
| Enemy projectile | Pink circle | Distinct enemy shot |
| Damage numbers | White text | Styled floating numbers with generation color |

### Tier 3 — Pickup Items (Reward Feedback)
| Asset | Current | Target |
|-------|---------|--------|
| DNA Gem | Blue hexagon | Glowing crystal with particle trail |
| Gold Coin | Gold circle | Spinning coin with $ |
| Food | Brown drumstick shape | Recognizable food item (chicken leg, pizza, etc.) |
| Booster | N/A | Glowing star or lightning bolt |

### Tier 4 — Level Tiles & Environment
| Asset | Current | Target |
|-------|---------|--------|
| Grass tiles | Green diamonds | Textured lawn tiles |
| Road tiles | Grey diamonds | Concrete/asphalt texture |
| Houses | Brown isometric boxes | Ranch house sprites with detail |
| Trees | Green rectangular blocks | Oak/pine tree sprites |
| Fences | Brown bars | Chain-link or wooden fence |
| Breakables | Simple shapes | Mailbox, flamingo, grill, shed sprites |

### Tier 5 — UI & Menu Art
| Asset | Current | Target |
|-------|---------|--------|
| Main menu background | CSS gradient | Illustrated suburban scene |
| Hero select portraits | Colored circles | Character portrait art |
| Weapon icons | Emoji | Pixel art or illustrated icons |
| Ability icons | Emoji | Same |
| Generation badges | Text + color | Illustrated badge with era aesthetic |

## Sprite Sheet Specifications
- **Format**: PNG sprite sheets (texture atlas)
- **Tile size**: 64x64 per frame (characters), 32x32 (items), 64x32 (tiles)
- **Animation**: 4 frames per direction, 4 directions = 16 walk frames
- **Color depth**: 32-bit RGBA with transparency
- **Style**: Pixel art or clean vector, consistent across all assets
- **Naming**: `{entity}-{direction}-{frame}.png` → packed into atlas

## Integration Path
1. Create sprite sheets using external tool (Aseprite, Photoshop, etc.)
2. Pack into texture atlas using free-tex-packer or similar
3. Load via PixiJS `Assets.load()` + `Spritesheet`
4. Replace `CharacterSprite._draw()` with `Sprite.texture = atlas.textures[frameName]`
5. Animation system already handles direction + state — just swap draw for texture
