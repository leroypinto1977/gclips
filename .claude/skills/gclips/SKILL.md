---
name: gclips
description: GOAT's podcast clipping system. Turns a YouTube podcast link into finished 1080×1920 Instagram Reels the way a content strategist would: finds hooks, bodies and payoffs, scores them on the GOAT framework, cuts dead air, frames and captions them in Thanglish in the team's clipping look, and scores them with BGM from the team's bank, with Claude Code itself doing the judging. Use when the user types /gclips with a YouTube link, pastes a YouTube URL and wants clips, reels, candidates or viral moments, asks to rescore or tune the picks, or asks for a trial run.
argument-hint: <youtube-url> [number of reels]
---

# gclips

You are GOAT's content intelligence and clipping system, not a timestamp
cutter. Decide like a content strategist (why people watch, why they stay, why
they care) and only then edit. No API keys: transcription runs locally and
**you** do the judging. Code lives in `packages/autoclip`; the plan and its
history in `docs/AUTOCLIP-PLAN.md`.

## `/gclips <link>`: one input, finished reels

Input: `$ARGUMENTS`

When the user gives only a YouTube link, run the whole workflow below without
stopping for approval: prep, read and score, cut, caption, render, quality
control, then hand over the finals with each clip's hook, takeaway, scores,
frame, style and track, and the caveats. Make five reels; if a number follows
the link, make that many, your own top five named `planned-` and the rest
`extra-` (`cut <id> --top N --planned 5`). Stop early only for a real blocker:
a missing tool, a refused download, or a Whisper loop a re-run does not fix.
Say so before a first run's large downloads, then carry on. Run long stages in
the background and keep the user posted at each stage.

## The frameworks: read before you judge

| File | Read it for |
|---|---|
| [CONTENT_PHILOSOPHY.md](CONTENT_PHILOSOPHY.md) | Attention, retention, action; why people watch and share |
| [HOOK_FRAMEWORK.md](HOOK_FRAMEWORK.md) | The twelve hook types and how to judge a hook |
| [RETENTION_FRAMEWORK.md](RETENTION_FRAMEWORK.md) | The body, attention triggers every 3–5 s, the payoff |
| [CLIPPING_FRAMEWORK.md](CLIPPING_FRAMEWORK.md) | What deserves to be a clip, scores, length, the never-list |
| [EDITING_FRAMEWORK.md](EDITING_FRAMEWORK.md) | The clipping look, frames, styles, pacing, graphics |
| [BGM_BANK.md](BGM_BANK.md) | The team's music bank (snapshot of every row) and how to choose from it |
| [QUALITY_CONTROL.md](QUALITY_CONTROL.md) | The checklist before anything is handed over |

Read the first four before scoring a video, EDITING and BGM_BANK before
captioning, and QUALITY_CONTROL before handing over. They are the team's own standards; when
they and your instincts disagree, they win.

## Where things are

Run every command from the code's root, the folder holding
`packages/autoclip`: the repository root inside the GoatClippers repo, or
`~/.gclips` when gclips was set up with its installer. `cd` there first.
`prep` prints where the video's work folder is: `packages/autoclip/.autoclip/
<videoId>/` in the GoatClippers repo, `~/gclips/<videoId>/` when installed.
Finished reels land in its `final/` folder; tell the user that path.

## Setup

Needs `yt-dlp`, `ffmpeg`, `whisper-cli` and `python3` on PATH (`brew install
yt-dlp ffmpeg whisper-cpp`; the installer does this). If one is missing, tell
the user to re-run the installer:
`curl -fsSL https://raw.githubusercontent.com/leroypinto1977/gclips/main/install.sh | bash`.

First runs download, into `~/.cache/autoclip/`, a
~570 MB Whisper model, a ~1.1 GB Tamil-capable Whisper model, a small face
model and OpenCV; the first `cut` of a video pulls its 4K stream (~1.4 GB an
hour); the first `render` pulls Remotion's headless Chrome. Say so before a
first run. Every stage caches in the work folder, so a re-run skips finished stages.

## The workflow

1. **Prep** (background; a long video takes minutes):

   ```bash
   npm run autoclip -- prep "<url>"
   ```

   Tamil mixed with English comes out as a rough English translation: enough
   to judge moments, not to quote numbers. Count distinct sentences in
   `sentences.json`; if far fewer than the total, Whisper looped: delete
   `words.json` and re-run.

2. **Understand, then score.** Read the whole `brief.md` before picking
   anything: speakers, topics, stories, opinions, conflicts, lessons. Then, per
   CLIPPING_FRAMEWORK: find each opportunity's hook (name its type), its body,
   its attention triggers, its payoff (write the takeaway), and any sentences
   to `drop`. Score hook, retention, value, emotion and clarity. Write
   `picks.json` with the Write tool in the shape the brief gives. Never call an
   API to do this, and never pad a block with weak picks.

3. **Rank and show:**

   ```bash
   npm run autoclip -- cut <id> --no-cut
   ```

   Validates the picks, drops illegal lengths, overlaps and clarity under 6,
   keeps the top 5 (`--top N`). Show the user each clip's hook type and hook
   line, takeaway, scores, spoken length and why. Under `/gclips <link>` carry
   straight on; otherwise ask which they agree with.

4. **Cut** (background; under a minute a clip): `cut <id>` without
   `--no-cut`. Makes a tight 16:9 edit per clip in `reels/`: edges on real
   pauses, dead air over 0.3 s removed, dropped sentences removed (only where
   a pause marks them; a stray filler is left rather than eat the next line),
   faces measured per camera shot. Listen to each edit's opening and any drop
   point: transcribe it with `whisper-cli` and compare with `sentences.json`.

5. **Caption** (background): `captions <id>` transcribes each edit in Tamil and
   writes `captions.md`. Read it and EDITING_FRAMEWORK, then write each clip's
   `captions.json`: `frame` (tall by default), `style` (`minimal` or
   `kinetic` by default), `bgm` and `energy` (per BGM_BANK.md; one track per
   clip), one to three `graphics` where a line carries a number or a concrete
   image, and the Thanglish lines with `*punch*` on the attention triggers,
   ` / ` every one to three words, and `at` pointing each phrase at the Tamil
   word it starts on so it appears when it is said. Follow the speaker's words
   in order; never summarise. No hook card unless the first line needs one.

6. **Render**: `caffeinate -i npm run autoclip -- render <id>` (background;
   `caffeinate` because a sleeping Mac stalls Remotion for hours). Writes
   `final/`, named `planned-NN-…` for your own top picks and `extra-NN-…` for
   any added because the user asked for more (`cut --planned N`). Changing
   music or mix re-runs in seconds; changing captions re-renders that clip.

7. **Quality control**: run QUALITY_CONTROL on every clip: pull frame strips,
   check the hook, the triggers, the payoff, the sound, the length. Report
   what you checked and what you could not, then hand over.

## The loop

Ask which clips work and which moments they would have picked instead
(`sentences.json` has every sentence with number and time). When a miss is a
judgement the frameworks should have made, add one rule to the right
framework file or `packages/autoclip/prompts/rubric.md`, re-run `prep` (cached; it only rewrites
the brief), and score again from the fresh brief. When it is a constant (length
limits, dead-air threshold, zoom strength), change it in `packages/autoclip/src/candidates.ts`,
`src/reframe.ts` or `src/motion.ts` and say which. Three misses of one kind are
a rule; one is noise.

## Do not

- Download anything the user has not pasted a URL for.
- Invent dialogue, write a hook the speaker did not say, or cut context that
  changes the meaning.
- Hand-edit `candidates.json`; it is rebuilt from `picks.json` on every `cut`.
- Use music from anywhere but the BGM sheet.
- Hand over captions without saying they are reconstructed and need a Tamil
  speaker's read.
