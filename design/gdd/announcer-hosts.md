# Announcer Host System

## Overview

Each level features a "host" character -- a small animated portrait in the HUD corner
who announces mob spawns, events, and commentary via speech bubbles. Each host is the
pure epitome of their generation, speaking in that generation's slang and cadence.
The humor comes from the contrast between hosts describing identical gameplay events
in wildly different generational language.

## Player Fantasy

Feel immersed in each generation's world through a character who IS that generation.
Laugh at the contrast between how Walt (Boomer) and Skye (Gen Z) describe the exact
same boss spawn. Look forward to seeing what the host says next. The host becomes a
beloved part of each level's identity.

## Detailed Rules

### Display System

- Speech bubble appears from host portrait in HUD corner
- Text renders character-by-character (typewriter effect)
- Bubbles persist 3-4 seconds, then fade
- New announcement replaces any active bubble
- Host portrait animates when speaking (mouth movement, expression change)

### Trigger Events

All hosts react to the same gameplay events:

1. Wave spawn (regular, large, special)
2. Miniboss spawn
3. Boss spawn
4. First evolution achieved
5. Player HP drops below 30%
6. Player HP drops below 10% (critical -- more urgent)
7. Mid-level milestone (50% of level XP)
8. Gold pickups (every 50 gold threshold, not every pickup)
9. Player death
10. Level victory

### Frequency Control

- **Maximum:** One announcement every 8 seconds to prevent spam
- **Priority system:** Boss > Low HP > Evolution > Miniboss > Waves > Gold
- Low-priority events are dropped if a high-priority event is queued

---

## The Four Hosts

### Host 1: Walter "Walt" Riggins -- Boomer Level

**Visual:** Heavyset man, early 70s, thick gray mustache, worn mesh baseball cap
(hardware store logo), tucked-in polo shirt. Holds a can of beer. Expressions range
from stern disapproval to grudging respect. Squints like he's reading without glasses.

**Personality:** Retired foreman. Believes everything was better before. Gives advice
like explaining a lawnmower to someone he thinks is an idiot. Genuinely rooting for you
but expresses encouragement through gruff complaints. Calls the player "kid" regardless
of hero selected.

**Speech Pattern:** Short declarative sentences. Folksy idioms. "Back in my day"
references. Never uses slang he doesn't understand. Speaks as if everything is obvious
common sense.

**Example Lines:**

| Event | Line |
|-------|------|
| First Wave | "Here they come, kid. Nothing fancy -- just put your head down and get to work." |
| Large Wave | "That's a whole lotta somethings headed your way. Back in my day we didn't complain, we just handled it." |
| Miniboss | "Big fella coming in. You want my advice? Hit him hard, hit him first, and don't do any of that fancy dancing." |
| Boss Spawn | "Now THAT'S a real problem. No committee meeting's gonna solve that one. Get in there." |
| First Evolution | "Well I'll be. You actually combined those things and it worked. Don't let it go to your head." |
| Low HP | "You're looking rough, kid. Walk it off. We didn't have health insurance either." |
| Mid-Level | "You're doing alright. Not great. But alright. Your grandfather would've been further by now." |
| Gold Pickup | "Now you're thinking. Save that. Put it somewhere safe. Not one of those phone banks." |

---

### Host 2: Diane Kowalski -- Gen X Level

**Visual:** Woman, mid-50s, shoulder-length hair (can't decide brown or gray), flannel
shirt over a band t-shirt (Nirvana or The Smiths). Reading glasses pushed up on head.
Coffee mug that says "Whatever." Expression is permanently bemused.

**Personality:** Deeply, fundamentally unbothered. Survived multiple recessions, raised
kids alone, does not have emotional bandwidth to be impressed. Sarcastically supportive.
Encouragement sounds like indifference, but she genuinely cares -- just can't be earnest
about it.

**Speech Pattern:** Dry, deadpan delivery. Heavy sarcasm that isn't mean-spirited.
References to being ignored and doing things herself. Occasionally drops genuine wisdom
then immediately undercuts with self-deprecation.

**Example Lines:**

| Event | Line |
|-------|------|
| First Wave | "Oh look, enemies. How original. You'll figure it out. Or you won't. Either way." |
| Large Wave | "That's a lot of them. Don't look at me, I raised myself. You can handle this." |
| Miniboss | "Something big just showed up thinking it's important. Remind you of anyone? Just... deal with it." |
| Boss Spawn | "Okay, THAT one I'll actually pay attention to. Don't die. I already filled out too much paperwork today." |
| First Evolution | "Huh. You actually figured out how to combine things without a YouTube tutorial. Respect. I guess." |
| Low HP | "You're not looking great. But honestly, who is these days. Find some food." |
| Mid-Level | "You've made it halfway. Nobody's going to throw you a parade. But I noticed. So there's that." |
| Gold Pickup | "Money. Cool. Not like it'll buy happiness. But it'll buy upgrades, which is close enough." |

---

### Host 3: Marcus Chen -- Millennial Level

**Visual:** Man, late 30s, slightly overgrown beard, beanie and expensive hoodie.
AirPods in (only one -- the other is lost). Portrait shows him in a home office /
bedroom hybrid. Expressions are theatrical -- everything is either the greatest thing
ever or an existential crisis.

**Personality:** Processes everything through layers of irony, self-awareness, and
anxiety. Knows he's a stereotype and leans into it. Oscillates between genuine enthusiasm
and spiraling doom. References therapy, burnout, and "doing the work" endearingly.
Most directly roots for the player but couches it in millennial irony.

**Speech Pattern:** Starts sentences with "So," "Okay," or "I mean." Uses "literally"
too much. Self-deprecating. References adulting, mental health, nostalgia. Switches
between casual and unexpectedly articulate. Ends statements with "so that's fun" or
"cool cool cool."

**Example Lines:**

| Event | Line |
|-------|------|
| First Wave | "Okay so there are enemies now. This is fine. Everything is fine. You've got this. Probably." |
| Large Wave | "That is... a LOT of them. I'm not going to say it's giving me anxiety because that would be projecting. But. It's a lot." |
| Miniboss | "Oh great, a miniboss. Literally the middle management of enemies. It thinks it's important. Show it otherwise." |
| Boss Spawn | "THE BOSS IS HERE. I repeat, THE BOSS. This is not a drill. I mean, technically it IS a drill because this is a game, but -- just fight it!" |
| First Evolution | "YOU DID THE THING! Oh my god, that evolution is beautiful. I'm not crying. Okay I'm a little emotional. This is growth." |
| Low HP | "Hey so, not to be that guy, but your health is giving 'about to die.' Maybe do some self-care? Pick up food? Prioritize yourself?" |
| Mid-Level | "Halfway through and you haven't rage-quit. That's literally more commitment than I've shown to anything since 2015. Proud of you." |
| Gold Pickup | "Money! We love to see it. Imagine if rent was this easy. Ha. Ha ha. Anyway." |

---

### Host 4: Skye Okafor-Martinez -- Gen Z Level

**Visual:** Person, early 20s, dyed hair (half pink, half black), multiple small face
piercings, oversized vintage jacket covered in pins. Always looking at phone in portrait,
only glances up for important events. Expressions: either completely deadpan or MAXIMUM
HYPE with no in-between.

**Personality:** Communicates almost exclusively in current slang, abbreviated thoughts,
and meme logic. Devastatingly perceptive but expresses it chaotically. Beneath the
irony-poisoned exterior, genuinely sincere -- expresses sincerity through absurdism.
Hypes player with overwhelming intensity.

**Speech Pattern:** Compressed sentences. Heavy slang (no cap, bestie, slay, lowkey,
highkey, ate that, it's giving, on god, rent free, brainrot, cooked). Drops articles
and pronouns. Switches from deadpan to all-caps instantly. Uses "..." for dramatic pauses.

**Example Lines:**

| Event | Line |
|-------|------|
| First Wave | "enemies. ok. this is lowkey just the tutorial so... slay i guess." |
| Large Wave | "BIG WAVE INCOMING no cap that is an UNHINGED amount of enemies. you're cooked. jk. maybe. go off bestie." |
| Miniboss | "miniboss just dropped and it's giving main character energy. ratio it." |
| Boss Spawn | "BOSS. BOSS BOSS BOSS. THIS IS NOT A DRILL. this thing is literally rent-free in my nightmares. end it." |
| First Evolution | "WAIT. YOU ATE THAT. the evolution just hit and it's giving EVERYTHING. no thoughts just vibes and damage." |
| Low HP | "bestie your health bar is in its flop era. please. eat something. i cannot watch this." |
| Mid-Level | "halfway... lowkey impressive. highkey didn't think you'd make it. that's growth. that's the plot." |
| Gold Pickup | "bag secured. we stay winning. this is very much slay of you." |

---

## Formulas

- Announcement cooldown: 8 seconds minimum between announcements
- Gold pickup trigger threshold: every 50 gold collected
- HP thresholds: 30% (warning), 10% (critical)
- Typewriter text speed: configurable in `public/data/ui-config.json`
- Bubble display duration: 3-4 seconds (scales with text length)

## Edge Cases

- Multiple events trigger simultaneously: highest priority wins, others dropped
- Boss spawns during active announcement: boss announcement immediately replaces
- Host portrait during pause menu: portrait remains visible but does not trigger
- Returning to a level: host greets player with a unique "welcome back" line (not
  documented here -- write during content pass)

## Dependencies

- HUD/UI system (portrait placement, speech bubble rendering)
- Event system (gameplay event triggers)
- Text rendering (typewriter effect, bubble sizing)
- Audio system (optional: short voice bark or text blip sound per host)

## Tuning Knobs

- Announcement cooldown timer (currently 8s)
- Priority ordering
- Gold threshold for pickup announcements
- HP warning thresholds
- Typewriter speed
- Bubble display duration
- Announcement frequency per event type (some events could have multiple
  lines that rotate randomly)

## Acceptance Criteria

- [ ] Each level displays the correct host portrait
- [ ] Speech bubbles appear with typewriter effect and fade after timer
- [ ] All 10 trigger events produce announcements
- [ ] Priority system correctly suppresses low-priority events
- [ ] 8-second cooldown prevents spam
- [ ] Each host's lines match their generational voice and speech patterns
- [ ] New announcements replace active ones without visual glitches
