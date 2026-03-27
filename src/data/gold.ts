/**
 * Gold Store — persistent in-game currency earned from raids.
 *
 * Gold is ALWAYS awarded at the end of a raid (win or lose) based on RP rank.
 * Gold is used to purchase new heroes in the Hero Shop.
 * Separate from the wallet (real money simulation).
 *
 * Persists to localStorage.
 */

const STORAGE_KEY = 'raidball_gold';

let _gold: number | null = null;

function _load(): number {
  if (_gold !== null) return _gold;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    _gold = raw !== null ? parseInt(raw, 10) : 0;
    if (isNaN(_gold)) _gold = 0;
  } catch {
    _gold = 0;
  }
  return _gold;
}

function _save(): void {
  if (_gold === null) return;
  try {
    localStorage.setItem(STORAGE_KEY, _gold.toString());
  } catch {
    // silently fail
  }
}

/** Get current gold balance. */
export function getGold(): number {
  return _load();
}

/** Add gold (from raid RP rewards). */
export function addGold(amount: number): void {
  _load();
  _gold = (_gold ?? 0) + Math.max(0, Math.round(amount));
  _save();
}

/** Spend gold (for hero purchases). Returns false if insufficient. */
export function spendGold(amount: number): boolean {
  const bal = _load();
  if (bal < amount) return false;
  _gold = bal - amount;
  _save();
  return true;
}

/** Reset gold to 0. */
export function resetGold(): void {
  _gold = 0;
  _save();
}
