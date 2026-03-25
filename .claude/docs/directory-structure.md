# Directory Structure

```text
/
├── CLAUDE.md                    # Master configuration
├── .claude/                     # Agent definitions, skills, hooks, rules, docs
├── package.json                 # Node dependencies and scripts
├── tsconfig.json                # TypeScript configuration (strict mode)
├── vite.config.ts               # Vite build configuration
├── index.html                   # Entry HTML (hosts the canvas)
├── src/                         # Game source code
│   ├── main.ts                  # Entry point — bootstraps PixiJS Application
│   ├── core/                    # Engine-level systems (game loop, pooling, spatial hash, scene manager)
│   ├── gameplay/                # Game mechanics (weapons, enemies, choice matrix, leveling)
│   ├── entities/                # Entity definitions (heroes, mobs, projectiles, pickups)
│   ├── systems/                 # ECS-style systems (movement, collision, spawning, damage)
│   ├── ui/                      # HUD, menus, choice matrix overlay, meta progression screen
│   ├── audio/                   # Audio manager, sound definitions
│   ├── data/                    # JSON config loaders and type definitions
│   └── utils/                   # Shared utilities (math, isometric helpers, debug)
├── public/                      # Static assets served by Vite (copied to dist/)
│   ├── sprites/                 # Sprite sheets and texture atlases
│   ├── audio/                   # Sound effects and music files
│   ├── data/                    # JSON config files (weapons, enemies, waves, balance)
│   └── fonts/                   # Web fonts
├── design/                      # Game design documents (gdd, narrative, levels, balance)
├── docs/                        # Technical documentation (architecture, api, postmortems)
│   └── engine-reference/        # Stack version reference
├── tests/                       # Test suites (Vitest)
├── tools/                       # Build and pipeline tools (atlas packing, CI scripts)
├── prototypes/                  # Throwaway prototypes (isolated from src/)
└── production/                  # Production management (sprints, milestones, releases)
    ├── session-state/           # Ephemeral session state (active.md — gitignored)
    └── session-logs/            # Session audit trail (gitignored)
```
