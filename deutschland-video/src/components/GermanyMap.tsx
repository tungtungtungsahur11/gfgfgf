import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, rand } from "../lib/anim";
import geo from "../data/germany.json";

export type City = { name: string; x: number; y: number; type: string };
export const CITIES = geo.cities as City[];

/**
 * Pseudo-3D-Deutschlandkarte: perspektivisch gekippt, mit extrudierter Kante
 * (gestapelte Ebenen) und Glow. "glow" (0..1) steuert das goldene Leuchten,
 * "dim" (0..1) laesst das Licht erloeschen.
 */
export const GermanyMap: React.FC<{
  width?: number;
  glow?: number;
  dim?: number;
  tilt?: number;
  rotate?: number;
  showNeighbours?: number;
  cityState?: (c: City, i: number) => { on: number; color: string; scale?: number } | null;
  overlay?: React.ReactNode;
  depth?: number;
  outlineOnly?: boolean;
}> = ({ width = 820, glow = 1, dim = 0, tilt = 32, rotate = -6, showNeighbours = 0, cityState, overlay, depth = 16, outlineOnly }) => {
  const scale = width / geo.width;
  const h = geo.height * scale;
  const topColor = interpolateColors(dim, [0, 1], [COLORS.gold, "#23272E"]);
  const edgeColor = interpolateColors(dim, [0, 1], [COLORS.goldSoft, "#15181D"]);
  const strokeColor = interpolateColors(dim, [0, 1], ["#F3D77A", "#4A505A"]);
  const layers = Array.from({ length: depth });
  return (
    <div style={{ width, height: h, perspective: 1800, position: "relative" }}>
      <div
        style={{
          width,
          height: h,
          transform: `rotateX(${tilt}deg) rotateZ(${rotate}deg)`,
          transformStyle: "preserve-3d",
          position: "relative",
        }}
      >
        <svg width={width} height={h} viewBox={`0 0 ${geo.width} ${geo.height}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <radialGradient id="mapTop" cx="45%" cy="40%" r="75%">
              <stop offset="0" stopColor={topColor} stopOpacity={outlineOnly ? 0 : 0.95} />
              <stop offset="1" stopColor={edgeColor} stopOpacity={outlineOnly ? 0 : 0.9} />
            </radialGradient>
            <filter id="mapGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation={28} />
            </filter>
            <pattern id="mapGrid" width={18} height={18} patternUnits="userSpaceOnUse">
              <circle cx={2} cy={2} r={1.6} fill="rgba(0,0,0,0.22)" />
            </pattern>
          </defs>
          {showNeighbours > 0 &&
            geo.neighbours.map((d, i) => (
              <path key={i} d={d} fill="rgba(245,245,245,0.035)" stroke="rgba(245,245,245,0.16)" strokeWidth={1.2} opacity={showNeighbours} />
            ))}
          {/* Glow */}
          <path d={geo.germany} fill={COLORS.gold} filter="url(#mapGlow)" opacity={glow * (1 - dim) * 0.75} />
          {/* Extrusion */}
          {!outlineOnly &&
            layers.map((_, i) => (
              <path key={i} d={geo.germany} transform={`translate(0 ${(depth - i) * 2.2})`} fill={interpolateColors(i / depth, [0, 1], ["#07080A", edgeColor])} />
            ))}
          {/* Oberflaeche */}
          <path d={geo.germany} fill="url(#mapTop)" stroke={strokeColor} strokeWidth={2.2} strokeLinejoin="round" />
          {!outlineOnly && <path d={geo.germany} fill="url(#mapGrid)" opacity={0.6} />}
          {cityState &&
            CITIES.map((c, i) => {
              const s = cityState(c, i);
              if (!s || s.on <= 0.001) return null;
              const sc = s.scale ?? 1;
              return (
                <g key={c.name} opacity={s.on} transform={`translate(${c.x} ${c.y}) scale(${sc})`}>
                  <circle r={26} fill={s.color} opacity={0.22} />
                  <circle r={10} fill={s.color} />
                  <circle r={4} fill="#fff" opacity={0.85} />
                </g>
              );
            })}
          {overlay}
        </svg>
      </div>
    </div>
  );
};

/** Fallende rote Wirtschaftskurve (stilisiert, ohne Datenbehauptung) */
export const DeclineCurve: React.FC<{ start: number; dur?: number; width: number; height: number; stopAt?: number; color?: string }> = ({
  start,
  dur = 150,
  width,
  height,
  stopAt,
  color = COLORS.red,
}) => {
  const frame = useCurrentFrame();
  const n = 48;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const trend = 0.18 + 0.62 * Math.pow(t, 1.35);
    const wobble = (rand(i * 3.1) - 0.5) * 0.09 * (0.4 + t);
    return [t * width, (trend + wobble) * height] as const;
  });
  let p = prog(frame, start, dur, EASE.inOut);
  if (stopAt !== undefined) p = Math.min(p, stopAt);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  let len = 0;
  for (let i = 1; i < n; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const head = Math.min(n - 1, Math.floor(p * (n - 1)));
  return (
    <svg width={width} height={height} style={{ position: "absolute", overflow: "visible" }}>
      <path d={d} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} style={{ filter: `drop-shadow(0 0 16px ${color})` }} />
      {p > 0.02 && (
        <g transform={`translate(${pts[head][0]} ${pts[head][1]})`}>
          <circle r={26} fill={color} opacity={0.2 + 0.1 * Math.sin(frame / 5)} />
          <circle r={11} fill={color} />
        </g>
      )}
    </svg>
  );
};

/** Kleines Staedte-Label (fuer Karten-Szenen) */
export const CityLabel: React.FC<{ x: number; y: number; text: string; opacity: number }> = ({ x, y, text, opacity }) => (
  <text x={x + 18} y={y + 8} fill={COLORS.white} opacity={opacity} fontFamily={FONTS.body} fontWeight={600} fontSize={26}>
    {text}
  </text>
);

export const useMapIntro = (start: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [start, start + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.out });
};
