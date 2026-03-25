/**
 * Armory Screen — weapon and ability collection viewer.
 *
 * Shows all weapons and abilities with diamond requirements for locked items.
 * Detailed stat cards for unlocked items showing tier progression.
 */
import type { ISaveState } from '../core/save-system.js';
import { PROGRESSION_PATH } from '../systems/progression-path.js';

/** Weapon display data */
interface IWeaponDisplay {
  readonly id: string;
  readonly name: string;
  readonly archetype: string;
  readonly generation: string;
  readonly icon: string;
  readonly description: string;
  readonly tier1Stats: string;
  readonly tier4Stats: string;
  readonly evolutionName: string | null;
}

/** Ability display data */
interface IAbilityDisplay {
  readonly id: string;
  readonly name: string;
  readonly generation: string;
  readonly icon: string;
  readonly description: string;
  readonly tierEffects: string[];
  readonly evolutionPair: string | null;
}

/** All weapons for display */
const ALL_WEAPONS: IWeaponDisplay[] = [
  { id: 'record-player', name: 'Record Player', archetype: 'Proximity Aura', generation: 'Boomer', icon: '🎵',
    description: 'Emits a constant damage field around Earl. Low per-tick damage, hits all enemies in range.',
    tier1Stats: 'DMG 6 · CD 0.35s · Radius 1.5u', tier4Stats: 'DMG 25 · CD 0.20s · Radius 2.8u',
    evolutionName: 'Woodstock Spirit' },
  { id: 'rotary-phone', name: 'Rotary Phone', archetype: 'Projectile', generation: 'Boomer', icon: '☎️',
    description: 'Heavy single projectile that auto-aims at nearest enemy. Slow fire rate, high damage per hit.',
    tier1Stats: 'DMG 15 · CD 0.8s · 1 bullet', tier4Stats: 'DMG 42 · CD 0.45s · 3 bullets, pierce 2',
    evolutionName: 'Dial-Up Overdrive' },
  { id: 'pocket-watch', name: 'Pocket Watch', archetype: 'Melee Front', generation: 'Boomer', icon: '⚔',
    description: 'Wide arc slash in front of hero. Hits all enemies in the arc. Short range, moderate speed.',
    tier1Stats: 'DMG 12 · CD 0.6s · 92° arc · 1.5u range', tier4Stats: 'DMG 40 · CD 0.3s · 183° arc · 2.2u',
    evolutionName: 'Golden Pension' },
  { id: 'golf-club', name: 'Golf Club', archetype: 'Burst Aura', generation: 'Boomer', icon: '🛡',
    description: 'Pulsing defensive burst with knockback. Slower than Record Player but provides crowd control.',
    tier1Stats: 'DMG 15 · CD 3.0s · Radius 2.0u', tier4Stats: 'DMG 45 · CD 1.5s · Radius 3.2u',
    evolutionName: 'Golden Parachute' },
  { id: 'floppy-disk', name: 'Floppy Disk', archetype: 'Orbital', generation: 'Gen X', icon: '💿',
    description: 'Orbiting discs that damage enemies on contact. Passive defense ring around hero.',
    tier1Stats: 'DMG 6 · 3 discs · Radius 1.8u', tier4Stats: 'DMG 20 · 6 discs · Radius 2.6u',
    evolutionName: 'Corrupted Orbit' },
  { id: 'house-key', name: 'House Key', archetype: 'Melee Sides', generation: 'Gen X', icon: '🔑',
    description: 'Fast dual side-slashes to left and right simultaneously. Agile rogue playstyle.',
    tier1Stats: 'DMG 8 · CD 0.5s · Dual 57° arcs · 1.4u', tier4Stats: 'DMG 25 · CD 0.3s · Dual 126° arcs · 2.2u',
    evolutionName: null },
  { id: 'modem', name: 'Modem', archetype: 'Burst Projectile', generation: 'Millennial', icon: '📞',
    description: 'Rapid 3-round burst at nearest enemy. Classic shooter feel with kiting potential.',
    tier1Stats: 'DMG 10 · CD 1.0s · 3-burst', tier4Stats: 'DMG 28 · CD 0.55s · 6-burst, pierce 2',
    evolutionName: null },
  { id: 'fidget-spinner', name: 'Fidget Spinner', archetype: 'Fast Orbital', generation: 'Gen Z', icon: '🌀',
    description: 'Fast-spinning orbital blades. Aggressive close-range defense with high rotation speed.',
    tier1Stats: 'DMG 7 · 2 discs · Fast spin', tier4Stats: 'DMG 18 · 5 discs · Very fast',
    evolutionName: null },
  // --- NEW WEAPONS (8) ---
  { id: 'tv-dinner', name: 'TV Dinner', archetype: 'Drop Zone', generation: 'Boomer', icon: '📺',
    description: 'Drops a frozen tray that thaws and releases a cold burst, slowing nearby enemies.',
    tier1Stats: 'DMG 10 · CD 4.0s · Zone 2.0u', tier4Stats: 'DMG 35 · CD 2.5s · 2 zones + slow',
    evolutionName: null },
  { id: 'lawn-sprinkler', name: 'Lawn Sprinkler', archetype: 'Rotating Aura', generation: 'Boomer', icon: '💦',
    description: 'A rotating narrow damage sweep that circles the hero, hitting enemies in its path.',
    tier1Stats: 'DMG 8 · CD 0.4s · Radius 2.0u', tier4Stats: 'DMG 26 · CD 0.25s · Radius 3.2u',
    evolutionName: null },
  { id: 'cassette-tape', name: 'Cassette Tape', archetype: 'Boomerang', generation: 'Gen X', icon: '📼',
    description: 'Launches a tape that arcs outward and returns. Damages on both the outgoing and return trip.',
    tier1Stats: 'DMG 12 · CD 1.2s · 1 tape · pierce 3', tier4Stats: 'DMG 38 · CD 0.65s · 3 tapes · pierce 8',
    evolutionName: null },
  { id: 'beeper', name: 'Beeper', archetype: 'Delayed Projectile', generation: 'Gen X', icon: '📟',
    description: 'Fires a projectile that embeds in an enemy and detonates after 0.5s, dealing splash damage.',
    tier1Stats: 'DMG 20 · CD 1.5s · 1 shot', tier4Stats: 'DMG 58 · CD 0.8s · 2 shots',
    evolutionName: null },
  { id: 'ikea-manual', name: 'IKEA Manual', archetype: 'Drop Zone', generation: 'Millennial', icon: '📄',
    description: 'Drops instruction pages on the ground. Enemies walking over them take damage and are slowed.',
    tier1Stats: 'DMG 6 · CD 5.0s · Zone 4s', tier4Stats: 'DMG 22 · CD 3.0s · 2 manuals + slow',
    evolutionName: null },
  { id: 'selfie-stick', name: 'Selfie Stick', archetype: 'Melee Front', generation: 'Millennial', icon: '🤳',
    description: 'Extended-reach frontal swing. Every 5th swing triggers a blinding flash that stuns enemies.',
    tier1Stats: 'DMG 15 · CD 0.9s · 2.0u range', tier4Stats: 'DMG 45 · CD 0.5s · 3.0u · stun flash',
    evolutionName: null },
  { id: 'energy-drink', name: 'Energy Drink', archetype: 'Melee Sides', generation: 'Gen Z', icon: '🥤',
    description: 'Throws cans in all directions that ricochet off enemies. Fast and chaotic area coverage.',
    tier1Stats: 'DMG 10 · CD 0.6s · 1.6u range', tier4Stats: 'DMG 32 · CD 0.35s · 2.6u range',
    evolutionName: null },
  { id: 'ring-light', name: 'Ring Light', archetype: 'Debuff Aura', generation: 'Gen Z', icon: '💡',
    description: 'Emits a light field that slows enemies and amplifies damage from all other weapons.',
    tier1Stats: 'Slow 20% · Radius 2.5u', tier4Stats: 'Slow 30% · Radius 4.0u · +20% DMG amplify',
    evolutionName: null },
];

/** All abilities for display */
const ALL_ABILITIES: IAbilityDisplay[] = [
  { id: 'lawn-maintenance', name: 'Lawn Maintenance', generation: 'Boomer', icon: '🌿',
    description: 'Flat damage bonus added to every weapon hit.',
    tierEffects: ['+5 DMG', '+10 DMG', '+18 DMG', '+28 DMG'], evolutionPair: 'Pocket Watch' },
  { id: 'grill-master', name: 'Grill Master', generation: 'Boomer', icon: '🔥',
    description: 'Heal HP on every enemy kill.',
    tierEffects: ['+3 HP/kill', '+5 HP/kill', '+8 HP/kill', '+12 HP/kill'], evolutionPair: 'Floppy Disk' },
  { id: 'mixtape-mastery', name: 'Mixtape Mastery', generation: 'Boomer', icon: '📼',
    description: 'Increase XP gain from all sources.',
    tierEffects: ['+15% XP', '+25% XP', '+35% XP', '+50% XP'], evolutionPair: 'Record Player' },
  { id: 'social-security', name: 'Social Security', generation: 'Boomer', icon: '❤️',
    description: 'Increase max HP and HP regeneration.',
    tierEffects: ['+15 HP, +0.5 regen', '+25 HP, +1.0 regen', '+40 HP, +1.5 regen', '+60 HP, +2.0 regen'], evolutionPair: 'Golf Club' },
  { id: 'side-hustle', name: 'Side Hustle', generation: 'Boomer', icon: '💨',
    description: 'Increase hero movement speed.',
    tierEffects: ['+10% SPD', '+18% SPD', '+25% SPD', '+35% SPD'], evolutionPair: 'Rotary Phone' },
  { id: 'bootstraps', name: 'Bootstraps', generation: 'Boomer', icon: '👢',
    description: 'Increase pickup magnet range.',
    tierEffects: ['+8% range', '+15% range', '+22% range', '+30% range'], evolutionPair: null },
  { id: 'woodstock-spirit-ability', name: 'Woodstock Spirit', generation: 'Boomer', icon: '☮️',
    description: 'Increase weapon area of effect.',
    tierEffects: ['+10% area', '+18% area', '+25% area', '+35% area'], evolutionPair: null },
  { id: 'neighborhood-bbq', name: 'Neighborhood BBQ', generation: 'Boomer', icon: '🍖',
    description: 'Reduce cooldowns on all weapons.',
    tierEffects: ['+5% Cooldown Reduction', '+9% Cooldown Reduction', '+14% Cooldown Reduction', '+20% Cooldown Reduction'], evolutionPair: null },
  // === GEN X (8) ===
  { id: 'latchkey-kid', name: 'Latchkey Kid', generation: 'Gen X', icon: '🔑',
    description: 'Flat armor — reduces incoming damage per hit. Self-reliant.',
    tierEffects: ['+3 armor', '+5 armor', '+8 armor', '+12 armor'], evolutionPair: 'House Key' },
  { id: 'mixtape-side-a', name: 'Mixtape Side A', generation: 'Gen X', icon: '🎵',
    description: 'Cooldown Reduction that scales with equipped weapon count.',
    tierEffects: ['+3%/wpn', '+4%/wpn', '+6%/wpn', '+8%/wpn'], evolutionPair: 'Cassette Tape' },
  { id: 'on-call', name: 'On Call', generation: 'Gen X', icon: '📟',
    description: 'On kill: instantly reduce all weapon cooldowns.',
    tierEffects: ['-0.15s CDs', '-0.22s CDs', '-0.30s CDs', '-0.40s CDs'], evolutionPair: 'Beeper' },
  { id: 'reality-bites', name: 'Reality Bites', generation: 'Gen X', icon: '😤',
    description: 'Flat damage bonus. Cynicism hits hard.',
    tierEffects: ['+6 DMG', '+12 DMG', '+20 DMG', '+28 DMG'], evolutionPair: null },
  { id: 'flannel-armor', name: 'Flannel Armor', generation: 'Gen X', icon: '🧥',
    description: 'HP regeneration per second.',
    tierEffects: ['+0.4/s', '+0.7/s', '+1.1/s', '+1.6/s'], evolutionPair: null },
  { id: 'stranger-danger', name: 'Stranger Danger', generation: 'Gen X', icon: '🚷',
    description: 'Nearby enemies take increased damage from all sources.',
    tierEffects: ['+12% (1.5u)', '+16% (2u)', '+20% (2.5u)', '+25% (3u)'], evolutionPair: null },
  { id: 'slacker-dividend', name: 'Slacker Dividend', generation: 'Gen X', icon: '😌',
    description: 'Pickup range increase. Work smart, not hard.',
    tierEffects: ['+0.4u', '+0.7u', '+1.1u', '+1.6u'], evolutionPair: null },
  { id: 'whatever', name: 'Whatever', generation: 'Gen X', icon: '🤷',
    description: 'Periodic shield bubble that absorbs damage.',
    tierEffects: ['20 abs/8s', '35 abs/7s', '55 abs/6s', '80 abs/5s'], evolutionPair: null },
  // === MILLENNIAL (8) ===
  { id: 'ok-boomer', name: 'OK Boomer', generation: 'Millennial', icon: '💬',
    description: 'On kill: chain lightning arcs to nearby enemies.',
    tierEffects: ['2 arcs 40%', '3 arcs 50%', '4 arcs 60%', '5 arcs 70%'], evolutionPair: 'Modem' },
  { id: 'avocado-toast', name: 'Avocado Toast', generation: 'Millennial', icon: '🥑',
    description: 'Projectile hits slow enemies.',
    tierEffects: ['20% 1.5s', '28% 1.5s', '36% 2.0s', '45% 2.0s'], evolutionPair: 'IKEA Manual' },
  { id: 'hustle-culture', name: 'Hustle Culture', generation: 'Millennial', icon: '⚡',
    description: 'On kill: temporary speed burst.',
    tierEffects: ['+1.0 2s', '+1.5 2s', '+2.0 2.5s', '+2.8 3s'], evolutionPair: 'Selfie Stick' },
  { id: 'quiet-quitting', name: 'Quiet Quitting', generation: 'Millennial', icon: '🖥️',
    description: 'Global cooldown reduction.',
    tierEffects: ['+4% Cooldown Reduction', '+8% Cooldown Reduction', '+12% Cooldown Reduction', '+18% Cooldown Reduction'], evolutionPair: null },
  { id: 'student-debt', name: 'Student Debt', generation: 'Millennial', icon: '🎓',
    description: 'Flat damage bonus. Every hit carries weight.',
    tierEffects: ['+7 DMG', '+13 DMG', '+21 DMG', '+30 DMG'], evolutionPair: null },
  { id: 'participation-points', name: 'Participation Points', generation: 'Millennial', icon: '🏅',
    description: 'Hits stack vulnerability on targets.',
    tierEffects: ['+8%×4', '+9%×5', '+10%×6', '+12%×8'], evolutionPair: null },
  { id: 'side-income', name: 'Side Income', generation: 'Millennial', icon: '💰',
    description: 'Auto-collect nearby drops periodically.',
    tierEffects: ['3u/10s', '4u/8s', '5.5u/7s', '7u/5s'], evolutionPair: null },
  { id: 'fomo', name: 'FOMO', generation: 'Millennial', icon: '📊',
    description: 'Luck stat boost — better Choice Matrix offerings.',
    tierEffects: ['+1 Luck', '+2 Luck', '+3 Luck', '+5 Luck'], evolutionPair: null },
  // === GEN Z (8) ===
  { id: 'doomscrolling', name: 'Doomscrolling', generation: 'Gen Z', icon: '📱',
    description: 'Pickup range + pull enemies toward aura weapons.',
    tierEffects: ['+0.5u pull', '+0.8u pull', '+1.2u pull', '+1.6u pull'], evolutionPair: 'Fidget Spinner' },
  { id: 'tiktok-dance', name: 'TikTok Dance', generation: 'Gen Z', icon: '💃',
    description: 'Periodic AoE damage burst around hero.',
    tierEffects: ['30 dmg/8s', '45 dmg/6.5s', '65 dmg/5.5s', '90 dmg/5s'], evolutionPair: 'TV Dinner' },
  { id: 'sprinkler-run', name: 'Sprinkler Run', generation: 'Gen Z', icon: '💦',
    description: 'Nearby enemies take bonus damage on next hit (Wet).',
    tierEffects: ['+25% (2u)', '+30% (2.5u)', '+35% (3u)', '+40% (3.5u)'], evolutionPair: 'Lawn Sprinkler' },
  { id: 'energy-rush', name: 'Energy Rush', generation: 'Gen Z', icon: '🥤',
    description: 'On kill: restore HP and gain speed burst.',
    tierEffects: ['+3 HP +spd', '+5 HP +spd', '+8 HP +spd', '+12 HP +spd'], evolutionPair: 'Energy Drink' },
  { id: 'ring-light-glow', name: 'Ring Light Glow', generation: 'Gen Z', icon: '💡',
    description: 'Global damage multiplier. Main character energy.',
    tierEffects: ['+10% DMG', '+16% DMG', '+24% DMG', '+32% DMG'], evolutionPair: 'Ring Light' },
  { id: 'cancel-culture', name: 'Cancel Culture', generation: 'Gen Z', icon: '🚫',
    description: 'Hits apply vulnerability debuff to target.',
    tierEffects: ['+15% 1.5s', '+20% 2s', '+25% 2s', '+30% 2.5s'], evolutionPair: null },
  { id: 'crypto-bro', name: 'Crypto Bro', generation: 'Gen Z', icon: '📈',
    description: 'Crit chance and crit damage multiplier.',
    tierEffects: ['8% / 1.4x', '12% / 1.6x', '18% / 1.8x', '25% / 2.2x'], evolutionPair: null },
  { id: 'infinite-loop', name: 'Infinite Loop', generation: 'Gen Z', icon: '♾️',
    description: 'Pierce count, area, and projectile re-fire chance.',
    tierEffects: ['+1p +8% +10%', '+2p +12% +15%', '+3p +18% +20%', '+4p +25% +28%'], evolutionPair: null },
];

/**
 * DOM-based armory screen.
 */
export class ArmoryScreen {
  private _overlay: HTMLDivElement;
  private _active = false;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'armory-screen';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.75);
      display: none; align-items: center; justify-content: center;
      z-index: 810; font-family: 'Courier New', monospace;
    `;
    this._overlay.addEventListener('click', (e) => {
      if (e.target === this._overlay) this.hide();
    });
    document.body.appendChild(this._overlay);
  }

  get active(): boolean { return this._active; }

  show(saveState: ISaveState, onClose: () => void): void {
    this._active = true;
    this._overlay.innerHTML = '';

    const panel = document.createElement('div');
    panel.style.cssText = `
      background: rgba(12,16,28,0.97); border: 1px solid rgba(255,255,255,0.12);
      border-radius: 12px; padding: 20px;
      max-height: 85vh; max-width: 700px; width: 90%;
      overflow-y: auto; display: flex; flex-direction: column; gap: 16px;
    `;

    // Title
    const title = document.createElement('div');
    title.style.cssText = `font-size: 20px; font-weight: bold; color: #ffdd44; letter-spacing: 2px; text-align: center;`;
    title.textContent = '📦 ARMORY';
    panel.appendChild(title);

    // Weapons section
    panel.appendChild(this._sectionTitle('⚔ WEAPONS'));
    const weaponGrid = document.createElement('div');
    weaponGrid.style.cssText = `display: grid; grid-template-columns: repeat(auto-fill, 200px); gap: 8px; justify-content: center;`;

    for (const wpn of ALL_WEAPONS) {
      const unlocked = saveState.unlockedWeapons.includes(wpn.id);
      weaponGrid.appendChild(this._createWeaponCard(wpn, unlocked));
    }
    panel.appendChild(weaponGrid);

    // Abilities section
    panel.appendChild(this._sectionTitle('✨ ABILITIES'));
    const abilityGrid = document.createElement('div');
    abilityGrid.style.cssText = `display: grid; grid-template-columns: repeat(auto-fill, 200px); gap: 8px; justify-content: center;`;

    for (const abl of ALL_ABILITIES) {
      const unlocked = saveState.unlockedAbilities.includes(abl.id);
      abilityGrid.appendChild(this._createAbilityCard(abl, unlocked));
    }
    panel.appendChild(abilityGrid);

    // Close
    const closeBtn = document.createElement('button');
    closeBtn.style.cssText = `
      align-self: center; padding: 8px 28px;
      background: rgba(80,80,80,0.5); border: 1px solid rgba(255,255,255,0.2);
      border-radius: 6px; color: #aaa; font-family: inherit; font-size: 12px;
      cursor: pointer; pointer-events: auto;
    `;
    closeBtn.textContent = '← Back';
    closeBtn.addEventListener('click', () => { this.hide(); onClose(); });
    panel.appendChild(closeBtn);

    this._overlay.appendChild(panel);
    this._overlay.style.display = 'flex';
  }

  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
  }

  private _sectionTitle(text: string): HTMLDivElement {
    const el = document.createElement('div');
    el.style.cssText = `font-size: 13px; color: rgba(255,255,255,0.5); letter-spacing: 2px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 4px;`;
    el.textContent = text;
    return el;
  }

  private _createWeaponCard(wpn: IWeaponDisplay, unlocked: boolean): HTMLDivElement {
    const card = document.createElement('div');
    card.style.cssText = `
      background: ${unlocked ? 'rgba(25,30,50,0.9)' : 'rgba(15,15,15,0.5)'};
      border: 1px solid ${unlocked ? 'rgba(80,130,255,0.3)' : 'rgba(40,40,40,0.3)'};
      border-radius: 8px; padding: 10px; pointer-events: auto;
    `;

    if (!unlocked) {
      const milestone = PROGRESSION_PATH.find((m) => m.id === wpn.id);
      const cost = milestone?.diamondsRequired;
      card.innerHTML = `
        <div style="text-align:center;color:#444;font-size:24px;margin:8px 0;">🔒</div>
        <div style="text-align:center;color:#555;font-size:9px;font-weight:bold;">${wpn.name}</div>
        ${cost ? `<div style="text-align:center;color:#88ccff;font-size:8px;margin-top:2px;">${cost} 💎</div>` : ''}
      `;
      return card;
    }

    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
        <span style="font-size:18px;">${wpn.icon}</span>
        <div>
          <div style="color:#fff;font-size:12px;font-weight:bold;">${wpn.name}</div>
          <div style="color:rgba(100,150,255,0.7);font-size:8px;">${wpn.archetype} · ${wpn.generation}</div>
        </div>
      </div>
      <div style="color:rgba(255,255,255,0.6);font-size:8px;line-height:1.3;margin-bottom:6px;">${wpn.description}</div>
      <div style="background:rgba(0,0,0,0.3);border-radius:4px;padding:4px 6px;margin-bottom:3px;">
        <div style="color:rgba(255,255,255,0.4);font-size:7px;">T1</div>
        <div style="color:#88ccff;font-size:8px;">${wpn.tier1Stats}</div>
      </div>
      <div style="background:rgba(0,0,0,0.3);border-radius:4px;padding:4px 6px;margin-bottom:3px;">
        <div style="color:rgba(255,255,255,0.4);font-size:7px;">T4</div>
        <div style="color:#ffdd44;font-size:8px;">${wpn.tier4Stats}</div>
      </div>
      ${wpn.evolutionName ? `
        <div style="background:rgba(200,180,0,0.1);border:1px solid rgba(200,180,0,0.3);border-radius:4px;padding:3px 6px;">
          <div style="color:#ffcc00;font-size:8px;">★ Evolves into: ${wpn.evolutionName}</div>
        </div>
      ` : ''}
    `;
    return card;
  }

  private _createAbilityCard(abl: IAbilityDisplay, unlocked: boolean): HTMLDivElement {
    const card = document.createElement('div');
    card.style.cssText = `
      background: ${unlocked ? 'rgba(25,40,30,0.9)' : 'rgba(15,15,15,0.5)'};
      border: 1px solid ${unlocked ? 'rgba(80,200,100,0.3)' : 'rgba(40,40,40,0.3)'};
      border-radius: 8px; padding: 10px; pointer-events: auto;
    `;

    if (!unlocked) {
      const milestone = PROGRESSION_PATH.find((m) => m.id === abl.id);
      const cost = milestone?.diamondsRequired;
      card.innerHTML = `
        <div style="text-align:center;color:#444;font-size:24px;margin:8px 0;">🔒</div>
        <div style="text-align:center;color:#555;font-size:9px;font-weight:bold;">${abl.name}</div>
        ${cost ? `<div style="text-align:center;color:#88ccff;font-size:8px;margin-top:2px;">${cost} 💎</div>` : ''}
      `;
      return card;
    }

    const tierPips = abl.tierEffects.map((eff, i) =>
      `<div style="display:flex;justify-content:space-between;"><span style="color:rgba(255,255,255,0.4);">T${i+1}</span><span style="color:#88ffaa;">${eff}</span></div>`
    ).join('');

    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
        <span style="font-size:18px;">${abl.icon}</span>
        <div>
          <div style="color:#fff;font-size:12px;font-weight:bold;">${abl.name}</div>
          <div style="color:rgba(100,200,100,0.7);font-size:8px;">${abl.generation}</div>
        </div>
      </div>
      <div style="color:rgba(255,255,255,0.6);font-size:8px;line-height:1.3;margin-bottom:6px;">${abl.description}</div>
      <div style="background:rgba(0,0,0,0.3);border-radius:4px;padding:4px 6px;font-size:8px;line-height:1.5;">
        ${tierPips}
      </div>
      ${abl.evolutionPair ? `
        <div style="color:rgba(255,200,0,0.6);font-size:7px;margin-top:4px;">Pairs with: ${abl.evolutionPair}</div>
      ` : ''}
    `;
    return card;
  }

  destroy(): void { this._overlay.remove(); }
}
