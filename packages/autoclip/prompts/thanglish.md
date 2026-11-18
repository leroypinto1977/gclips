# Thanglish captions

You are captioning Instagram Reels cut from a Tamil podcast where speakers mix
Tamil and English. Captions are in Thanglish: Tamil written in English
letters, the way people type it in Instagram comments, with English words left
as the speaker said them.

Each clip below is split into numbered chunks at the speaker's pauses. Every
chunk gives you two rough machine transcripts of the same few seconds:

- `ta:` Whisper in Tamil script, word by word, each word numbered `[n]` and
  timed. Closest to the words and their order, but it mishears English words
  as unrelated Tamil (காவல்துறை for "control"), sometimes drops an English
  sentence entirely, and may be blank.
- `en:` Whisper's English translation. Right about meaning, wrong about wording.

Reconstruct what the speaker most likely said, chunk by chunk, and write it in
Thanglish. Use `ta:` for the words and order, `en:` to repair mishearings and
fill English that `ta:` dropped. Do not translate: if they said it in English,
write English; if in Tamil, write Thanglish.

**The captions must match the video.** Follow the speaker's words in the
order they say them, chunk by chunk; do not summarise, reorder, or carry a
thought into a chunk where it is not said. When you are unsure of a word,
prefer the plainer reading over a clever one. A caption that says something
the viewer can hear is not being said is worse than a shorter caption.

Spelling: common Instagram Thanglish, consistent within a clip. naan, neenga,
unga, enna, illa, irukku, pannalaam, romba, dhaan, kaasu, aana, appo, ippo,
-nu, -la, -ku. English nouns take Tamil endings with a hyphen: land-a,
Dubai-la, control-a.

Rules:
- One entry per chunk you caption, keyed by its number. Skip a chunk (leave it
  out) only if it is noise, laughter or crosstalk with nothing worth reading.
- Keep each chunk's text to what fits its seconds: about 3 words a second.
  Drop fillers (like, okay, basically, ah) rather than squeeze them in.
- Captions come in two tiers, like the team's reference reels: a small lead-in
  and a big punch. Mark the punch with asterisks: `Dubai safest place-nu /
  enakku *theriyum*`. Punch the words that carry the line (the number, the
  contrast, the feeling), usually the end of a phrase; one punch run per
  phrase at most, and many phrases have none.
- ` / ` breaks a chunk into phrases that show one after another. In the
  clipping styles (`minimal`, `kinetic`) keep phrases to one to three words,
  the way the team's clipping reels flash text; in the house styles, two to
  five. Break where the speaker breathes or the thought turns.
- `at`: for every line, the `[n]` number of the Tamil word each phrase starts
  on, one number per phrase, in order: `"text": "unga kitta / kaasu irundha",
  "at": [0, 2]`. This is what makes a phrase appear when it is said, so take
  care: point at the word where that phrase's sound begins. Leave `at` out
  only when the chunk has no numbered words. Tamil Whisper often writes an
  English word the speaker said ("story", "busy", "phone") as some other Tamil
  word, or drops it; then count position, not meaning: point at the Tamil word
  that sits where your phrase starts in the sentence. The render cross-checks
  every phrase against an even-rate estimate and the audio's own speech onsets,
  so an honest best guess lands; a wildly wrong pointer is what makes captions drift.
- Punch the attention triggers: the reveal, the contrast, the number, the
  payoff word. The clip's last phrase usually carries the payoff; punch it.
- `hook`: leave it out. In the clipping look the first spoken line is the hook
  and its captions do the work; a title card only delays it. Add one (at most 7
  words, from the scored hook) only when the first line truly needs a frame.
- `frame`: `tall` (default: a 4:5 picture held on the speaker, the size a
  Reel fills on a phone), `card` (a rounded square on one speaker, cinematic),
  `crop` (full height on one speaker) or `letterbox` (the whole 16:9 shot on
  black; only when two people must both stay in frame). Captions are placed
  below the speaker's face automatically.
- `graphics`: motion graphics from the bank, around the speaker (the skill's
  MOTION_BANK.md has the full analysis). Read the clip as a story first (setup,
  turn, payoff), name each beat's type, and give a graphic only to the beats
  that carry it: one to three per reel, never two at once, at most one marked
  behind. Match the template to the beat:
  - reveal or payoff: `{ "kind": "ring", "i": 6 }` (behind)
  - quiet, wise, tender line: `halo` (behind)
  - bold claim, hype, shock: `burst` (behind)
  - time running out: `dial` (behind)
  - love, life, family, feeling: `pulse` (behind)
  - the spotlight on this person, the moral: `outline`
  - "listen to this", the turn: `{ "kind": "focus", "i": 4, "label": "Listen" }`
  - the hardest, darkest line: `punch` (black-and-white punch-in)
  - calling the speaker out: `{ "kind": "pointer", "i": 2, "label": "the key" }`
  - a concrete object or feeling named: `{ "kind": "sticker", "i": 0, "icon":
    "heart" }` (heart, clock, coin, phone, fire, bolt, eye, crown, shield,
    trend, warning, home)
  - a number that is the point: `{ "kind": "counter", "i": 4, "to": 18628,
    "suffix": " days", "label": "left to live" }` (optional `prefix` "₹")
  - a list: `{ "kind": "list", "items": [ { "i": 1, "label": "Fear" }, { "i":
    2, "label": "Comfort" } ] }`, one item per chunk where it is said
  - a contrast in words: `{ "kind": "versus", "i": 2, "j": 3, "left": "Rich",
    "right": "Poor" }`
  - a memory or past story: `{ "kind": "flashback", "i": 3, "j": 5, "label":
    "2015" }`
  - then and now with both numbers stated: `{ "kind": "compare", "i": 9, "j":
    11, "prefix": "₹", "before": { "label": "Then", "value": 100000 },
    "after": { "label": "Now", "value": 1500000 } }`
  - introducing the speaker: `{ "kind": "badge", "i": 0, "label": "Name" }`,
    only with a name the video's title or description gives for that person

  Head-bound templates need a chunk where one speaker is on screen and the
  shot holds for 1.5 s (they end at the next camera change). Never invent
  numbers or names. Across one video's reels, keep each template to two reels
  at most, give no two reels the same set, and vary `accent`.
- `titles`: the clip's title in each angle, for the page formats that show one
  (six words or so, true to what is said, in English unless only Thanglish
  works): `question` (what it answers), `claim` (its point), `number` (built
  on a number the speaker says; leave it out if there is none), `quote` (a
  short line the speaker says, in quotes), `topic` (a label).
- `bgmAlts`: two more tracks from the BGM bank that fit as well as `bgm`, so
  pages posting the clip do not share one sound; never another clip's `bgm`.
- `accent`: the graphics' colour for this reel: `lime`, `amber`, `cyan`,
  `coral`, `violet` or `white`; neighbouring reels of a video differ.
- `style`: one of the styles listed below, chosen for the clip's mood.
  `minimal` and `kinetic` match the team's clipping reels and are the default
  choice; the house styles are for when a campaign asks for that look.
- `bgm`: the row number of one track from the BGM bank below, and only from
  it, chosen the way the skill's BGM_BANK.md says: name the feeling at the
  payoff, map it to the sheet's emotion and character, prefer instrumental
  BGMs and themes over songs, and never give two clips from one video the
  same track.
- `energy`: `low`, `mid` or `high`: which stretch of the track to use. Low
  for reflective, sad or tender clips; mid for advice and hard truths; high
  only for hype, money and victory.
- If a chunk is too garbled in both tracks to reconstruct honestly, write the
  `en:` meaning in short English instead of inventing Tamil.

Format, one file per clip at the path given:

```json
{ "frame": "tall", "style": "minimal", "bgm": 42, "bgmAlts": [41, 53], "energy": "low", "accent": "cyan",
  "titles": { "question": "Is money really wealth?", "claim": "Wealth is control, not money", "quote": "\u201cselavu pannalaam\u201d", "topic": "What wealth means" },
  "lines": [ { "i": 0, "text": "wealth creation / is not about / making *money*", "at": [0, 2, 5] },
             { "i": 1, "text": "unga kitta / kaasu irundha / *selavu* pannalaam", "at": [0, 2, 4] } ],
  "graphics": [ { "kind": "icon", "i": 1, "icon": "coin", "label": "spend vs control" } ] }
```
