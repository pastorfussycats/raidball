# PixiJS — Version Reference

| Field | Value |
|-------|-------|
| **Renderer** | PixiJS 8 |
| **Language** | TypeScript (strict) |
| **Build Tool** | Vite |
| **Audio** | Howler.js |
| **Project Pinned** | 2026-03-23 |
| **LLM Knowledge Cutoff** | May 2025 |
| **Risk Level** | LOW — all stack components are within LLM training data |

## Stack Overview

This project uses a web-native game development stack instead of a traditional
game engine. All components are standard web technologies:

| Component | Role | Version |
|-----------|------|---------|
| PixiJS | 2D WebGL renderer, sprite batching, particle containers | 8.x |
| TypeScript | Language, strict mode | 5.x |
| Vite | Dev server (HMR), production bundler | 6.x |
| Howler.js | Web Audio abstraction | 2.x |
| Vitest | Unit testing | 2.x |

## Key PixiJS 8 APIs for This Project

| API | Use Case |
|-----|----------|
| `Application` | Game bootstrap, ticker, renderer setup |
| `Container` | Scene graph, layer management |
| `Sprite` | Individual game entities |
| `ParticleContainer` | Mass rendering for projectiles/enemies (thousands of sprites) |
| `Assets` | Async asset loading, sprite sheet parsing |
| `Spritesheet` | Texture atlas support |
| `Ticker` | Game loop with delta time |
| `Graphics` | Debug rendering, simple shapes |

## Note

All stack components are well within the LLM's training data. No migration
guides or breaking-changes docs are needed. If a specific PixiJS 8 API
behaves unexpectedly, verify against https://pixijs.download/release/docs/index.html.
