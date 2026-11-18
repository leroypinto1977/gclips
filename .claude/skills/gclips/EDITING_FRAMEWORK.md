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

Motion graphics come from the bank in [MOTION_BANK.md](MOTION_BANK.md): sixteen
templates around the speaker (ring, halo, burst, dial, pulse, outline, focus,
punch, pointer, sticker, counter, list, versus, flashback, compare, badge),
each matched to a type of story beat, with its own motion and a soft sound.
Read the clip as a story, give graphics only to the beats that carry it (one to
three per reel), and vary templates and accent colour across a video's reels.
Sounds are few and quiet: one soft sound per graphic, well under the voice,
and nothing on camera changes.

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

Motion is calm: one slow push-in per camera shot (3%) that carries straight
through the jump cuts inside it, and nothing else. The team's feedback on the
trials was "too much zoom in, zoom out": the keyword punch-ins and the
zoom-outs on camera cuts are gone, and camera changes are clean cuts with no
blur or whoosh. Keywords settle in gently, with no bounce.

Framing favours the main speaker (the guest, found as the face seen most
across the video's clips): any shot he is in holds on him, set slightly
toward whoever sits beside him, so he fills about 70% of the frame and the
other person stays at its edge. Cuts back to the same camera reuse one crop,
so the picture never nudges sideways. `cut` (and `reframe`) print how much of
each reel shows him; the team wants about 70% or more. A reel far under that,
because the source cut to the host, is a weaker pick for a guest page.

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
