#!/usr/bin/env bash
# gclips installer: sets up the tools, the code in ~/.gclips, and the /gclips
# skill for Claude Code. Safe to re-run; it updates an existing install.
#   curl -fsSL https://raw.githubusercontent.com/leroypinto1977/gclips/main/install.sh | bash
set -euo pipefail

REPO="${GCLIPS_REPO:-https://github.com/leroypinto1977/gclips.git}"
DIR="${GCLIPS_HOME:-$HOME/.gclips}"
SKILLS="$HOME/.claude/skills"

say() { printf '\033[1m==> %s\033[0m\n' "$1"; }
die() { printf '\033[31mgclips: %s\033[0m\n' "$1" >&2; exit 1; }

[ "$(uname)" = Darwin ] || die "gclips runs on macOS only."
command -v brew >/dev/null || die "Homebrew is needed first. Install it from https://brew.sh and run this again."

say "Checking tools"
missing=()
for pair in git:git node:node yt-dlp:yt-dlp ffmpeg:ffmpeg whisper-cli:whisper-cpp python3:python; do
  command -v "${pair%%:*}" >/dev/null || missing+=("${pair#*:}")
done
if [ ${#missing[@]} -gt 0 ]; then
  say "Installing ${missing[*]} with Homebrew"
  brew install "${missing[@]}"
fi
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || die "Node 22 or newer is needed (you have $(node -v)). Run: brew upgrade node"

if [ -d "$DIR/.git" ]; then
  say "Updating gclips in $DIR"
  git -C "$DIR" pull --ff-only --quiet
else
  [ -e "$DIR" ] && die "$DIR exists and is not a gclips install. Move it away and run this again."
  say "Downloading gclips into $DIR"
  git clone --depth 1 --quiet "$REPO" "$DIR"
fi

say "Installing packages (a minute or two)"
(cd "$DIR" && npm install --no-audit --no-fund --loglevel=error)

say "Adding the /gclips skill to Claude Code"
mkdir -p "$SKILLS"
if [ -e "$SKILLS/gclips" ] && [ ! -L "$SKILLS/gclips" ]; then
  die "$SKILLS/gclips already exists and is not from this installer. Move it away and run this again."
fi
ln -sfn "$DIR/.claude/skills/gclips" "$SKILLS/gclips"
mkdir -p "$HOME/gclips"

cat <<EOF

gclips is installed.

  1. Open Claude Code (start a new session if one is already open).
  2. Type:  /gclips <youtube-link>
     Add a number after the link for more than five reels.

Finished reels are saved in ~/gclips/<video-id>/final/.
The first run downloads about 2 GB of speech models; later runs are faster.
To update gclips, run the same install command again.
EOF
