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
  phrase at most, and many phrases have none. Punch words also get a zoom.
- ` / ` breaks a chunk into phrases that show one after another. In the
  clipping styles (`minimal`, `kinetic`) keep phrases to one to three words,
  the way the team's clipping reels flash text; in the house styles, two to
  five. Break where the speaker breathes or the thought turns.
- `at`: for every line, the `[n]` number of the Tamil word each phrase starts
  on, one number per phrase, in order: `"text": "unga kitta / kaasu irundha",
  "at": [0, 2]`. This is what makes a phrase appear when it is said, so take
  care: point at the word where that phrase's sound begins. Leave `at` out
  only when the chunk has no numbered words.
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
- `graphics`: zero to four animated graphics around the speaker, only where
  the speech gives them something concrete, and never two at once.
  - `badge`: the speaker's name tag near the start, when the clip is someone
    the audience should know: `{ "kind": "badge", "i": 0, "label": "Kennet Alphy" }`.
  - `counter` counts a number up as it is said (`{ "kind": "counter", "i": 3,
    "to": 18628, "label": "days left" }`, with optional `prefix` "$" or
    `suffix` "%").
  - `icon` draws a symbol beside the idea (`{ "kind": "icon", "i": 5, "icon":
    "heart", "label": "love is giving" }`). Icons: heart, clock, coin, shield,
    trend, scale, people, warning, calendar, home.
  - `steps`: a progress bar that fills one stage at a time, when the speaker
    walks through a process or timeline; one entry per stage, on the chunk
    where it is said: `{ "kind": "steps", "steps": [ { "i": 4, "label": "Idea" },
    { "i": 6, "label": "Film" }, { "i": 8, "label": "Edit" } ] }` (2 to 5
    stages, labels of a word or two).
  - `compare`: a before/now pair of bars, when the speaker contrasts then and
    now with numbers. The "before" chunk `i` plays as a black-and-white
    flashback, the "now" chunk `j` brings the colour back as its bar grows:
    `{ "kind": "compare", "i": 9, "j": 11, "prefix": "₹", "before": { "label":
    "Two years ago", "value": 100000 }, "after": { "label": "Now", "value":
    1500000 } }`. Big values show short (1.5M).
  A ring also draws itself around the speaker's head on the first punch word,
  and camera changes get a quick blur; both are automatic. Most clips need one
  or two graphics; a clip with nothing concrete needs none.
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
{ "frame": "tall", "style": "minimal", "bgm": 42, "energy": "low",
  "lines": [ { "i": 0, "text": "wealth creation / is not about / making *money*", "at": [0, 2, 5] },
             { "i": 1, "text": "unga kitta / kaasu irundha / *selavu* pannalaam", "at": [0, 2, 4] } ],
  "graphics": [ { "kind": "icon", "i": 1, "icon": "coin", "label": "spend vs control" } ] }
```
