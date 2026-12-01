import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { fmt, prog } from "../lib/anim";

export type BarItem = { name: string; value: number; color?: string; highlight?: boolean };

/**
 * Horizontales Balkendiagramm. Achse beginnt IMMER bei 0 (keine irrefuehrende
 * Skalierung); Gitterlinien zeigen die Skala.
 */
export const HBarChart: React.FC<{
  items: BarItem[];
  max: number;
  start: number;
  width?: number;
  barHeight?: number;
  gap?: number;
  decimals?: number;
  unit?: string;
  ticks?: number[];
  stagger?: number;
  labelWidth?: number;
  valuePrefix?: (v: number) => string;
}> = ({ items, max, start, width = 740, barHeight = 64, gap = 46, decimals = 1, unit = "", ticks, stagger = 10, labelWidth = 0, valuePrefix }) => {
  const frame = useCurrentFrame();
  const chartW = width - labelWidth;
  const height = items.length * (barHeight + gap + 40);
  const gridP = prog(frame, start - 6, 30);
  return (
    <div style={{ position: "relative", width, height }}>
      {(ticks ?? []).map((tk) => (
        <div
          key={tk}
          style={{
            position: "absolute",
            left: labelWidth + (tk / max) * chartW,
            top: 0,
            height: height - 20,
            width: 1,
            background: tk === 0 ? "rgba(245,245,245,0.35)" : COLORS.line,
            opacity: gridP,
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: -34,
              left: -40,
              width: 80,
              textAlign: "center",
              fontFamily: FONTS.body,
              fontSize: 20,
              color: COLORS.grey,
            }}
          >
            {fmt(tk, Number.isInteger(tk) ? 0 : 1)}
            {unit && tk !== 0 ? "" : ""}
          </div>
        </div>
      ))}
      {items.map((it, i) => {
        const p = prog(frame, start + i * stagger, 50, EASE.out);
        const color = it.color ?? (it.highlight ? COLORS.red : COLORS.grey);
        const w = Math.max(0, (it.value / max) * chartW * p);
        const y = i * (barHeight + gap + 40);
        const labelP = prog(frame, start + i * stagger - 4, 20);
        return (
          <div key={it.name} style={{ position: "absolute", top: y, left: 0, width }}>
            <div
              style={{
                fontFamily: FONTS.body,
                fontWeight: it.highlight ? 700 : 600,
                fontSize: 30,
                color: it.highlight ? COLORS.white : "#C9CCD1",
                marginBottom: 10,
                opacity: labelP,
                transform: `translateX(${(1 - labelP) * -20}px)`,
              }}
            >
              {it.name}
            </div>
            <div style={{ position: "relative", height: barHeight, marginLeft: labelWidth }}>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  height: barHeight,
                  width: w,
                  background: `linear-gradient(90deg, ${color}CC, ${color})`,
                  borderRadius: "0 8px 8px 0",
                  boxShadow: it.highlight ? `0 0 40px ${color}55` : undefined,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: w + 18,
                  top: 0,
                  height: barHeight,
                  display: "flex",
                  alignItems: "center",
                  fontFamily: FONTS.display,
                  fontWeight: 800,
                  fontSize: 46,
                  color: it.highlight ? color : COLORS.white,
                  opacity: prog(frame, start + i * stagger + 8, 20),
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {valuePrefix ? valuePrefix(it.value * p) : ""}
                {fmt(it.value * p, decimals)}
                {unit}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Liniendiagramm mit animiertem Zeichnen (strokeDashoffset) */
export const LineChart: React.FC<{
  points: { x: string; y: number }[];
  min: number;
  max: number;
  start: number;
  dur?: number;
  width?: number;
  height?: number;
  color?: string;
  ticks?: number[];
  decimals?: number;
  baseline?: number;
  labelEvery?: number;
}> = ({ points, min, max, start, dur = 80, width = 860, height = 460, color = COLORS.red, ticks = [], decimals = 0, baseline, labelEvery = 1 }) => {
  const frame = useCurrentFrame();
  const padL = 70;
  const padB = 56;
  const W = width - padL - 20;
  const H = height - padB - 20;
  const X = (i: number) => padL + (i / (points.length - 1)) * W;
  const Y = (v: number) => 20 + H - ((v - min) / (max - min)) * H;
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(" ");
  // Laenge approximieren
  let len = 0;
  for (let i = 1; i < points.length; i++) len += Math.hypot(X(i) - X(i - 1), Y(points[i].y) - Y(points[i - 1].y));
  const p = prog(frame, start, dur, EASE.inOut);
  const area = `${d} L${X(points.length - 1)},${Y(min)} L${X(0)},${Y(min)} Z`;
  const headIdx = p * (points.length - 1);
  const i0 = Math.floor(headIdx);
  const i1 = Math.min(points.length - 1, i0 + 1);
  const hx = interpolate(headIdx, [i0, i1 === i0 ? i0 + 1 : i1], [X(i0), X(i1)]);
  const hy = interpolate(headIdx, [i0, i1 === i0 ? i0 + 1 : i1], [Y(points[i0].y), Y(points[i1].y)]);
  const gridP = prog(frame, start - 10, 30);
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`area-${color}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.28} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
        <clipPath id={`reveal-${color}-${start}`}>
          <rect x={0} y={0} width={padL + W * p + 2} height={height} />
        </clipPath>
      </defs>
      {ticks.map((t) => (
        <g key={t} opacity={gridP}>
          <line x1={padL} x2={padL + W} y1={Y(t)} y2={Y(t)} stroke={t === baseline ? "rgba(245,245,245,0.4)" : COLORS.line} strokeDasharray={t === baseline ? "6 8" : undefined} />
          <text x={padL - 16} y={Y(t) + 7} textAnchor="end" fill={COLORS.grey} fontFamily={FONTS.body} fontSize={20}>
            {fmt(t, decimals)}
          </text>
        </g>
      ))}
      {points.map((pt, i) =>
        i % labelEvery === 0 || i === points.length - 1 ? (
          <text key={pt.x} x={X(i)} y={height - 14} textAnchor="middle" fill={COLORS.grey} fontFamily={FONTS.body} fontSize={22} opacity={gridP}>
            {pt.x}
          </text>
        ) : null,
      )}
      <path d={area} fill={`url(#area-${color})`} clipPath={`url(#reveal-${color}-${start})`} />
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} style={{ filter: `drop-shadow(0 0 12px ${color}88)` }} />
      {p > 0.01 && (
        <g>
          <circle cx={hx} cy={hy} r={22} fill={color} opacity={0.18} />
          <circle cx={hx} cy={hy} r={10} fill={color} />
        </g>
      )}
    </svg>
  );
};

/** Geteilter Balken (z. B. Arbeitskosten: Netto vs. Steuern & Abgaben) */
export const SplitBar: React.FC<{
  share: number;
  start: number;
  width?: number;
  height?: number;
  leftLabel: string;
  rightLabel: string;
  leftColor?: string;
  rightColor?: string;
}> = ({ share, start, width = 860, height = 90, leftLabel, rightLabel, leftColor = COLORS.red, rightColor = "#2A2F37" }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, 60, EASE.out);
  const w = width * share * p;
  return (
    <div style={{ width }}>
      <div style={{ position: "relative", width, height, borderRadius: 12, overflow: "hidden", background: rightColor }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: w, background: `linear-gradient(90deg, ${leftColor}BB, ${leftColor})` }} />
        <div style={{ position: "absolute", left: 24, top: 0, height, display: "flex", alignItems: "center", fontFamily: FONTS.display, fontWeight: 800, fontSize: 44, color: COLORS.white, fontVariantNumeric: "tabular-nums" }}>
          {fmt(share * 100 * p, 1)} %
        </div>
        <div style={{ position: "absolute", right: 24, top: 0, height, display: "flex", alignItems: "center", fontFamily: FONTS.display, fontWeight: 700, fontSize: 36, color: "#C9CCD1", opacity: p }}>
          {fmt((1 - share) * 100, 1)} %
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontFamily: FONTS.body, fontSize: 26, fontWeight: 600 }}>
        <span style={{ color: leftColor }}>{leftLabel}</span>
        <span style={{ color: COLORS.grey }}>{rightLabel}</span>
      </div>
    </div>
  );
};

/** Ringdiagramm (z. B. Puenktlichkeit) */
export const Donut: React.FC<{ value: number; start: number; size?: number; color?: string; label?: string; decimals?: number }> = ({
  value,
  start,
  size = 380,
  color = COLORS.red,
  label,
  decimals = 1,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, 70, EASE.out);
  const r = size / 2 - 22;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#22262D" strokeWidth={30} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={30}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - (value / 100) * p)}
          strokeLinecap="butt"
          style={{ filter: `drop-shadow(0 0 14px ${color}77)` }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: size * 0.24, color: COLORS.white, fontVariantNumeric: "tabular-nums", letterSpacing: -3 }}>
          {fmt(value * p, decimals)}
          <span style={{ fontSize: size * 0.12 }}> %</span>
        </div>
        {label && <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 24, color: COLORS.grey, marginTop: 4 }}>{label}</div>}
      </div>
    </div>
  );
};
