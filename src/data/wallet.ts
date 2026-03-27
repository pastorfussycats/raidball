/**
 * Wallet Store — persistent simulated currency for RaidBall.
 *
 * - Starts at $50.00
 * - Each raid entry costs $10.00
 * - Winnings from FP top-5 placements are added back
 * - Persists to localStorage
 * - When balance hits $0, player is locked out until reset
 *
 * spec: design/gdd/raidball-concept.md (entry fee + payout)
 */

const STORAGE_KEY = 'raidball_wallet';
const STARTING_BALANCE = 50.00;
const RAID_ENTRY_FEE = 10.00;

// ---------------------------------------------------------------------------
// Internal state
// ---------------------------------------------------------------------------

let _balance: number | null = null;

function _load(): number {
  if (_balance !== null) return _balance;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    _balance = raw !== null ? parseFloat(raw) : STARTING_BALANCE;
    if (isNaN(_balance)) _balance = STARTING_BALANCE;
  } catch {
    _balance = STARTING_BALANCE;
  }
  return _balance;
}

function _save(): void {
  if (_balance === null) return;
  try {
    localStorage.setItem(STORAGE_KEY, _balance.toFixed(2));
  } catch {
    // silently fail
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Get current wallet balance. */
export function getBalance(): number {
  return _load();
}

/** Check if player can afford a raid entry. */
export function canAffordRaid(): boolean {
  return _load() >= RAID_ENTRY_FEE;
}

/** Deduct raid entry fee. Returns false if insufficient funds. */
export function deductEntryFee(): boolean {
  const bal = _load();
  if (bal < RAID_ENTRY_FEE) return false;
  _balance = Math.round((bal - RAID_ENTRY_FEE) * 100) / 100;
  _save();
  return true;
}

/** Add winnings to wallet (from FP top-5 placement). */
export function addWinnings(amount: number): void {
  _load();
  _balance = Math.round((_balance! + Math.max(0, amount)) * 100) / 100;
  _save();
}

/** Get the raid entry fee amount. */
export function getEntryFee(): number {
  return RAID_ENTRY_FEE;
}

/** Check if wallet is empty (out of money). */
export function isBroke(): boolean {
  return _load() < RAID_ENTRY_FEE;
}

/** Reset all progression — wallet back to $50, hero levels reset. */
export function resetWallet(): void {
  _balance = STARTING_BALANCE;
  _save();
}

/** Full game reset — wallet + hero progression. */
export function resetAllProgression(): void {
  resetWallet();
  try {
    localStorage.removeItem('raidball_hero_progression');
  } catch {
    // silently fail
  }
}
