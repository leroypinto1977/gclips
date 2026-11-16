import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { Source, Word } from "./types.ts";
import { cached, fetchOnce, run } from "./shared.ts";

/** Multilingual, quantised: ~570 MB, fast on Apple Silicon, handles Hindi/English mixes. */
const MODEL_NAME = "ggml-large-v3-turbo-q5_0.bin";
const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_NAME}`;

async function model(log: (line: string) => void): Promise<string> {
  const override = process.env.AUTOCLIP_WHISPER_MODEL;
  if (override) return override;
  return fetchOnce(MODEL_URL, join(homedir(), ".cache", "autoclip", MODEL_NAME), log, "Whisper model (~570 MB)");
}

type WhisperJson = { transcription: { offsets: { from: number; to: number }; text: string }[] };

/**
 * Word-level transcript from whisper.cpp running locally. No key, no upload.
 * `--max-len 1 --split-on-word` makes each segment one word with its own timing.
 * ponytail: no diarization (every word is speaker 0); add a diarizer if multi-speaker picks suffer.
 */
export async function transcribe(source: Source, opts: { language?: string; log?: (line: string) => void } = {}): Promise<Word[]> {
  const log = opts.log ?? (() => {});
  const dir = dirname(source.audioFile);
  return cached(join(dir, "words.json"), async () => {
    const out = join(dir, "whisper");
    await run("whisper-cli", [
      "-m", await model(log), "-f", source.audioFile,
      "-l", opts.language ?? "auto", "-ml", "1", "-sow", "-oj", "-of", out, "-np",
      // No carried-over text context: without this, long or code-mixed audio falls
      // into loops where one sentence repeats for minutes.
      "-mc", "0",
    ]);
    const body = JSON.parse(await readFile(`${out}.json`, "utf8")) as WhisperJson;
    const words = body.transcription
      .map((t) => ({ w: t.text.trim(), start: t.offsets.from / 1000, end: t.offsets.to / 1000, speaker: 0 }))
      .filter((w) => w.w && !/^\[.*\]$/.test(w.w));
    if (words.length === 0) throw new Error("Whisper returned no words. Is there speech in the audio?");
    return words;
  });
}
