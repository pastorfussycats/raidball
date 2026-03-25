/**
 * Announcer UI — avatar + speech bubble near the minimap.
 *
 * The announcer is a generational host character that provides
 * commentary during gameplay events. Each generation has its own
 * host with distinct personality and visual style.
 *
 * Position: Top-right, adjacent to the minimap, below the timer.
 * Shows: Small avatar circle + speech bubble with typewriter text.
 */

/** Announcer event types */
export enum AnnouncerEvent {
  GAME_START = 'GAME_START',
  FIRST_KILL = 'FIRST_KILL',
  KILL_STREAK = 'KILL_STREAK',
  LEVEL_UP = 'LEVEL_UP',
  WEAPON_ACQUIRED = 'WEAPON_ACQUIRED',
  EVOLUTION = 'EVOLUTION',
  MINIBOSS_SPAWN = 'MINIBOSS_SPAWN',
  BOSS_SPAWN = 'BOSS_SPAWN',
  BOSS_DEFEATED = 'BOSS_DEFEATED',
  LOW_HP = 'LOW_HP',
  HERO_DEATH = 'HERO_DEATH',
  MINUTE_MARK = 'MINUTE_MARK',
  BREAKABLE_JACKPOT = 'BREAKABLE_JACKPOT',
}

/** Announcer host definition */
interface IAnnouncerHost {
  readonly name: string;
  readonly avatarColor: number;
  readonly avatarEmoji: string;
  readonly personality: string;
}

/** Hosts per generation — human emoji avatars */
const HOSTS: Record<string, IAnnouncerHost> = {
  'boomer': {
    name: 'Hank',
    avatarColor: 0xcc9944,
    avatarEmoji: '👴',
    personality: 'grumpy-nostalgic',
  },
  'gen-x': {
    name: 'Lisa',
    avatarColor: 0x6688aa,
    avatarEmoji: '👩',
    personality: 'sarcastic-detached',
  },
  'millennial': {
    name: 'Jordan',
    avatarColor: 0xcc6688,
    avatarEmoji: '🧔',
    personality: 'anxious-optimistic',
  },
  'gen-z': {
    name: 'Kai',
    avatarColor: 0x8866cc,
    avatarEmoji: '🧑‍🦱',
    personality: 'chaotic-supportive',
  },
  'cop': {
    name: 'Officer',
    avatarColor: 0x4466cc,
    avatarEmoji: '👮',
    personality: 'donut-obsessed',
  },
};

/** Event lines per generation — Hank (Boomer) is a crass old man */
const EVENT_LINES: Record<string, Record<AnnouncerEvent, string[]>> = {
  'boomer': {
    [AnnouncerEvent.GAME_START]: [
      "Alright, get off my lawn. Wait — they're ON my lawn. Kill 'em.",
      "Another day in the suburbs. Let's see if you're tougher than my last hip.",
      "You know, I built this neighborhood with my bare hands. Don't screw it up.",
    ],
    [AnnouncerEvent.FIRST_KILL]: [
      "About damn time. I was starting to worry.",
      "There you go! Took you long enough.",
      "One down. Only about a million to go.",
    ],
    [AnnouncerEvent.KILL_STREAK]: [
      "Now THAT'S what I'm talking about!",
      "Ha! You fight like I did in the '60s!",
      "Keep it up! You're almost as good as I was.",
    ],
    [AnnouncerEvent.LEVEL_UP]: [
      "Level up. Don't blow it on something stupid.",
      "Smarter, not harder. Pick something useful for once.",
      "Getting stronger. Maybe you'll actually survive this.",
    ],
    [AnnouncerEvent.WEAPON_ACQUIRED]: [
      "New weapon? Back in my day we only needed one.",
      "Fine, take another one. Spoiled brat.",
      "More weapons than sense, but whatever.",
    ],
    [AnnouncerEvent.EVOLUTION]: [
      "HOLY SMOKES! Now THAT is generational wealth!",
      "That's what compound interest looks like, kid!",
      "Evolution! I haven't been this excited since my first Cadillac!",
    ],
    [AnnouncerEvent.MINIBOSS_SPAWN]: [
      "Something big is coming. Try not to wet yourself.",
      "Miniboss! This thing's tougher than my ex-wife.",
      "Here comes the big one. I've seen worse at the country club.",
    ],
    [AnnouncerEvent.BOSS_SPAWN]: [
      "THE BOSS IS HERE! Time to see what you're really made of, kid!",
      "This is it! Everything you built — prove it wasn't a waste!",
      "Boss fight! In my day we didn't get warnings. We just got hit.",
    ],
    [AnnouncerEvent.BOSS_DEFEATED]: [
      "YOU DID IT! Don't let it go to your head.",
      "Boss is down! That's my inheritance secured!",
      "Not bad, kid. Not bad at all. Now get off my lawn.",
    ],
    [AnnouncerEvent.LOW_HP]: [
      "You look like hell. Find some food before you keel over.",
      "Your health is lower than the housing market in '08.",
      "You're dying! What, you want me to call an ambulance? Toughen up!",
    ],
    [AnnouncerEvent.HERO_DEATH]: [
      "Well, that's embarrassing.",
      "Dead. Just like your credit score.",
      "You died? In MY neighborhood? Pathetic.",
    ],
    [AnnouncerEvent.MINUTE_MARK]: [
      "Another minute. You're still alive. Barely.",
      "Tick tock. Time is money, and you're wasting both.",
      "Still going? Maybe you're not completely useless.",
    ],
    [AnnouncerEvent.BREAKABLE_JACKPOT]: [
      "Ha! Found the good stuff! That's MY stash, by the way.",
      "Hidden gold! Just like my mattress collection!",
      "Jackpot! See? Destroying stuff DOES pay off!",
    ],
  },
  'gen-x': {
    [AnnouncerEvent.GAME_START]: [
      "Whatever. Let's get this over with.",
      "I've been training for this since Doom. No big deal.",
      "Another day, another wave of whatever these things are.",
    ],
    [AnnouncerEvent.FIRST_KILL]: [
      "Cool. One down.",
      "That was... adequate.",
      "I guess that works.",
    ],
    [AnnouncerEvent.KILL_STREAK]: [
      "Okay, that's actually impressive. Don't tell anyone I said that.",
      "Not bad. Reminds me of my Quake days.",
      "You're in the zone. Totally radical. Or whatever.",
    ],
    [AnnouncerEvent.LEVEL_UP]: [
      "Level up. Try not to overthink it.",
      "Pick something. They're all fine. Probably.",
      "Choices, choices. Just go with your gut.",
    ],
    [AnnouncerEvent.WEAPON_ACQUIRED]: [
      "New weapon. Neat.",
      "Cool, more stuff. I guess that helps.",
      "Whatever works. I'm not judging.",
    ],
    [AnnouncerEvent.EVOLUTION]: [
      "Whoa. Okay, THAT was actually cool.",
      "Evolution! Now we're talking 90s power-up energy.",
      "Nice. That's like going Super Saiyan but with more flannel.",
    ],
    [AnnouncerEvent.MINIBOSS_SPAWN]: [
      "Something big. Handle it. Or don't. I'm not your mom.",
      "Miniboss alert. Like a mid-level manager but angrier.",
      "Big one incoming. I've seen bigger. Whatever.",
    ],
    [AnnouncerEvent.BOSS_SPAWN]: [
      "BOSS. This is the real deal. Don't choke.",
      "The big one's here. Time to prove you're not just coasting.",
      "Boss fight. MTV never prepared me for this.",
    ],
    [AnnouncerEvent.BOSS_DEFEATED]: [
      "You actually did it. Cool. I guess.",
      "Boss down. That was... not terrible.",
      "Impressive. Now go home. We're done here.",
    ],
    [AnnouncerEvent.LOW_HP]: [
      "You look rough. Maybe find some food?",
      "Your health is tanking worse than my 401k.",
      "You're barely alive. This is fine. Everything is fine.",
    ],
    [AnnouncerEvent.HERO_DEATH]: [
      "Well. That happened.",
      "You died. Whatever. Try again.",
      "Dead. Classic.",
    ],
    [AnnouncerEvent.MINUTE_MARK]: [
      "Another minute. Time is a flat circle.",
      "Still going. That's... something.",
      "You're still alive. Don't get cocky.",
    ],
    [AnnouncerEvent.BREAKABLE_JACKPOT]: [
      "Oh nice, free stuff. The only good kind.",
      "Hidden loot. Score.",
      "Look at that — destruction pays.",
    ],
  },
  'millennial': {
    [AnnouncerEvent.GAME_START]: [
      "Okay bestie, let's do this! Manifesting a good run!",
      "Ugh, here we go again. At least there's no student debt here.",
      "Let's goooo! This is literally my passion project!",
    ],
    [AnnouncerEvent.FIRST_KILL]: [
      "First kill! That's SO main character energy!",
      "Slay! Literally!",
      "Nice one! Posting that to the story.",
    ],
    [AnnouncerEvent.KILL_STREAK]: [
      "You're crushing it! Like, disrupting the whole enemy market!",
      "OMG the streak! That's content right there!",
      "Okay go OFF! This is giving anime protagonist!",
    ],
    [AnnouncerEvent.LEVEL_UP]: [
      "Level up! Choose wisely — like choosing a brunch spot.",
      "Glow up time! Invest in yourself, bestie!",
      "Growing! Pivoting! Leveling! The hustle never stops!",
    ],
    [AnnouncerEvent.WEAPON_ACQUIRED]: [
      "New weapon! That's totally a personality trait now.",
      "Ooh, new gear! Love that for you!",
      "More weapons than side hustles! Impressive!",
    ],
    [AnnouncerEvent.EVOLUTION]: [
      "EVOLUTION! This is the glow-up of the CENTURY!",
      "OMG OMG OMG! That's literally perfect! I'm screaming!",
      "Evolved! This is what happens when you invest in yourself!",
    ],
    [AnnouncerEvent.MINIBOSS_SPAWN]: [
      "Ugh, miniboss. It's like a toxic manager showing up.",
      "Big enemy incoming! This is giving final interview vibes.",
      "Miniboss! We can handle this. We have a PLAN.",
    ],
    [AnnouncerEvent.BOSS_SPAWN]: [
      "THE BOSS! This is literally the most stressful thing ever!",
      "Boss fight! I can't even! But I have to even! LET'S GO!",
      "It's the big one! Time to prove all that avocado toast was worth it!",
    ],
    [AnnouncerEvent.BOSS_DEFEATED]: [
      "WE DID IT! I'm literally crying right now!",
      "Boss defeated! That's going in the portfolio!",
      "YES! See? Hard work DOES pay off! Take THAT, economy!",
    ],
    [AnnouncerEvent.LOW_HP]: [
      "Bestie, your health! Self-care is NOT optional!",
      "You're dying! This is giving burnout vibes!",
      "Low HP! It's like my bank account but scarier!",
    ],
    [AnnouncerEvent.HERO_DEATH]: [
      "You died! That's okay, failure is just a learning opportunity!",
      "Dead. At least you tried your best, right? Right?!",
      "RIP this run. We'll pivot. Iterate. Come back stronger.",
    ],
    [AnnouncerEvent.MINUTE_MARK]: [
      "Another minute! The grind never stops!",
      "Still going! Consistency is key, bestie!",
      "Time check! We're making progress!",
    ],
    [AnnouncerEvent.BREAKABLE_JACKPOT]: [
      "Free gold! That's my entire financial plan!",
      "Hidden treasure! Better than finding cash in old jeans!",
      "Jackpot! This is what disruption looks like!",
    ],
  },
  'gen-z': {
    [AnnouncerEvent.GAME_START]: [
      "No cap, let's get this bread fr fr.",
      "Bet. Time to slay. Literally.",
      "Okay this is lowkey gonna go hard.",
    ],
    [AnnouncerEvent.FIRST_KILL]: [
      "First blood! Sheeeesh!",
      "One down! That was bussin!",
      "Got 'em! No cap!",
    ],
    [AnnouncerEvent.KILL_STREAK]: [
      "SLAY! You're literally the main character rn!",
      "The streak is giving unhinged energy and I'm HERE for it!",
      "Okay go OFF bestie! This is rent-free in their heads!",
    ],
    [AnnouncerEvent.LEVEL_UP]: [
      "Level up! Pick your fighter bestie!",
      "Glow up time! This one's important no cap.",
      "Choose! But like, choose fast, I have ADHD.",
    ],
    [AnnouncerEvent.WEAPON_ACQUIRED]: [
      "New weapon just dropped! It's fire!",
      "Ooh that's clean! *chef's kiss*",
      "Certified weapon moment.",
    ],
    [AnnouncerEvent.EVOLUTION]: [
      "YOOOOO EVOLUTION!!! That's literally the most cracked thing I've ever seen!",
      "BRO. EVOLVED. I'm DECEASED. This is NOT real!",
      "Evolution! Touch grass? Nah, touch GREATNESS!",
    ],
    [AnnouncerEvent.MINIBOSS_SPAWN]: [
      "Big dude incoming! That's lowkey terrifying!",
      "Miniboss! It's giving Elden Ring vibes fr.",
      "Something huge is coming! This is mid but also scary?",
    ],
    [AnnouncerEvent.BOSS_SPAWN]: [
      "THE BOSS JUST SPAWNED AND I'M SCREAMING!",
      "No way. The final boss. This is the most unhinged thing ever!",
      "BOSS FIGHT! Okay I'm anxious but also hyped!",
    ],
    [AnnouncerEvent.BOSS_DEFEATED]: [
      "WOOOO! YOU ATE THAT UP! SLAY!",
      "Boss is DONE! That was actually so cracked!",
      "GG! You literally just became a legend no cap!",
    ],
    [AnnouncerEvent.LOW_HP]: [
      "Bestie ur health is lowkey concerning...",
      "You're literally about to die and I can't cope!",
      "HP in the negative rizz zone rn...",
    ],
    [AnnouncerEvent.HERO_DEATH]: [
      "You died. L + ratio + skill issue.",
      "RIP bozo. Jk jk, try again tho fr.",
      "Dead. That's so not slay.",
    ],
    [AnnouncerEvent.MINUTE_MARK]: [
      "Another minute! Surviving is the vibe.",
      "Still alive! That's lowkey impressive.",
      "Time check! We move!",
    ],
    [AnnouncerEvent.BREAKABLE_JACKPOT]: [
      "Free loot! That's so based!",
      "Hidden gold! Crypto could never!",
      "Jackpot! The algorithm blessed us!",
    ],
  },
};

/** Fallback generic lines if generation-specific ones don't exist */
const FALLBACK_LINES: Record<AnnouncerEvent, string[]> = {
  [AnnouncerEvent.GAME_START]: ["Let's go. Try not to die."],
  [AnnouncerEvent.FIRST_KILL]: ["First kill. Keep going."],
  [AnnouncerEvent.KILL_STREAK]: ["Nice streak!"],
  [AnnouncerEvent.LEVEL_UP]: ["Level up! Choose wisely."],
  [AnnouncerEvent.WEAPON_ACQUIRED]: ["New weapon acquired."],
  [AnnouncerEvent.EVOLUTION]: ["EVOLUTION! Maximum power!"],
  [AnnouncerEvent.MINIBOSS_SPAWN]: ["Miniboss incoming!"],
  [AnnouncerEvent.BOSS_SPAWN]: ["BOSS FIGHT!"],
  [AnnouncerEvent.BOSS_DEFEATED]: ["Boss defeated!"],
  [AnnouncerEvent.LOW_HP]: ["Watch your health!"],
  [AnnouncerEvent.HERO_DEATH]: ["You died."],
  [AnnouncerEvent.MINUTE_MARK]: ["Another minute down."],
  [AnnouncerEvent.BREAKABLE_JACKPOT]: ["Nice find!"],
};

/** Random idle taunts per generation */
const IDLE_TAUNTS: Record<string, string[]> = {
  'boomer': [
    "What are you, just standing there? MOVE! I could do laps around you!",
    "My god, you're slow. I've seen glaciers move faster.",
    "I paid $12,000 for this house. Now it's worth a million. You're welcome.",
    "Back in my day we didn't need 'abilities.' We just punched things.",
    "You call that fighting? I've had tougher rounds of golf.",
    "Kids these days can't even clear a wave without crying about it.",
    "Stop dying! Do you know how much that ambulance costs?!",
    "I built three businesses by your age. You can't even kill a mob.",
    "That's my pension funding those weapons. Don't waste it!",
    "You know what your problem is? No discipline. None.",
    "Woodstock. '69. THAT was a real fight. This is nothing.",
    "These enemies are softer than my grandkids. Hit 'em harder!",
    "I didn't survive the '80s recession for THIS performance.",
    "You're lucky I'm here coaching you. Ungrateful little...",
    "When I was your age I had a house, a car, AND a pension. What do you have?",
    "Quit picking up abilities and just FIGHT. Millennials...",
    "If you'd just saved your money instead of buying avocado toast...",
    "My lawn. My rules. My neighborhood. Now KILL THEM.",
    "I've seen better builds from my neighbor's dog.",
    "Are you even trying? Because it doesn't look like it.",
  ],
  'gen-x': [
    "Whatever. You'll figure it out.",
    "Cool. I guess.",
    "I learned to fight from watching MTV.",
    "Nobody asked for my opinion, so here it is anyway...",
    "This is fine. Everything is fine.",
  ],
  'millennial': [
    "This is giving main character energy.",
    "Ugh, if only we could just cancel these enemies.",
    "Literally can't even with these mobs right now.",
    "This run is SO going on my story.",
    "Have you considered disrupting the enemy pipeline?",
  ],
  'gen-z': [
    "No cap, that was bussin.",
    "These mobs are mid fr fr.",
    "Slay! But also, I'm anxious.",
    "Living rent-free in their heads.",
    "It's giving... survivor vibes.",
  ],
};

/** How often idle taunts fire (seconds between taunts) */
const IDLE_TAUNT_MIN = 12;
const IDLE_TAUNT_MAX = 25;

/** Typewriter speed (characters per second) */
const TYPEWRITER_SPEED = 30;

/** How long the message stays after fully typed (seconds) */
const LINGER_DURATION = 3.0;

/**
 * Announcer UI — avatar with typewriter speech bubble.
 */
export class Announcer {
  private _container: HTMLDivElement;
  private _avatar: HTMLDivElement;
  private _bubble: HTMLDivElement;
  private _textElement: HTMLSpanElement;

  private _currentHost: IAnnouncerHost;
  private _fullText = '';
  private _displayedChars = 0;
  private _typing = false;
  private _lingerTimer = 0;
  private _visible = false;

  // Queue for messages (don't interrupt current)
  private _messageQueue: string[] = [];

  // Idle taunt timer
  private _idleTauntTimer: number;
  private _generation = 'boomer';

  /** When true, announcer stops updating (paused game state) */
  paused = false;

  constructor() {
    this._currentHost = HOSTS['boomer']!;
    this._idleTauntTimer = IDLE_TAUNT_MIN + Math.random() * (IDLE_TAUNT_MAX - IDLE_TAUNT_MIN);

    this._container = document.createElement('div');
    this._container.id = 'announcer';
    this._container.style.cssText = `
      position: fixed;
      top: 8px;
      right: 156px;
      display: none;
      flex-direction: row-reverse;
      align-items: flex-start;
      gap: 6px;
      z-index: 100;
      pointer-events: none;
      max-width: 280px;
      opacity: 0;
    `;

    // Avatar (right side, next to minimap) — larger for visibility
    this._avatar = document.createElement('div');
    this._avatar.style.cssText = `
      width: 44px; height: 44px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 26px; flex-shrink: 0;
      border: 2px solid rgba(255,255,255,0.3);
      box-shadow: 0 2px 8px rgba(0,0,0,0.5);
    `;
    this._container.appendChild(this._avatar);

    // Speech bubble (extends left from avatar)
    this._bubble = document.createElement('div');
    this._bubble.style.cssText = `
      background: rgba(15,18,30,0.92);
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 8px 8px 2px 8px;
      padding: 8px 10px;
      position: relative;
    `;

    this._textElement = document.createElement('span');
    this._textElement.style.cssText = `
      color: rgba(255,255,255,0.9);
      font-family: 'Courier New', monospace;
      font-size: 11px;
      line-height: 1.4;
    `;
    this._bubble.appendChild(this._textElement);
    this._container.appendChild(this._bubble);

    document.body.appendChild(this._container);
    this._updateAvatar();
  }

  /**
   * Set the announcer host (based on current level's generation).
   */
  setHost(generation: string): void {
    const normalized = generation.toLowerCase().replace(' ', '-');
    this._currentHost = HOSTS[normalized] ?? HOSTS['boomer']!;
    this._generation = normalized;
    this._updateAvatar();
  }

  /**
   * Trigger an announcer event — picks a random line and displays it.
   */
  trigger(event: AnnouncerEvent): void {
    if (this.paused) return;

    // Use generation-specific lines first, fallback to generic
    const genLines = EVENT_LINES[this._generation];
    const lines = genLines?.[event] ?? FALLBACK_LINES[event];
    if (!lines || lines.length === 0) return;

    const line = lines[Math.floor(Math.random() * lines.length)]!;

    if (this._typing || this._visible) {
      // Queue the message
      this._messageQueue.push(line);
      return;
    }

    this._startMessage(line);
  }

  /**
   * Say a specific message (for custom announcements).
   */
  say(text: string): void {
    if (this.paused) return;
    if (this._typing || this._visible) {
      this._messageQueue.push(text);
      return;
    }
    this._startMessage(text);
  }

  /**
   * Say a message as a specific character (temporarily swaps avatar).
   * Used for cop donut lines on any level.
   */
  sayAs(character: string, text: string): void {
    if (this.paused) return;
    const host = HOSTS[character];
    if (host) {
      const prevHost = this._currentHost;
      this._currentHost = host;
      this._updateAvatar();
      this.say(text);
      // Restore after message finishes — stash for restore
      this._pendingHostRestore = prevHost;
    } else {
      this.say(text);
    }
  }

  /** Host to restore after a temporary sayAs message */
  private _pendingHostRestore: IAnnouncerHost | null = null;

  /** External callback fired when a new message starts (for phone HUD) */
  onMessage: ((text: string, isCop: boolean) => void) | null = null;

  /**
   * Update typewriter animation. Call every frame.
   */
  update(dt: number): void {
    if (this.paused) return;

    if (this._typing) {
      this._displayedChars += TYPEWRITER_SPEED * dt;
      const chars = Math.floor(this._displayedChars);

      if (chars >= this._fullText.length) {
        // Fully typed
        this._textElement.textContent = this._fullText;
        this._typing = false;
        this._lingerTimer = LINGER_DURATION;
      } else {
        this._textElement.textContent = this._fullText.substring(0, chars) + '▌';
      }
    } else if (this._lingerTimer > 0) {
      this._lingerTimer -= dt;
      if (this._lingerTimer <= 0) {
        // Fade out
        this._visible = false;
        this._container.style.display = 'none';

        // Restore host if it was temporarily swapped via sayAs
        if (this._pendingHostRestore) {
          this._currentHost = this._pendingHostRestore;
          this._pendingHostRestore = null;
          this._updateAvatar();
        }

        // Check queue
        if (this._messageQueue.length > 0) {
          const next = this._messageQueue.shift()!;
          this._startMessage(next);
        }
      }
    }

    // Idle taunt timer — fire random generational taunts
    if (!this._typing && !this._visible) {
      this._idleTauntTimer -= dt;
      if (this._idleTauntTimer <= 0) {
        this._idleTauntTimer = IDLE_TAUNT_MIN + Math.random() * (IDLE_TAUNT_MAX - IDLE_TAUNT_MIN);
        const taunts = IDLE_TAUNTS[this._generation] ?? IDLE_TAUNTS['boomer']!;
        if (taunts.length > 0) {
          const taunt = taunts[Math.floor(Math.random() * taunts.length)]!;
          this._startMessage(taunt);
        }
      }
    }
  }

  /** Start displaying a new message */
  private _startMessage(text: string): void {
    this._fullText = text;
    this._displayedChars = 0;
    this._typing = true;
    this._visible = true;
    this._textElement.textContent = '▌';
    this._container.style.display = 'flex';

    // Notify external listeners (phone HUD)
    const isCop = this._pendingHostRestore !== null;
    this.onMessage?.(text, isCop);
  }

  /** Update avatar appearance from current host */
  private _updateAvatar(): void {
    const host = this._currentHost;
    const colorHex = `#${host.avatarColor.toString(16).padStart(6, '0')}`;
    this._avatar.style.backgroundColor = `${colorHex}44`;
    this._avatar.style.borderColor = `${colorHex}88`;
    this._avatar.textContent = host.avatarEmoji;

    // Set bubble border to match host color
    this._bubble.style.borderColor = `${colorHex}44`;
  }

  destroy(): void {
    this._container.remove();
  }
}
