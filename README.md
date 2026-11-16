# gclips

A Claude Code skill that turns a YouTube podcast into finished 1080×1920
Instagram Reels. It picks the strongest moments, cuts out dead air, adds
Thanglish captions and story graphics, and lays music from the team's BGM bank
under the voice. There are no API keys: transcription runs on your Mac and
Claude Code does the judging.

## Install

Needs a Mac with [Homebrew](https://brew.sh) and [Claude Code](https://claude.com/claude-code).
Paste this into Terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/leroypinto1977/gclips/main/install.sh | bash
```

It installs the tools (Node, yt-dlp, ffmpeg, whisper-cpp, Python), downloads
gclips into `~/.gclips`, and adds the `/gclips` skill to Claude Code. Run the
same command again to update.

## Use

Open Claude Code in any folder and type:

```
/gclips https://www.youtube.com/watch?v=VIDEO_ID
```

That makes five reels. For more, add a number: `/gclips <link> 10`.
Claude's own five picks are named `planned-…` and the extras `extra-…`.

Finished reels are saved in `~/gclips/<video-id>/final/`. The first run
downloads about 2 GB of speech models, so it takes longer than later runs.
Captions are reconstructed from the audio; have a Tamil speaker check them
before posting.

## Uninstall

```bash
rm -rf ~/.gclips ~/.claude/skills/gclips ~/.cache/autoclip
```

Your reels in `~/gclips` are kept.
