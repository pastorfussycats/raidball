/**
 * @file audio-manager.ts
 * RaidBall — audio playback module.
 *
 * Lazy Howl instances per sound effect. Each function is safe to call even if
 * the audio file does not yet exist — errors are caught and silently ignored
 * so missing assets never crash the game.
 *
 * Audio files expected in /public/audio/:
 *   hit.wav         — short weapon hit sound
 *   quest.wav       — quest/prop-bet completion chime
 *   boss-rage.wav   — boss rage phase transition
 *   boss-defeat.wav — boss defeat fanfare
 */

import { Howl } from 'howler';

// ---------------------------------------------------------------------------
// Lazy instances
// ---------------------------------------------------------------------------

let _hit: Howl | undefined;
let _quest: Howl | undefined;
let _bossRage: Howl | undefined;
let _bossDefeat: Howl | undefined;

function _getHit(): Howl {
  _hit ??= new Howl({ src: ['/audio/hit.wav'], volume: 0.4 });
  return _hit;
}

function _getQuest(): Howl {
  _quest ??= new Howl({ src: ['/audio/quest.wav'], volume: 0.6 });
  return _quest;
}

function _getBossRage(): Howl {
  _bossRage ??= new Howl({ src: ['/audio/boss-rage.wav'], volume: 0.5 });
  return _bossRage;
}

function _getBossDefeat(): Howl {
  _bossDefeat ??= new Howl({ src: ['/audio/boss-defeat.wav'], volume: 0.8 });
  return _bossDefeat;
}

// ---------------------------------------------------------------------------
// Hit throttle
// ---------------------------------------------------------------------------

let _lastHitTime = 0;
const HIT_THROTTLE_MS = 200;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Play weapon-hit sound, throttled to avoid spam. */
export function playHit(): void {
  const now = Date.now();
  if (now - _lastHitTime < HIT_THROTTLE_MS) return;
  _lastHitTime = now;
  try { _getHit().play(); } catch { /* audio file not yet present */ }
}

/** Play quest / prop-bet completion chime. */
export function playQuestComplete(): void {
  try { _getQuest().play(); } catch { /* audio file not yet present */ }
}

/** Play boss rage-phase transition sound. */
export function playBossRage(): void {
  try { _getBossRage().play(); } catch { /* audio file not yet present */ }
}

/** Play boss defeat fanfare. */
export function playBossDefeat(): void {
  try { _getBossDefeat().play(); } catch { /* audio file not yet present */ }
}
