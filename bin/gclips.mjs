#!/usr/bin/env node
// gclips installer: `npx github:leroypinto1977/gclips install`, or for a private repo
// `git clone https://github.com/leroypinto1977/gclips.git ~/.gclips && node ~/.gclips/bin/gclips.mjs install`. Sets up the tools,
// the code in ~/.gclips and the /gclips skill for Claude Code. Re-run to update.
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { homedir, platform } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";

const REPO = process.env.GCLIPS_REPO ?? "https://github.com/leroypinto1977/gclips.git";
const DIR = process.env.GCLIPS_HOME ?? join(homedir(), ".gclips");
const SKILL = join(homedir(), ".claude", "skills", "gclips");
const WORK = join(homedir(), "gclips");
const args = process.argv.slice(2);
const yes = args.includes("--yes") || args.includes("-y") || !process.stdin.isTTY;
const cmd = args.find((a) => !a.startsWith("-")) ?? "help";

const step = (s) => console.log(`\x1b[1m==> ${s}\x1b[0m`);
const die = (s) => {
  console.error(`\x1b[31mgclips: ${s}\x1b[0m`);
  process.exit(1);
};
const has = (bin) => spawnSync("sh", ["-c", `command -v ${bin}`], { stdio: "ignore" }).status === 0;
const sh = (bin, argv, opts = {}) => {
  if (spawnSync(bin, argv, { stdio: "inherit", ...opts }).status !== 0) die(`\`${bin} ${argv.join(" ")}\` failed`);
};
const linked = (p) => {
  try {
    return lstatSync(p);
  } catch {
    return null;
  }
};
async function confirm(question) {
  if (yes) return true;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`${question} [Y/n] `);
  rl.close();
  return !/^n/i.test(answer.trim());
}

async function install() {
  if (platform() !== "darwin") die("gclips runs on macOS only.");
  if (Number(process.versions.node.split(".")[0]) < 22) die(`Node 22 or newer is needed (you have ${process.version}). Run: brew install node`);
  if (!has("brew")) die("Homebrew is needed first. Install it from https://brew.sh and run this again.");

  step("Checking tools");
  const tools = { git: "git", "yt-dlp": "yt-dlp", ffmpeg: "ffmpeg", "whisper-cli": "whisper-cpp", python3: "python" };
  const missing = Object.entries(tools).filter(([bin]) => !has(bin)).map(([, formula]) => formula);
  if (missing.length) {
    if (!(await confirm(`gclips needs ${missing.join(", ")}. Install with Homebrew?`))) die("those tools are needed; install them and run this again.");
    sh("brew", ["install", ...missing]);
  }

  if (existsSync(join(DIR, ".git"))) {
    step(`Updating gclips in ${DIR}`);
    sh("git", ["-C", DIR, "pull", "--ff-only", "--quiet"]);
  } else {
    if (existsSync(DIR)) die(`${DIR} exists and is not a gclips install. Move it away and run this again.`);
    step(`Downloading gclips into ${DIR}`);
    sh("git", ["clone", "--depth", "1", "--quiet", REPO, DIR]);
  }

  step("Installing packages (a minute or two)");
  sh("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: DIR });

  step("Adding the /gclips skill to Claude Code");
  mkdirSync(dirname(SKILL), { recursive: true });
  const existing = linked(SKILL);
  if (existing && !existing.isSymbolicLink()) die(`${SKILL} already exists and is not from gclips. Move it away and run this again.`);
  if (existing) rmSync(SKILL);
  symlinkSync(join(DIR, ".claude", "skills", "gclips"), SKILL);
  mkdirSync(WORK, { recursive: true });

  console.log(`
gclips is installed.

  Open Claude Code (start a new session if one is open) and type:

    /gclips <youtube-link or video file>            finished reels, start to end
    /gclips <link> 10                               more than five reels
    /gclips preview <youtube-link or video file>    check and edit in HyperFrames first
    /gclips export                                  render the previewed reels
    /gclips ask                                     answer a few questions first

  Reels are saved in ~/gclips/<video>/final/.
  The first run downloads about 2 GB of speech models; later runs are faster.
  To update: node ~/.gclips/bin/gclips.mjs install
`);
}

async function uninstall() {
  if (!(await confirm(`Remove the /gclips skill and ${DIR}? Your reels in ${WORK} are kept.`))) return;
  if (linked(SKILL)?.isSymbolicLink()) rmSync(SKILL);
  rmSync(DIR, { recursive: true, force: true });
  const cache = join(homedir(), ".cache", "autoclip");
  if (existsSync(cache) && (await confirm(`Also delete the downloaded models in ${cache} (about 2 GB)?`))) rmSync(cache, { recursive: true, force: true });
  console.log("gclips is uninstalled.");
}

if (cmd === "install" || cmd === "update") await install();
else if (cmd === "uninstall") await uninstall();
else
  console.log(`usage: node ~/.gclips/bin/gclips.mjs <command>

  install     set up gclips and the /gclips skill for Claude Code (also updates)
  uninstall   remove them (your reels are kept)

  --yes       answer yes to every question`);
