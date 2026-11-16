import { interpolate, spring } from "remotion";

/** Icons drawn as single strokes (24×24), so they can draw themselves on. */
const ICON_PATHS: Record<string, string[]> = {
  heart: ["M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.5 12 21 12 21z"],
  clock: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M12 7v5l3 2"],
  coin: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5", "M12 6.5v1.5", "M12 16v1.5"],
  shield: ["M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"],
  trend: ["M3 17l6-6 4 4 8-8", "M15 7h6v6"],
  scale: ["M12 4v16", "M7 20h10", "M5 7h14", "M5 7l-3 6a3 3 0 0 0 6 0z", "M19 7l-3 6a3 3 0 0 0 6 0z"],
  people: ["M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7z", "M2.5 20c.5-3.5 3.3-6 6.5-6s6 2.5 6.5 6", "M16 4.5a3.5 3.5 0 0 1 0 6.5", "M18 14c2 .8 3.3 2.9 3.5 6"],
  warning: ["M12 3l9.5 17h-19z", "M12 10v4.5", "M12 17.5v.5"],
  calendar: ["M4 6h16v14H4z", "M4 10h16", "M8 3v5", "M16 3v5"],
  home: ["M3 11l9-7 9 7", "M5 10v10h14V10", "M10 20v-6h4v6"],
};

export type GraphicProps = { start: number; end: number; label: string } & (
  | { kind: "counter"; to: number; prefix: string; suffix: string }
  | { kind: "icon"; icon: string }
);

const LABEL = { fontFamily: "Montserrat, sans-serif", fontWeight: 700, fontSize: 34, color: "rgba(255,255,255,0.88)", letterSpacing: "0.02em", marginTop: 10 } as const;

/**
 * The few story graphics a clip carries: a number that counts up as it is said,
 * or an icon that draws itself on beside the idea. They rise in, float gently
 * and fade before the next beat, in the space above the picture.
 */
export const Graphics = ({ items, t, fps, y }: { items: GraphicProps[]; t: number; fps: number; y: number }) => (
  <>
    {items.filter((g) => t >= g.start && t < g.end).map((g, i) => {
      const since = t - g.start;
      const enter = spring({ frame: Math.round(since * fps), fps, config: { damping: 13, stiffness: 150 } });
      const leave = interpolate(t, [g.end - 0.35, g.end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const float = Math.sin(since * 1.6) * 4;
      return (
        <div
          key={i}
          style={{
            position: "absolute", left: 0, right: 0, top: y, display: "flex", flexDirection: "column", alignItems: "center",
            transform: `translateY(calc(-50% + ${(1 - enter) * 24 + float}px)) scale(${0.85 + 0.15 * enter})`, opacity: Math.min(enter * 1.5, leave),
          }}
        >
          {g.kind === "counter" ? <Counter g={g} since={since} /> : <Icon name={g.icon} since={since} />}
          {g.label ? <div style={LABEL}>{g.label}</div> : null}
        </div>
      );
    })}
  </>
);

const Counter = ({ g, since }: { g: Extract<GraphicProps, { kind: "counter" }>; since: number }) => {
  const p = Math.min(1, since / 1.2);
  const value = Math.round(g.to * (1 - (1 - p) ** 3));
  return (
    <div style={{ fontFamily: "Montserrat, sans-serif", fontWeight: 900, fontSize: 104, lineHeight: 1, color: "#fff", textShadow: "0 6px 24px rgba(0,0,0,0.5)" }}>
      {g.prefix}{value.toLocaleString("en-US")}{g.suffix}
    </div>
  );
};

const Icon = ({ name, since }: { name: string; since: number }) => {
  const draw = Math.min(1, since / 0.7);
  return (
    <svg width={112} height={112} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.5))" }}>
      {(ICON_PATHS[name] ?? ICON_PATHS.heart).map((d, i) => (
        <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
      ))}
    </svg>
  );
};
