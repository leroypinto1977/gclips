# Editing framework

How a chosen clip is cut, framed, captioned and scored with music. Editing
amplifies the storytelling; it never replaces it.

## The look the team wants

Measured from nine reference reels of the "normal clipping" style (the links
are in memory under autoclip style references):

- **Short.** 10–40 s, one idea, ends on the payoff line.
- **No title card.** The first spoken line is the hook, with its words on
  screen as they are said.
- **The shot is kept whole.** Mostly the 16:9 frame placed on black with
  space above and below, or a rounded square card; text sits over the picture,
  not under it.
- **Text in bursts.** One to three words at a time, appearing as spoken,
  fonts and sizes mixed per word: a quiet sans for connecting words, a big
  bold word or an italic serif word for the one that matters.
- **Tight.** Dead air is cut, but the speaker still breathes, and the camera keeps moving through the cuts so they do not stutter.
- **Dark and cinematic.** A slight vignette, deep blacks.
- Four of the nine cut to film footage; autoclip has no b-roll bank yet.

## Frame (`frame` in captions.json)

| Frame | Use when |
|---|---|
| `tall` | Default. A 4:5 picture (1080×1350) held on the speaker: the size a Reel fills on a phone, with room above for a graphic. |
| `card` | A cinematic single speaker; a rounded square held on the face. |
| `crop` | One speaker filling the whole 9:16 frame. |
| `letterbox` | Only when two people must both stay in frame. The team found the thin 16:9 band too small for a Reel. |

Captions are placed **below the speaker's chin**, measured per camera shot,
never on the face; in a letterbox they go in the black under the picture.

## Story graphics (`graphics` in captions.json)

Motion graphics that move around the speaker, in one neon-lime accent. Read
the clip as a story first (setup, turn, payoff), then add only what it calls for:

- `ring`: a ring with tick marks draws itself around the head and turns slowly,
  passing behind the hair and shoulders (the person is cut out of the picture
  for it), on the clip's single biggest line. Once per clip, twice at most.
- `badge`: the speaker's name tag (red play mark, verified tick) floats above
  the head near the start; only with a name the video itself gives.
- `compare`: then-and-now bars rise beside the speaker at chin height; the
  "then" plays as a black-and-white flashback, the "now" brings the colour back
  with a glow as its bar grows. Only when the speaker states both numbers.

Zero to three per clip, never two at once, never decoration; a told story
usually needs one ring on its payoff. Every camera change gets a quick whip of
blur, and each graphic and blur a soft sound (whoosh, chime, pop) synthesised
on the spot and mixed quietly under the voice.

## Text style (`style` in captions.json)

| Style | Feel |
|---|---|
| `minimal` | Small lowercase sans, the key word in a large italic serif. Calm, wise, quotable. The clipping reels' most common look. |
| `kinetic` | Bold sans in bursts, key words huge. Intense, motivational. |
| `clausten`, `kindavenue`, `bebas`, `noteworthy`, `gunterz`, `autography` | The six house font combinations from the earlier references. |

Mark the punch with `*asterisks*` (one run per phrase at most; many phrases
have none) and break phrases with ` / ` (one to three words each in the
clipping styles, up to five in the house styles). Punch the word that carries
the trigger: the number, the contrast, the feeling, the reveal.

## Pacing

`cut` removes real dead air inside the clip: silences of 0.55 s or more shrink
to a breath (0.15 s each side), and a pause is put back rather than leave a
sliver of speech under 0.8 s on its own. Cutting every breath (the first trial)
made clips stutter. Sentences listed in a pick's `drop` are removed too.

Motion is continuous: one slow push-in per camera shot (5%) that carries
straight through the jump cuts inside it, a small zoom-out (7%) on each camera
cut, and a punch-in (6%) on punch words at most every 3 s. No zoom steps on
jump cuts: they broke the motion.

## Music

From the BGM sheet only, chosen the way [BGM_BANK.md](BGM_BANK.md) says, with
`energy` picking which stretch of the track plays (low: a quiet passage, high:
the drop). `render` refuses a stretch with singing in it. Music sits about
10 dB under speech and ducks further while someone talks. No two clips of one
video share a track.

## Don't

- Add zooms, sounds or transitions that no story beat calls for.
- Keep a hook card, an intro or an outro that delays the hook.
- End on a trailing "so yeah", a laugh, or the next question.
