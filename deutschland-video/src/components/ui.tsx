import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS, SAFE } from "../config/design";
import { fmt, prog, springAt } from "../lib/anim";
import sources from "../data/sources.json";

type SourceId = keyof typeof sources;

/** Kapitel-Label oben links, z. B. „02 — STAGNATION" */
export const SceneLabel: React.FC<{ index: number; label: string; delay?: number; color?: string }> = ({
  index,
  label,
  delay = 4,
  color = COLORS.grey,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, 24);
  const line = prog(frame, delay + 4, 30);
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top,
        left: SAFE.left,
        display: "flex",
        alignItems: "center",
        gap: 18,
        opacity: p,
        transform: `translateX(${(1 - p) * -30}px)`,
        fontFamily: FONTS.body,
        fontWeight: 600,
        fontSize: 26,
        letterSpacing: 5,
        color,
      }}
    >
      <span style={{ color: COLORS.white, fontVariantNumeric: "tabular-nums" }}>{String(index).padStart(2, "0")}</span>
      <span style={{ width: 60 * line, height: 2, background: color, display: "inline-block" }} />
      <span>{label.toUpperCase()}</span>
    </div>
  );
};

export type HeadlineWord = { text: string; color?: string };

/** Kinetische Typografie: Wort-fuer-Wort Maskenreveal von unten */
export const Headline: React.FC<{
  words: (string | HeadlineWord)[];
  start?: number;
  stagger?: number;
  size?: number;
  top?: number;
  left?: number;
  width?: number;
  align?: "left" | "center";
  weight?: number;
  lineHeight?: number;
  exitAt?: number;
  tracking?: number;
}> = ({
  words,
  start = 0,
  stagger = 4,
  size = 86,
  top = 300,
  left = SAFE.left,
  width = SAFE.contentRight - SAFE.left,
  align = "left",
  weight = 800,
  lineHeight = 1.02,
  exitAt,
  tracking = -2,
}) => {
  const frame = useCurrentFrame();
  const exit = exitAt !== undefined ? prog(frame, exitAt, 16, EASE.in) : 0;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        width,
        textAlign: align,
        fontFamily: FONTS.display,
        fontWeight: weight,
        fontSize: size,
        lineHeight,
        letterSpacing: tracking,
        color: COLORS.white,
        opacity: 1 - exit,
        transform: `translateY(${-exit * 40}px)`,
        filter: exit > 0 ? `blur(${exit * 8}px)` : undefined,
      }}
    >
      {words.map((w, i) => {
        const word = typeof w === "string" ? { text: w } : w;
        const p = prog(frame, start + i * stagger, 26, EASE.out);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              overflow: "hidden",
              verticalAlign: "top",
              paddingBottom: size * 0.08,
              marginRight: size * 0.24,
            }}
          >
            <span
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - p) * 105}%)`,
                color: word.color ?? COLORS.white,
                filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined,
              }}
            >
              {word.text}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Quellenangabe – klein, aber lesbar */
export const SourceTag: React.FC<{
  ids: SourceId[];
  extra?: string;
  start?: number;
  end?: number;
  y?: number;
}> = ({ ids, extra, start = 0, end, y = SAFE.sourceY }) => {
  const frame = useCurrentFrame();
  const inP = prog(frame, start, 18);
  const outP = end !== undefined ? prog(frame, end, 12, EASE.inOut) : 0;
  const text = ids.map((id) => sources[id].short).join(" · ");
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: SAFE.left,
        width: SAFE.contentRight - SAFE.left,
        fontFamily: FONTS.body,
        fontSize: 22,
        fontWeight: 500,
        color: COLORS.grey,
        opacity: inP * (1 - outP) * 0.95,
        letterSpacing: 0.3,
        display: "flex",
        gap: 10,
        alignItems: "center",
      }}
    >
      <span
        style={{
          border: `1px solid ${COLORS.grey}`,
          borderRadius: 4,
          padding: "1px 7px",
          fontSize: 17,
          fontWeight: 700,
          letterSpacing: 1.5,
        }}
      >
        QUELLE
      </span>
      <span>
        {text}
        {extra ? ` · ${extra}` : ""}
      </span>
    </div>
  );
};

/** Animierter Zahlenwert (zaehlt hoch/runter) */
export const Counter: React.FC<{
  from?: number;
  to: number;
  start: number;
  dur?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  sign?: boolean;
  size?: number;
  color?: string;
  weight?: number;
  style?: React.CSSProperties;
}> = ({ from = 0, to, start, dur = 50, decimals = 0, prefix = "", suffix = "", sign, size = 200, color = COLORS.white, weight = 800, style }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, dur, EASE.out);
  const s = springAt(frame, start, "pop");
  const value = interpolate(p, [0, 1], [from, to]);
  return (
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: weight,
        fontSize: size,
        color,
        letterSpacing: -size * 0.035,
        fontVariantNumeric: "tabular-nums",
        lineHeight: 1,
        opacity: Math.min(1, s * 1.4),
        transform: `scale(${0.85 + 0.15 * s})`,
        transformOrigin: "left center",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {prefix}
      {fmt(value, decimals, { sign })}
      {suffix}
    </div>
  );
};

/** Kleine Beschriftung / Kicker */
export const Kicker: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color = COLORS.grey,
  size = 30,
  style,
}) => (
  <div
    style={{
      fontFamily: FONTS.body,
      fontWeight: 600,
      fontSize: size,
      color,
      letterSpacing: 0.2,
      lineHeight: 1.25,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Einblende-Container mit Maskenwischer + leichtem Auftrieb */
export const Reveal: React.FC<{
  start: number;
  end?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  from?: "bottom" | "left" | "right" | "scale";
  dur?: number;
}> = ({ start, end, children, style, from = "bottom", dur = 26 }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, dur, EASE.out);
  const o = end !== undefined ? prog(frame, end, 16, EASE.inOut) : 0;
  if (frame < start - 1 || (end !== undefined && frame > end + 18)) return null;
  const t =
    from === "bottom"
      ? `translateY(${(1 - p) * 60 - o * 30}px)`
      : from === "left"
        ? `translateX(${(1 - p) * -80}px)`
        : from === "right"
          ? `translateX(${(1 - p) * 80}px)`
          : `scale(${0.9 + 0.1 * p})`;
  const clip = p > 0.995 ? undefined : from === "left" ? `inset(0 ${(1 - p) * 100}% 0 0)` : from === "right" ? `inset(0 0 0 ${(1 - p) * 100}%)` : undefined;
  return (
    <div
      style={{
        position: "absolute",
        opacity: p * (1 - o),
        transform: t,
        clipPath: clip,
        filter: (1 - p) * 10 + o * 10 > 0.3 ? `blur(${(1 - p) * 10 + o * 10}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Hauchduenner Rahmen-Panel im Glas-Look */
export const Panel: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      background: "linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.015))",
      border: `1px solid ${COLORS.line}`,
      borderRadius: 22,
      padding: 36,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Kraftvolles Einzelwort: Zoom-Slam mit Unschaerfe und kurzem Nachbeben */
export const Slam: React.FC<{
  text: string;
  at: number;
  size?: number;
  color?: string;
  top?: number;
  out?: number;
  align?: "left" | "center";
  shake?: number;
  tracking?: number;
  weight?: number;
}> = ({ text, at, size = 150, color = COLORS.white, top = 700, out, align = "center", shake = 1, tracking, weight = 900 }) => {
  const frame = useCurrentFrame();
  if (frame < at - 1) return null;
  const s = springAt(frame, at, "pop");
  const o = out !== undefined ? prog(frame, out, 12, EASE.in) : 0;
  if (o >= 1) return null;
  const k = Math.max(0, 1 - (frame - at) / 18);
  const sx = Math.sin(frame * 2.7) * 14 * k * shake;
  const sy = Math.cos(frame * 3.1) * 9 * k * shake;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: SAFE.left,
        width: SAFE.contentRight - SAFE.left,
        textAlign: align,
        fontFamily: FONTS.display,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 0.98,
        letterSpacing: tracking ?? -size * 0.035,
        color,
        opacity: Math.min(1, s * 1.6) * (1 - o),
        transform: `translate(${sx}px, ${sy - o * 40}px) scale(${1.45 - 0.45 * s + o * 0.08})`,
        filter: (1 - s) * 14 + o * 12 > 0.5 ? `blur(${(1 - s) * 14 + o * 12}px)` : undefined,
        textShadow: color !== COLORS.white ? `0 0 50px ${color}55` : undefined,
      }}
    >
      {text}
    </div>
  );
};
