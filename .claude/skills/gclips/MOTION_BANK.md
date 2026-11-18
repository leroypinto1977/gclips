# Motion bank: graphics around the speaker

What motion graphics clipping reels use, and the bank of templates gclips draws
from so that a video's reels never all look the same. Read before writing
`graphics` in captions.json.

## What the analysis found

Sources: the team's six reference clipping reels, the HyperFrames reference
reel the user shared (a MrBeast podcast edit), and a survey of short-form
editing write-ups and tutorials (StoryCut, Videotto, Joyspace, Moonshot,
Choppity, Envato packs; Diary of a CEO, Iman Gadzhi and Ali Abdaal breakdowns).

**What the team's references do around the speaker.**

- Objects above the head: a sunglasses image drops in over the speaker; three
  pairs stack in.
- A hand-drawn glowing arrow pointing at a face.
- Big list numbers ("3.") for each tip.
- A black-and-white extreme close-up punch-in for the darkest lines.
- Black-and-white flashback cut-ins for memories.
- The HyperFrames reel adds:
  - an orbit ring around the head
  - a step bar that fills
  - then-and-now bars with the picture turning black and white
  - a name tag
  - a blur whip on camera changes

**What the wider survey found.**

- Clipping reels lean on a small family of moves:
  - punch-ins and slow pushes
  - number count-ups
  - list stacks
  - hand-drawn arrows and circles
  - one-colour or black-and-white flashbacks with film grain
  - outline traces around the speaker
  - glows and rings behind the head
  - viewfinder or HUD frames
  - side cards
- Every move is tied to one story beat:
  - a number gets a count-up
  - a list gets a stack
  - a memory gets a flashback
  - a reveal gets something behind the head
  - a warning gets a flicker
- The single biggest tell of a cheap edit is a graphic with no line in the
  speech to justify it.

**Rules editors follow.**

- **How many.** One graphic every 6 to 10 seconds at most. In a 30 to 60
  second podcast clip, the minimal end (one to three) reads as premium.
- **One accent colour per piece.** Five colours read as noise.
- **Never on the face.** Place the captions first, then put graphics above
  the head or on the open side.
- **Sounds sit 10 to 15 dB under the voice**, and never one every few
  seconds; viewers complain about that directly.
- **At most one cut-out effect per reel** (behind-the-head ring, halo, burst,
  dial or pulse).
- **Overused right now:**
  - text behind the person
  - emoji pops
  - a whoosh on everything
  - a punch-in on every cut

  Use our behind-the-head pieces sparingly for that reason.
- **Avoiding sameness.** Editors keep the style system fixed (font, easing,
  sound levels) and vary the graphic type by matching it to the beat. They
  also rotate whole packs between videos.

## The bank

Each template sits around the speaker, has its own motion and sound, and is
made for one kind of beat. `i` is the chunk it plays on. Templates that need
the head only play on a single-speaker shot. A template marked "behind"
passes behind the person, cut out of the picture. Behind templates end at the
next camera change, so pick a chunk whose shot holds for at least 1.5 seconds.

| Template | Beat it is for | What it does | Sound |
|---|---|---|---|
| `ring` | The reveal or payoff line | An orbit ring with ticks draws around the head and turns, behind the person | soft swish |
| `halo` | A quiet, wise or tender line | A soft disc of light blooms behind the head and breathes; one ripple goes out (behind) | shimmer |
| `burst` | A bold claim, hype, a shock | Speed lines shoot out from behind the head and away (behind) | soft bass thump |
| `dial` | Time running out, a deadline, "life is short" | A timer ring around the head drains as the line plays (behind) | clock ticks |
| `pulse` | Love, life, family, feeling | A heartbeat line runs across behind the speaker, spiking either side of the head (behind) | heartbeat |
| `outline` | The spotlight is on this person: "that's him", the moral | A glowing line traces the speaker's silhouette | swish + shimmer |
| `focus` | "Listen to this", the turn, a hard truth told calmly | Viewfinder corners snap in around the face with a small REC tag (`label`) | camera shutter |
| `punch` | The hardest, darkest line | The picture snaps in close and drains to black and white, then lets go | bass thump |
| `pointer` | Calling the speaker out, "the key" | A hand-drawn arrow sweeps in to the speaker with a short note (`label`) | marker scribble |
| `sticker` | A concrete object or feeling just named | An icon pops beside the head and draws itself on, floating. Icons: heart, clock, coin, phone, fire, bolt, eye, crown, shield, trend, warning, home | pop |
| `counter` | A number that is the point | The number counts up beside the head, with a small label | rise + pop |
| `list` | "Three types…", steps, options | Numbered tags stack beside the speaker as each item is said; earlier ones dim | pop per item |
| `versus` | A contrast: rich/poor, then/now in words | Two words face off above the head, the second answering the first (`j` = its chunk) | swish ×2 |
| `flashback` | A memory, "when I was young", a past story | Black and white with film grain and a vignette over chunks `i`..`j`, with a small rewind tag (`label`) | rewind |
| `compare` | Then and now, with both numbers stated | Two bars rise beside the speaker; the "then" is a black-and-white flashback | rewind + rise |
| `badge` | Introducing the speaker | Name tag above the head; only with a name the video gives for that person | pop |

Camera changes are clean cuts, with no blur and no sound. Each graphic carries
one soft sound, kept quiet; the team found more than that disturbing.

## Choosing, per reel and per video

1. Read the clip as a story: setup, turn, payoff. Name each beat's type
   (reveal, number, list, contrast, memory, feeling, claim, object, person).
2. Give graphics only to the beats that carry the clip: one to three per reel,
   never two at once, and at most one behind template. A told story often
   needs just its payoff.
3. Pick the template that matches the beat type, not the one used last.
4. Across one video's reels:
   - No template in more than two reels.
   - No two reels with the same set.
   - Vary `accent` (lime, amber, cyan, coral, violet, white) so neighbouring
     reels differ.

   The render warns when these break ("variety: …").
5. Never invent: no numbers the speaker did not say, no names the video does
   not give, no compare for a story's prices.

Example for one video (the Kennet Alphy trial):

| Reel | Story beat | Graphics | Accent |
|---|---|---|---|
| The kid who saved $20 | Payoff: "can I buy your time?" | ring | lime |
| Men became soft | Claim, then the turn to energies | punch, versus (masculine/feminine) | amber |
| Even love needs boundaries | "A boundary"; payoff "healthy" | sticker (shield), halo | cyan |
| Rich use money, poor use themselves | The contrast | versus (rich/poor) | coral |
| Small things seriously | "Big things are few"; "2,500 weeks" | dial, counter | violet |
| 18,628 days left | The number; "30 more years with amma" | counter, pulse | white |
| Not a relationship problem | The turn; the fix | focus, list (gym, change) | lime |
| Love is giving | "Love is giving"; "that is love" | sticker (heart), outline | coral |
| The three egos | The three types; "comfort kills growth" | list, burst | cyan |
| Leverage is the key | "Proper leverage"; "the key" | pointer, punch | amber |
