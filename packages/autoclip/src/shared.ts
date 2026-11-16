import { execFile } from "node:child_process";
import { createWriteStream } from "node:fs";
import { promisify } from "node:util";
import { readFile, writeFile, access, mkdir, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const execFileP = promisify(execFile);

/** Run a binary with args; throw with stderr on failure. */
export async function run(bin: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileP(bin, args, { maxBuffer: 64 * 1024 * 1024 });
    return stdout;
  } catch (err) {
    const e = err as { stderr?: string; message: string };
    throw new Error(`${bin} failed: ${e.stderr?.trim() || e.message}`);
  }
}

export async function exists(path: string): Promise<boolean> {
  return access(path).then(() => true, () => false);
}

export async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, JSON.stringify(value, null, 2) + "\n");
}

/** Run `make` unless `path` already exists; return what `path` holds. Every stage is cached this way. */
export async function cached<T>(path: string, make: () => Promise<T>): Promise<T> {
  if (await exists(path)) return readJson<T>(path);
  const value = await make();
  await writeJson(path, value);
  return value;
}

export const fmt = (s: number): string =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Download `url` to `path` unless it is already there. Used for the models in ~/.cache/autoclip. */
export async function fetchOnce(url: string, path: string, log: (line: string) => void, label: string): Promise<string> {
  if (await exists(path)) return path;
  log(`downloading ${label} once to ${path}`);
  await mkdir(dirname(path), { recursive: true });
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${label} download failed: ${res.status}`);
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(`${path}.part`));
  await rename(`${path}.part`, path);
  return path;
}
