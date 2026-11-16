import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Source } from "./types.ts";
import { cached, exists, run } from "./shared.ts";

/**
 * Pull the source video with yt-dlp and split out a 16 kHz mono wav for the
 * transcriber. Everything lands in `<workDir>/<videoId>/`, keyed by the YouTube
 * id so the same source is never downloaded twice.
 */
export async function ingest(url: string, workDir: string): Promise<Source> {
  const [id, title, duration] = (
    await run("yt-dlp", ["--no-playlist", "--print", "%(id)s\n%(title)s\n%(duration)s", url])
  )
    .trim()
    .split("\n");
  const dir = join(workDir, id);
  await mkdir(dir, { recursive: true });

  return cached(join(dir, "source.json"), async () => {
    const videoFile = join(dir, "source.mp4");
    const audioFile = join(dir, "audio.wav");
    if (!(await exists(videoFile))) {
      await run("yt-dlp", [
        "--no-playlist",
        "-f", "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/b",
        "--merge-output-format", "mp4",
        "-o", videoFile,
        url,
      ]);
    }
    if (!(await exists(audioFile))) {
      await run("ffmpeg", ["-y", "-i", videoFile, "-vn", "-ac", "1", "-ar", "16000", audioFile]);
    }
    return { id, url, title, durationSeconds: Number(duration), videoFile, audioFile };
  });
}

const HIRES = "bv*[height<=2160][vcodec^=av01]/bv*[height<=2160]";

/**
 * The video stream alone at up to 2160p. A 9:16 crop of 1080p is 608 px wide and
 * looks soft once scaled to 1080×1920; a crop of 2160p scales down instead.
 * Falls back to the 1080p source when YouTube has nothing bigger.
 * ponytail: pulls the whole video (~1.4 GB for an hour of AV1); fetch only the
 * scored windows if storage or bandwidth starts to matter.
 */
export async function hires(source: Source, log: (line: string) => void): Promise<string> {
  const file = join(dirname(source.videoFile), "hires.mp4");
  if (await exists(file)) return file;
  const height = Number((await run("yt-dlp", ["--no-playlist", "-f", HIRES, "--print", "%(height)s", source.url])).trim());
  if (!(height > 1080)) return source.videoFile;
  log(`downloading the ${height}p video once for sharp 9:16 crops`);
  await run("yt-dlp", ["--no-playlist", "-f", HIRES, "--remux-video", "mp4", "-o", file, source.url]);
  return file;
}
