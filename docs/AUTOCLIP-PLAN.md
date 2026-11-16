# Auto-clip plan

YouTube link in, publishable 9:16 clips out. Written 2026-11-06.

The platform today starts at a cut that a human editor made: ops pastes a Drive
link into a `Cut`, clippers post it, views are counted, money moves. This plan
puts a machine in front of that first step. Nothing downstream changes: an
auto-clip is just a `Cut` whose master we rendered ourselves.

---

## Skill or application? Both, in this order

**The pipeline is a library. A skill drives it first; the app drives it later.**

The hard part of this feature is not plumbing. It is taste: which 45 seconds of
a 90-minute interview will travel, where exactly to cut in and out, which word
deserves a zoom, how loud the music sits under speech. Those are judgement
calls that you tune by looking at outputs, changing a prompt or a constant, and
looking again. A Claude Code skill is the fastest loop for that, because Claude
is already in the room, can read the candidate list, render one, and you can
say "too slow a hook, try again" without touching a UI.

A skill alone is not the product, though. It runs on one laptop, one video at a
time, and only when someone has Claude Code open. Ops cannot queue twenty
videos overnight, and nothing it produces is tied to a campaign until someone
pastes a link by hand. That is what the application layer is for, and it is
thin: a job table, a worker, and a review page in the ops console.

So:

```
packages/autoclip        the pipeline, pure functions on files, with a CLI
.claude/skills/gclips    thin: runs the CLI, shows candidates, iterates with you
apps/ops  /autoclip      paste URL → job → worker runs the same package → Cuts
```

The skill and the worker call the same code. Anything you tune in phase A
ships in phase D unchanged.

---

## The pipeline

Each stage is a function that takes files and a JSON sidecar and writes files
and a JSON sidecar. Stages are cacheable by their inputs, so re-running the
scorer does not re-download the video, and re-rendering with a different BGM
does not re-transcribe.

```
URL
 │  1. ingest        yt-dlp → source.mp4 (1080p) + audio.wav          cached by video id
 │  2. transcribe    word-level timestamps → words.json
 │  3. candidates    sentence units → windows of 20–75 s on sentence boundaries
 │  4. score         LLM rubric: hook / content / finish → top N with trimmed in/out
 │  5. rough cut     snap to pauses → ffmpeg trim, optional jump-cuts on long silences
 │  6. reframe       per shot: face crop or blurred fit → 1080×1920 (4K windows when available)
 │  7. compose       captions + hook title + emphasis pops + zoom cues  (Remotion)
 │  8. bgm           pick from bank by mood → duck under speech → loudnorm
 │  9. deliver       1080×1920 h264 + thumbnail + sidecar → Blob → Cut.driveUrl
 ▼
Cuts on a campaign, ready for assignment
```

### 1. Ingest

`yt-dlp` to a working directory, best 1080p mp4 plus a 16 kHz mono wav for the
transcriber. Keyed by YouTube video id so the same source is never pulled twice.
The first `cut` also fetches the video stream alone at 2160p when the source
has it (see stage 6).

Rights: this is for footage the client owns and has handed us to clip. That is
the existing business; the tool does not change who may use what.

### 2. Transcribe

Word-level timestamps are non-negotiable: karaoke captions, cut points and
zoom cues all sit on word boundaries. YouTube's own captions are not accurate
enough at the word level.

Options, in order of least infrastructure:

| Provider | Word timestamps | Speaker labels | Cost per hour | Where it runs |
|---|---|---|---|---|
| Deepgram Nova | yes | yes | ≈ $0.26 | their API |
| AssemblyAI | yes | yes | ≈ $0.37 | their API |
| WhisperX | yes | yes | GPU minutes | our worker, needs a GPU |
| whisper.cpp | yes | no | free | this Mac, Metal |

**Phase A uses whisper.cpp locally** (`large-v3-turbo`, quantised, fetched once
to `~/.cache/autoclip/`). No key and no upload, which suits the skill. It has no
speaker labels, so every word is speaker 0. The app worker in phase D has no
Mac; it switches to Deepgram there. The stage's output shape is the same either
way:

```json
{ "words": [{ "w": "so", "start": 12.41, "end": 12.55, "speaker": 0 }, ...] }
```

### 3. Candidates

Group words into sentences on punctuation and pauses over 0.6 s. Sentences are
the unit: a clip always starts and ends on one, and must span 20–75 s. The
transcript is then split into blocks of about twenty minutes of speech,
overlapping by one clip length so a moment on a boundary is seen whole.

### 4. Score — the part that decides whether this is any good

In phase A the scorer is Claude Code itself, inside the `/gclips` skill, on
the user's own Claude plan with no API key. `prep` writes a `brief.md` (rubric,
output format, numbered sentences in blocks); Claude reads it and writes
`picks.json`; `cut` validates, ranks and trims. The app worker in phase D makes
the same judgement with one API call per block over the same brief, so the
rubric and ranking code carry over unchanged. Each block yields up to eight
ranges. Reading the whole block beats sliding windows:
the model sees what came before and after, and it decides the in and out
points itself. The rubric is a prompt file in the package so it can be edited
without touching code:

- **Hook (0–10):** do the first 3 seconds make a stranger stop scrolling? A
  claim, a question, a contradiction, a number, a name. Not "so, yeah, um".
- **Content (0–10):** is it self-contained with no setup needed, does it pay
  off, does it carry emotion, controversy, insight or a story beat?
- **Finish (0–10):** does it land on a line? A punchline, a conclusion, a
  callback. Not a trailing "and then we…".

The model returns, per candidate: the three scores, a tightened `in`/`out`
(it may shave words off either end but not add), a working title, the hook
sentence, and a list of emphasis words with their indices. Top N by weighted
sum, with a diversity rule so the five best are not five overlapping windows
of the same minute.

Cheap signals go in as hints, not as the decision: audio energy and laughter
peaks, speech rate, and later the view counts the platform already scrapes.
That last one matters: every auto-clip that gets posted gets a real view
count back, which is the training signal nobody else has. Phase E uses it.

### 5. Rough cut

ffmpeg trim to the scored `in`/`out`, padded 0.25 s each side, re-encoded so
the cut is frame-accurate rather than snapped to a keyframe. Optional jump-cut
pass: remove gaps between words longer than 0.8 s, which is what every talking
head clip on Reels already does. Off by default; the scorer can request it.

**Snap to pauses.** Whisper's sentence times run edge to edge with no gap and
are often 0.2–1 s off. On the first real source, three of the five in-points
opened on the tail of the previous sentence; all five out-points landed in a
pause. Before trimming, move each in and out to the nearest pause within ±1 s
(ffmpeg `silencedetect`, −35 dB, at least 120 ms) and keep the 0.25 s pad
inside that pause.

### 6. Reframe to 9:16 for Instagram Reels

Measured on the first real source (a multi-camera podcast, November 2026): the
edit cuts every 3–20 s between a centred guest close-up, a host close-up framed
off-centre, and a three-person wide shot. One fixed crop fails twice. The wide
shot loses two of three people, and the off-centre close-up sits at the crop's
edge. So the reframe works shot by shot.

1. **Shots.** ffmpeg `scdet` finds the camera changes. A jump in face position
   between samples catches the ones it misses.
2. **Faces.** OpenCV's YuNet detector (`cv2.FaceDetectorYN`, a 300 KB model,
   CPU only, no key) on two frames a second. It runs the same on a Mac and in
   the phase D Linux container.
3. **Layout per shot.**
   - One face, or every face inside one crop width: a 9:16 crop held still for
     the whole shot, x from the median face centre, eyes about a third from the
     top. No panning. These are locked-off cameras, and a moving crop on a
     static shot reads as a mistake.
   - Faces spread wider than one crop (the wide shot): the whole 16:9 frame,
     scaled to 1080 wide, centred over a blurred, zoomed copy of itself. Nobody
     is cut in half.
   - No face found: centre crop.
4. **Resolution.** A 9:16 crop of a 1080p frame is 608×1080, upscaled 1.8× to
   fill 1080×1920, and it looks soft. When the source has 4K (this one does),
   the first `cut` downloads the 2160p video stream once (about 1.4 GB for an
   hour of AV1). The crop is then 1216×2160 and scales down. Sound, shot and
   face detection stay on the 1080p file. Pulling only the scored windows with
   `yt-dlp --download-sections` would save the download but lands a few
   seconds off at keyframes; worth it only if storage starts to matter.

Output: 1080×1920, h264 high profile, source frame rate, AAC 48 kHz,
`+faststart` so Instagram starts playback before the upload finishes
processing. Captions and titles from stage 7 sit in the middle band, clear of
Instagram's top bar, the caption and buttons along the bottom, and the right
rail.

Two speakers trading lines inside one close-up shot never happens in this
format, so split-screen waits for a source that needs it.

### 7. Compose — captions, title, pops, zooms

**Decision: Remotion, not ffmpeg filters.** Karaoke captions alone are doable
with ASS subtitles and libass. Animated text pops and eased zoom punch-ins are
not; they become unreadable filter graphs. Remotion makes the whole composition
one React component that takes `{ video, words, title, emphasis, zoomCues }`
and renders deterministically. It runs in a Node container with Chrome, which
the worker has anyway.

What the composition does:

- **Captions:** 3–4 words per line, word-level highlight on the spoken word,
  inside the Reels safe zone (clear of the bottom 20% and the right rail).
- **Hook title:** the scorer's hook sentence as a title card for the first
  1.5–2 s, animated in, then out as the captions take over.
- **Emphasis pops:** the scorer's emphasis words render larger, with a colour
  and a 120 ms scale-in.
- **Zooms:** a cue on each emphasis word and each sentence start, limited to
  one per 4–8 s. Ease 1.0 → 1.12 over 300 ms, hold the sentence, ease back.
  Alternating in/out so it reads as rhythm rather than a nervous tic.

Style is a theme object (font, colours, caption position, zoom amplitude) so a
campaign can have its own look, and so the look can be tuned without a deploy.

Remotion licensing: free for individuals and companies of up to three people;
a company licence beyond that. Check this against the team size before
phase B.

### 8. BGM from the bank

The bank is a folder of tracks in Vercel Blob with a sidecar per track:

```json
{ "file": "warm-build-01.mp3", "mood": ["warm", "hopeful"], "bpm": 92, "energy": 0.4, "loopable": true }
```

The scorer already reads the transcript, so it also emits a mood for each
clip. The picker matches mood tags, then energy, with a no-repeat rule across
a campaign's clips. ffmpeg does the audio: trim or loop to clip length, duck
under speech with `sidechaincompress` keyed on the voice track, fade the last
1.5 s, then `loudnorm` to −14 LUFS so every clip is the same loudness on
Instagram.

Uploading to the bank is an ops-console form: drop files, tag moods. That is
all the UI the bank needs.

### 9. Deliver

Output `1080×1920`, h264 high profile, AAC 192k, plus a poster frame and the
sidecar JSON (source id, in/out, scores, title, hook, bgm track, theme). Upload
to Blob. Create a `Cut` on the chosen campaign with `driveUrl` pointing at the
Blob file, `durationSeconds` from the render, `name` from the title, and
`rules` from a per-campaign template. From here it is the existing flow:
ops assigns, clippers post, views come back.

If clippers' phones need a Drive link specifically, the deliver stage uploads
to a campaign folder on Drive instead of Blob. The rest is unchanged.

---

## Where it runs

Vercel functions cannot hold ffmpeg and a Chrome render for ten minutes. The
worker needs a long-running container:

| Host | Fit |
|---|---|
| **Trigger.dev** | Node tasks that run for hours, ffmpeg in the image, first-class Remotion guide, retries and a dashboard for free. Triggered from the ops app with one SDK call. **Recommended.** |
| Modal | Best if we move transcription to WhisperX on a GPU. Python-first, so the Node pipeline would sit behind a subprocess. Keep as the GPU option. |
| Railway / Fly | A plain container polling a jobs table. Works, but we build the queue, retries and logs ourselves. |

Queue state lives in Neon next to everything else: an `AutoclipJob` row with
`status`, `sourceUrl`, `campaignId`, `themeId`, per-stage timings, and the
candidate list once scored. The worker updates it; the ops page reads it.

---

## Phases

Dependency order, each shipping something usable. Same rule as the main build
plan: no phase starts before the one above is done.

### Phase A — the CLI and the skill

`packages/autoclip` with stages 1–5 and a CLI:

```
autoclip candidates <url>          → candidates.json with scores, titles, rough mp4s
autoclip render <job> <n>          → one finished clip (phase B)
```

`.claude/skills/gclips/SKILL.md` documents the loop: run candidates, show
the table, you pick or push back, Claude edits the rubric or the window
constants and re-scores from cache.

**Done when:** you paste five different source videos and, for each, at least
three of the top five candidates are moments you would have picked yourself.
Keep a scratch file of the misses; they become the rubric's examples.

### Phase A2 — reel-ready cuts

Pulled forward on 2026-11-06: the cuts must be postable on Instagram before
captions exist. Stage 5's pause snapping, stage 6's shot-aware reframe and the
2160p stream. `autoclip cut` writes 1080×1920 mp4s to `reels/`. Needs
python3; the first run makes a private venv with `opencv-python-headless` and
downloads the YuNet model, both in `~/.cache/autoclip/` like the Whisper
model. Built 2026-11-06.

**Done when:** the five cuts of the first source play as Reels on a phone with
every face in frame on every shot, no clip opens or ends mid-word, and none
looks soft next to a native Reel.

### Phase B — the composition

Remotion project inside the package, over the reframed cut: karaoke captions,
hook title, emphasis pops, zoom cues, theme object. `autoclip render` produces
a finished mp4.

**Done when:** a rendered clip sits next to one a human clipper made from the
same moment and a stranger cannot tell which is which.

**Built 2026-11-06** (team is three or fewer, so Remotion's free licence
applies). Captions are Thanglish, at the user's request. The turbo Whisper
model cannot write Tamil (it loops on one syllable), so `captions` re-transcribes
each reel with full large-v3 in Tamil, in chunks split at pauses so a loop
cannot spread. Each chunk carries that Tamil-script transcript and the English
translation track; Claude reconstructs the Thanglish from both, the same
no-key way it scores. Word highlight timing is proportional within each chunk,
not forced alignment. Zoom-outs land on camera cuts, punch-ins on popped words.
The captions need a Tamil speaker's read before posting.

### Phase C — music and house styles

Bank format, picker, ducking, loudness. Bank upload form in the ops console.

**Built 2026-11-14, differently from the plan above.** The bank is the team's
Google Sheet (name, YouTube link, two emotions, character, film; ~545 usable
rows), read live on every `captions` run, so there is no upload form: the
sheet is the form. Claude picks one row per clip from the brief, matching
emotion then character. `render` downloads only the picked tracks (cached),
starts the music at the loudest stretch of the clip's length, levels it to -24
LUFS, ducks it under the voice with a sidechain, fades it, and normalises the
mix to -14 LUFS. Film BGMs can draw Instagram copyright claims; that risk sits
with the bank, not the tool.

Captions moved to the six house styles from the team's reference reels, each a
small lead-in tier over a big punch tier, with words revealed as they are
spoken. Claude marks the punch with `*asterisks*` and phrase breaks with ` / `,
and picks a style per clip. Real fonts are used when installed on the Mac,
free stand-ins otherwise.

**Done when:** ten clips from one campaign each get a different, fitting track
and the voice is never fought by the music.

### Phase C2 — content intelligence and the clipping look

Planned 2026-11-16 from three inputs the team gave: the GOAT Content
Intelligence Framework (hook, body, takeaway, attention triggers every 3–5 s,
non-negotiable rules), a reading list on virality, and nine reels of the
"normal clipping" look the output should match.

What the nine reels share, measured: 10–40 s long, one idea, the hook is the
first spoken line (no title card), the 16:9 shot sits whole on black or in a
rounded square card rather than being cropped, text is 1–3 words at a time
laid over the picture with fonts mixed per word, pauses are cut out, and the
clip ends on its payoff line. Four of nine cut to film footage (b-roll).

1. **Knowledge into the skill.** The framework becomes the skill's reference
   files, in the layout the framework recommends: CONTENT_PHILOSOPHY,
   HOOK_FRAMEWORK, RETENTION_FRAMEWORK, CLIPPING_FRAMEWORK, EDITING_FRAMEWORK,
   QUALITY_CONTROL, with SKILL.md as the workflow that connects them. Book
   principles (Hook Point's three-second window, Contagious' STEPPS, the
   social-influence findings in Why We Click) are folded in, paraphrased.
2. **Scoring.** The rubric becomes the framework. Each pick names its hook
   type, maps its attention triggers, states its takeaway, and is scored on
   hook, retention, value, emotion and standalone clarity; a clip that does not
   stand alone is rejected outright. Length window 10–60 s, 15–35 s preferred.
   A pick may drop sentences inside its range (a tangent, a repetition) as long
   as the meaning holds.
3. **Pacing.** Dead air over 0.3 s is cut inside every clip. Jump cuts inside
   one camera shot alternate between two zoom levels so the cut reads as a
   punch rather than a glitch.
4. **Framing.** The cut becomes a 16:9 edit and the composition frames it, so
   the frame is chosen per clip: `crop` (face-held 9:16, as before),
   `letterbox` (the whole shot on black, text over the picture) or `card`
   (a rounded square held on the face).
5. **Text.** Two styles after the clipping reels: `minimal` (small lowercase
   sans, the key word in an italic serif) and `kinetic` (bold sans words in
   bursts, key words huge). The hook card goes; the first spoken line is the
   hook. Captions sit on the picture in every frame.
6. **Look.** A light vignette and a touch of contrast, as the reels carry.

Not in this phase: b-roll (needs a footage bank, the way music has the sheet)
and a page end card (needs each client page's logo).

**Done when:** a trial run on a new podcast gives five clips the team would
post as they are, each 15–35 s, with a hook in the first line and no dead air.

**Built 2026-11-16**, all six items. Smoke-tested on two clips of the first
video: dead air cut took them from 25.1 s to 19.6 s and 36.1 s to 27.7 s, both
render in the letterbox and card frames at -14 LUFS. One fix came out of it: a
dropped filler with no pause after it ("okay" running into "when you own a
land") had taken the next line's first words, so dropped sentences now only
snap to pauses that touch them. The trial on a new podcast is next.

### Phase D — the application

`AutoclipJob` model, Trigger.dev worker running the package, `/autoclip` in
the ops console: paste URL, pick campaign and theme, watch stages complete,
review candidates with poster frames and scores, approve some, render, and
the approved ones appear as Cuts on the campaign. Thumbs up or down on every
candidate, stored.

**Done when:** an operator with no Claude Code goes from URL to assignable
Cuts without touching a terminal.

### Phase E — learning and polish

- Join approvals, rejections and the scraped view counts of posted auto-clips
  back to their candidate sidecars. Feed the best and worst as examples into
  the scoring prompt. Later, if the volume is there, a small scorer trained on
  it.
- Split-screen for two speakers trading lines, if a source format needs it.
- Per-campaign themes designed, not just parameterised.

---

## Decisions this plan assumes

**Remotion for the composition, ffmpeg for everything else.** Captions, pops
and zooms as one deterministic React render; trimming, cropping and audio as
ffmpeg filters. The alternative, everything in ffmpeg, caps what the clip can
look like.

**Transcription runs locally in the skill, as an API call in the app.**
whisper.cpp on the Mac for phase A; Deepgram in the phase D worker.

**Claude scores; signals hint.** The rubric lives in a prompt file. Audio
energy, speech rate and, later, real view counts are inputs to the prompt,
not a second scorer that has to agree with it.

**The output is a Cut.** No new downstream object. An auto-clip enters the
system exactly where a human-made master does, so assignment, posting, views
and money need no changes.

**The worker is Trigger.dev, the state is Neon.** No second database, no
queue we run ourselves.

---

## Rough cost per hour of source

| Item | Cost |
|---|---|
| Download | free |
| Transcription | free locally in phase A; ≈ $0.26 on Deepgram in the app |
| Claude scoring | the user's Claude plan in phase A; ≈ $0.20–0.40 by API in the app |
| Rendering five 45 s clips | a few CPU-minutes on Trigger.dev |
| Storage, five clips at ≈ 30 MB | cents per month on Blob |

Under a dollar a source video before storage. The human time it replaces is
the number that matters.

---

## Open questions for you

1. **Drive or Blob for the master?** Blob is simpler and already in the stack.
   Drive only if clippers' phones genuinely need a Drive link.
2. **One house style or per-campaign themes from day one?** One theme ships
   phase B faster; the theme object makes per-campaign a later addition.
3. **Who tags the BGM bank?** Moods by hand on upload is reliable and cheap.
   Auto-tagging from audio is a later nicety.
4. ~~Team size against the Remotion licence.~~ Three or fewer: free.
5. **Wide shots: blurred fit or tight crop?** The plan fits the whole frame
   over a blur. The alternative crops to whoever sits in the middle and loses
   the other two.
