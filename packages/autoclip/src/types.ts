/** One spoken word with its timing. The shape every stage after transcription reads. */
export type Word = {
  w: string;
  start: number;
  end: number;
  speaker: number;
};

/** A run of words ending on punctuation or a pause. The unit the scorer picks ranges of. */
export type Sentence = {
  i: number;
  text: string;
  start: number;
  end: number;
  speaker: number;
};

/** The five GOAT dimensions, 0–10 each (see the skill's CLIPPING_FRAMEWORK). */
export type Scores = { hook: number; retention: number; value: number; emotion: number; clarity: number };

/** A scored moment, with everything the later stages need to render it. */
export type Candidate = {
  rank: number;
  in: number;
  out: number;
  durationSeconds: number;
  scores: Scores;
  total: number;
  title: string;
  hookType: string;
  hookLine: string;
  takeaway: string;
  emphasis: string[];
  /** Source-time stretches inside [in, out] to leave out: the sentences the pick dropped. */
  skip: [number, number][];
  mood: string;
  why: string;
  text: string;
  cutFile?: string;
  segments?: Segment[];
  /** "planned": one of Claude's own top picks. "extra": picked further down because the user asked for more. Final files are named by it. */
  origin?: "planned" | "extra";
};

/** How one camera shot is held: on its faces centred at `x` (fraction of width), or whole because the faces spread too wide. `y` is how far down the frame the faces reach; `main` marks a shot held on the main speaker. */
export type Layout = { kind: "crop"; x: number; y?: number; main?: boolean } | { kind: "fit"; y?: number };

/** A stretch between camera changes, in seconds from the start of the clip. */
export type Shot = { start: number; end: number } & Layout;

/**
 * One piece of the edit. `start`/`end` are reel time; `src` is where it begins
 * in the clip's source window (seconds after the clip's `in`). `shot` numbers
 * the camera shot; `step` alternates 0/1 across jump cuts within one shot.
 */
export type Segment = { start: number; end: number; src: number; shot: number; step: 0 | 1 } & Layout;

export type Source = {
  id: string;
  url: string;
  title: string;
  durationSeconds: number;
  videoFile: string;
  audioFile: string;
};
