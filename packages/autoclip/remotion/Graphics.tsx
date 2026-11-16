import { interpolate, spring } from "remotion";
import { ICON_PATHS } from "../src/look.ts";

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
