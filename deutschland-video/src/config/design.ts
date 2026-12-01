import { Easing } from "remotion";

/** Zentrale Designkonfiguration – Farben, Typografie, Layout, Bewegung. */
export const COLORS = {
  bg: "#0B0D10",
  bgSoft: "#12151A",
  panel: "rgba(255,255,255,0.035)",
  line: "rgba(245,245,245,0.10)",
  white: "#F5F5F5",
  red: "#FF3B30",
  grey: "#8A8F98",
  green: "#34C759",
  gold: "#D4AF37",
  goldSoft: "#8C7424",
} as const;

export type Tone = "r" | "g" | "y" | "w" | null;
export const toneColor = (t: Tone | undefined): string =>
  t === "r" ? COLORS.red : t === "g" ? COLORS.green : t === "y" ? COLORS.gold : COLORS.white;

export const FONTS = {
  display: "'Inter Tight', 'Inter', 'Helvetica Neue', Arial, sans-serif",
  body: "'Inter', 'Helvetica Neue', Arial, sans-serif",
} as const;

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 60,
} as const;

/**
 * Sichere Zonen fuer TikTok / Reels / Shorts (Bedienelemente):
 * oben ~210 px, unten ~400 px, rechts ~150 px frei halten.
 */
export const SAFE = {
  top: 220,
  left: 70,
  right: 150,
  contentRight: 1080 - 150,
  visualTop: 470,
  visualBottom: 1250,
  sourceY: 1268,
  subtitleTop: 1360,
  subtitleBottom: 1540,
} as const;

/** Uebergaenge zwischen Szenen (Frames) */
export const TRANSITION = 18;

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  soft: Easing.bezier(0.33, 1, 0.68, 1),
} as const;

export const SPRING = {
  snappy: { damping: 18, stiffness: 180, mass: 0.8 },
  smooth: { damping: 26, stiffness: 90, mass: 1 },
  pop: { damping: 12, stiffness: 220, mass: 0.7 },
} as const;
