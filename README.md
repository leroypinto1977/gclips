# gclips

A Claude Code skill that turns a YouTube podcast, or a video file, into
finished 1080×1920 Instagram Reels. It picks the strongest moments, cuts out
dead air, adds English captions and story graphics, and lays music from the
team's BGM bank under the voice. There are no API keys: transcription runs on
your Mac and Claude Code does the judging.

## Install

Needs a Mac with [Homebrew](https://brew.sh), Node 22 or newer
(`brew install node`) and [Claude Code](https://claude.com/claude-code).
Then run this in Terminal:

```bash
npx github:leroypinto1977/gclips install
```

**If the repo is private** (that command fails with a 404 or "exit 128"), use
this line instead. Ask the repo owner to add your GitHub account first, and
sign in to GitHub on your Mac (`brew install gh && gh auth login`):

```bash
git clone https://github.com/leroypinto1977/gclips.git ~/.gclips && node ~/.gclips/bin/gclips.mjs install
```

It checks for the tools it needs (yt-dlp, ffmpeg, whisper-cpp, Python) and
offers to install any that are missing, downloads gclips into `~/.gclips`, and
adds the `/gclips` skill to Claude Code. To update later:
`node ~/.gclips/bin/gclips.mjs install`.

## Use

Open Claude Code in any folder and type one of these, or just ask in plain words
("using gclips, get me 15 viral reels from <link>"):

| Command | What you get |
|---|---|
| `/gclips <youtube-link>` | Five finished reels, start to end |
| `/gclips ~/Movies/episode.mp4` | The same from a video file (landscape 16:9) |
| `/gclips <link> 10` | Ten reels: Claude's own top five are named `planned-…`, the extras `extra-…` |
| `/gclips preview <link or file>` | Each reel opens in the HyperFrames preview, where you can watch it and edit the captions, timings and music |
| `/gclips export` | Renders the previewed reels as you left them |
| `/gclips <link> 10 formats 1,2,3,4,8` | Ten reels, each in page formats 1, 2, 3, 4 and 8: one folder per format (the 57 formats are in `.claude/skills/gclips/FORMATS.md`; 57 is the GOAT ad title-bar layout) |
| `/gclips ask` | A few questions first: how many reels, finished or preview, caption style, length |

Finished reels are saved in `~/gclips/<video>/final/`. The first run downloads
about 2 GB of speech models, so it takes longer than later runs. Captions are
reconstructed from the audio; have a Tamil speaker check them before posting.

Music comes only from the team's BGM Google Sheet (linked in
`packages/autoclip/src/bgm.ts`). To use another sheet with the same columns,
set `AUTOCLIP_BGM_SHEET` to its URL.

## Uninstall

```bash
node ~/.gclips/bin/gclips.mjs uninstall
```

Your reels in `~/gclips` are kept.
