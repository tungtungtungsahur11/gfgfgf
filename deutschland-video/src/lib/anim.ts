import { interpolate, spring } from "remotion";
import { EASE, SPRING, VIDEO } from "../config/design";

type EaseFn = (t: number) => number;

/** 0→1 zwischen start und start+dur (Frames), mit Easing */
export const prog = (frame: number, start: number, dur: number, ease: EaseFn = EASE.out) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

/** Ein- und Ausblenden in einem Fenster */
export const window = (frame: number, inStart: number, outStart: number, fadeIn = 14, fadeOut = 14) =>
  Math.min(prog(frame, inStart, fadeIn), 1 - prog(frame, outStart, fadeOut, EASE.inOut));

export const springAt = (frame: number, start: number, config: keyof typeof SPRING = "snappy") =>
  spring({ frame: frame - start, fps: VIDEO.fps, config: SPRING[config] });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deutsche Zahlenformatierung ohne Intl-Abhaengigkeit */
export const fmt = (value: number, decimals = 0, opts: { sign?: boolean } = {}) => {
  const neg = value < 0;
  const abs = Math.abs(value);
  const fixed = abs.toFixed(decimals);
  const [intPart, dec] = fixed.split(".");
  const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const s = dec ? `${withSep},${dec}` : withSep;
  if (neg) return `−${s}`;
  if (opts.sign && value > 0) return `+${s}`;
  return s;
};

/** Deterministischer Pseudo-Zufall (Remotion rendert parallel) */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
