# Unit voices

Soldiers answer when you tap a region holding your troops, and they speak up when things happen to them: marching, attacking, defending, building, recruiting, exploring (the Witcher), spotting a monster and getting hit. Tap the same troops five times quickly and they get short with you.

Your own troops always speak. Bots speak about half the time, and more softly. Each voice is panned to where its region sits on screen. A faction never talks over itself, and no more than three lines play at once. The Voices slider in the menu sets the level, and the sound on/off button covers voices too.

The code is in `js/voices.js`. It hooks into the game in two places in `js/main.js`: `voiceFor()` in the animation hooks, and the map tap handler.

## For now: babble

Every line is synthesised babble, much like The Sims. It's a buzzing voice through vowel formants, with hissed consonants, shaped per faction in `PROFILES`.

| Faction | How it sounds |
|---|---|
| Nilfgaard | Crisp and clipped |
| Redania | Gruff and rough |
| Scoia'tael | Higher and lilting |
| The Witcher | One or two low, rasping words |
| Guilds | Quick, nasal chatter |
| Church | Slow and intoned |
| Mahakam | A low, fast grumble |
| Skellige | Loud and swinging |

Root's four animals use the same voices pitched up.

Each moment has its own shape in `KINDS`:
- A tap ends on a question.
- Orders fall at the end.
- Attacks are loud, with the squad joining in.
- Hits are a single grunt.

## Tuning voices: the Voice Forge

Open it from the game menu (Voice Forge) or at `voice/`. Pick a voice (any faction, Jaskier, or a monster), press a moment or type a line, and move the sliders: when you let go you hear the change, with the same babble each time so only your change differs. "Shipped, then mine" plays the original and then yours. Starting points push a voice towards a type (old gentleman, brute, noble drawl, clipped officer, elven, and so on).

Tuning saves in your browser and the game uses it straight away (untick "Hear my tuning in the game" to hear the shipped voices again). To make it permanent for everyone, press "Copy all for Claude" and paste the result to Claude, who folds it into `js/voices.js`.

## Lines follow the words

The babble isn't random syllables any more. Each moment picks a line from the script below and babbles it with the line's own rhythm: the right number of syllables, stress on the first syllable of each word (little words like "the" stay light), vowels and consonants suggested by the letters (bent towards each voice's accent), and pauses at commas and full stops. A squad shouting together says the same words. Jaskier follows his caption's words too.

The game reads the script from `js/voicelines.js`. After editing the script below, run `node tools/voice/lines.mjs` (or ask Claude to) so the game picks up the changes.

## The voice lab

`voice/lab.html` renders every voice and moment without playing it, measures each one (length, syllables a second, pitch and range, brightness, hiss, chest, pauses, level) and lets you play or download any as a WAV. Claude runs the same thing headlessly with `tools/voice/lab.py` to compare versions by numbers and keeps baselines in `tools/voice/runs/`.

## Adding real recordings later

1. Record or generate each line as a short mono clip, ideally under 2 seconds. Save it as `.m4a` (AAC), the same format as the music copies.
2. Name it `audio/voices/<ruleset>/<faction>/<moment>-<take>.m4a`, for example `audio/voices/witcher/eyrie/march-2.m4a`.
   - The ruleset is `witcher` or `root`.
   - The faction is the code name: marquise (Nilfgaard), eyrie (Redania), alliance (Scoia'tael), vagabond (the Witcher), guilds, church, mahakam, skellige.
   - The moment is one of: select, annoyed, march, attack, defend, build, recruit, explore, alarm, hurt.
   - Takes are numbered from 1.
3. Tell Claude how many takes each moment has, or add them to `CLIPS` in `js/voices.js` yourself, for example `'witcher:eyrie:march': 3`.

Any moment with clips plays a random take. Everything without clips stays as babble, so you can add voices one faction at a time.

Three or four takes per moment is plenty. A faction needs about 30 short lines, and the eight Witcher factions come to roughly 240.

## Script (Witcher factions)

All of these lines are original, written for this game. Change anything you like.

Directions in brackets are for a voice actor, or for describing the voice to an AI voice tool. Keep every line short and dry, because these play dozens of times a game.

### Nilfgaard (marquise): (imperial officer, clipped, cold, precise)
- select: "Orders?" · "At the Emperor's service." · "Speak." · "Yes?"
- annoyed: "I have a war to win, you know." · "Is this a test of discipline?"
- march: "As the Empire wills." · "Forward, in good order." · "Column, march." · "Understood."
- attack: "For the Emperor!" · "Break them!" · "Advance!"
- defend: "Hold the line!" · "Shields up!"
- build: "Lay the foundations." · "The Empire builds." · "Another stone for the Emperor."
- recruit: "Fresh conscripts." · "Fall in!"
- alarm: "Monster! Form up!" · "Beast at the gate!"
- hurt: (grunt) · "Argh!" · (sharp breath)

### Redania (eyrie): (gruff northern soldier, rough, tired, loyal)
- select: "Aye?" · "What now?" · "For Redania." · "Sir?"
- annoyed: "The King's own patience, I've not got." · "Poke me again and I'll desert."
- march: "On our way." · "Boots on the road." · "Aye, aye, moving." · "Right you are."
- attack: "For Redania!" · "Have at 'em!" · "Charge!"
- defend: "Stand fast, lads!" · "Let 'em come!"
- build: "Raise the tower." · "Up she goes." · "Watchfires lit."
- recruit: "New blood." · "Line up, you lot!"
- alarm: "Gods, what's that?" · "Monster in the fields!"
- hurt: (grunt) · "Ugh!" · "Bastard!"

### Scoia'tael (alliance): (elven guerrilla, soft, proud, bitter; invented Elvish words in italics)
- select: "*Va'ess?*" · "Speak quickly." · "The forest listens." · "Yes?"
- annoyed: "Humans. Always so loud." · "Must you, human?"
- march: "Through the trees." · "Unseen, unheard." · "*Ess'tuath.*" · "We move."
- attack: "*Vaen ard!*" · "Now! Strike!" · "For the free folk!"
- defend: "Loose arrows!" · "Hold them here!"
- build: "A camp among the roots." · "The people rise." · "Another village with us."
- recruit: "Another bow." · "Welcome, sister."
- alarm: "Something stirs." · "Beast! Up the trees!"
- hurt: (sharp gasp) · "Ah!" · (hiss)

(The italic Elvish words are invented for this game, not taken from the books or games.)

### The Witcher (vagabond): (weary monster hunter, very low, dry, few words)
- select: "Hm." · "What." · "Listening." · "Yeah?"
- annoyed: "Hm. No." · "Find someone else to bother."
- march: "On my way." · "Fine." · "Hm. Long road." · "Going."
- attack: "Come on, then." · "Let's end this." · "Hrah!"
- defend: "Not today." · "Try it."
- explore: "Let's see what's here." · "Smells like trouble." · "Hm. Ruins."
- alarm: "Monster. Good, I need the coin." · "Something's hunting."
- hurt: (grunt) · "Tch." · (low growl)

### Guilds (guilds): (Novigrad merchant, quick, nasal, always counting money)
- select: "Business?" · "Make it quick, time's money." · "Yes, yes?" · "A deal?"
- annoyed: "That'll cost you extra." · "I bill by the minute, you know."
- march: "Cargo moving." · "To market!" · "Mind the goods." · "Off we go."
- attack: "Protect the investment!" · "Get them, boys!" · "Earn your pay!"
- defend: "Guard the warehouse!" · "Not one crown!"
- build: "Open for trade." · "A fine new counting house." · "Profit, at last."
- recruit: "Hired hands." · "Sign here."
- alarm: "Bad for business!" · "Who let that in?"
- hurt: "Ow!" · "My ledger!" · (yelp)

### Church of the Eternal Fire (church): (zealous witch hunter, slow, intoned, fervent)
- select: "The Fire burns." · "Speak, child." · "Yes?" · "Blessed be."
- annoyed: "Patience is a virtue. Test it no further." · "The Fire sees you."
- march: "Into the darkness." · "The flame goes before us." · "We walk in light." · "It is willed."
- attack: "Burn!" · "Purge them!" · "By the Eternal Fire!"
- defend: "The Fire protects!" · "Stand in the light!"
- build: "A temple rises." · "Let the flame be kindled." · "Consecrated."
- recruit: "Another of the faithful." · "Kneel, and rise."
- alarm: "Abomination!" · "A creature of the dark!"
- hurt: "Agh!" · (groan) · "Faith!"

### Mahakam (mahakam): (dwarf, low, fast, grumbling, cheerful)
- select: "Aye, what?" · "Talk to me." · "Hm? Busy." · "Yep."
- annoyed: "Poke a dwarf, lose a finger." · "Oi! Hands off the beard."
- march: "Short legs, long road." · "Right, off we go." · "Grumble, grumble." · "Movin'."
- attack: "Axes!" · "Have some of this!" · "Mahakam!"
- defend: "Shield wall!" · "Come and try it!"
- build: "Proper stonework, that." · "Built to last." · "Dig deep."
- recruit: "Another beard." · "Fresh from the mines."
- alarm: "What in the deep is that?" · "Monster! Grab the big axe!"
- hurt: (grunt) · "Oof!" · "Me knee!"

### Skellige (skellige): (island raider, loud, laughing, swaggering)
- select: "Ha! What?" · "Speak up!" · "Aye!" · "Ready!"
- annoyed: "Stop that, or into the sea with you!" · "Ha! Bold. Stupid, but bold."
- march: "Row, then!" · "Onward!" · "To the next fight!" · "Aye, let's go!"
- attack: "For the Isles!" · "Glory and plunder!" · "Raaagh!"
- defend: "Stand and die well!" · "Come on, then!"
- build: "A hall for feasting!" · "Raise the beams!" · "Mead hall, done."
- recruit: "Another shield brother!" · "Welcome aboard!"
- alarm: "A beast! Good sport!" · "Ha! Something big!"
- hurt: (roar) · "Ha! Is that all?" · (grunt)
