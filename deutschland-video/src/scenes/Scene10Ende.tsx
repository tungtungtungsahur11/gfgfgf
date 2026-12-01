import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, springAt } from "../lib/anim";
import { cue } from "../lib/timeline";

const ID = "ende";

/** Buchstabe-fuer-Buchstabe Einblendung mit Unschaerfe */
const SlowType: React.FC<{ text: string; start: number; perChar?: number; color?: string; size: number; weight?: number; colorMap?: (word: string) => string | undefined }> = ({
  text,
  start,
  perChar = 1.6,
  color = COLORS.white,
  size,
  weight = 900,
  colorMap,
}) => {
  const frame = useCurrentFrame();
  let idx = 0;
  return (
    <div style={{ fontFamily: FONTS.display, fontWeight: weight, fontSize: size, lineHeight: 1.02, letterSpacing: -size * 0.03, textAlign: "center", color }}>
      {text.split(" ").map((word, wi) => (
        <span key={wi} style={{ display: "inline-block", marginRight: size * 0.25, color: colorMap?.(word) }}>
          {word.split("").map((ch, ci) => {
            const p = prog(frame, start + idx++ * perChar, 22, EASE.out);
            return (
              <span key={ci} style={{ display: "inline-block", opacity: p, filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined, transform: `translateY(${(1 - p) * 14}px)` }}>
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
};

export const Scene10Ende: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const black = prog(frame, 0, 30);
  const second = cue(ID, "Sondern") - 4;
  const ask = cue(ID, "Wie") - 6;
  const firstOut = prog(frame, ask - 12, 18, EASE.in);
  const askS = springAt(frame, ask, "smooth");
  const endFade = prog(frame, duration - 40, 40, EASE.inOut);
  return (
    <AbsoluteFill style={{ background: `rgba(0,0,0,${black})` }}>
      <AbsoluteFill style={{ opacity: 1 - endFade * 0.6 }}>
        {/* Statement */}
        <div style={{ position: "absolute", left: 70, width: 940, top: 460, opacity: 1 - firstOut, transform: `translateY(${-firstOut * 40}px)` }}>
          <SlowType text="DEUTSCHLAND STEHT AN EINEM WENDEPUNKT." start={16} perChar={2.2} size={104} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 70,
            width: 940,
            top: 930,
            opacity: (1 - firstOut) * prog(frame, second, 10),
          }}
        >
          <SlowType
            text="ABSTIEG ODER NEUANFANG?"
            start={second}
            perChar={1.4}
            size={84}
            colorMap={(w) => (w.startsWith("ABSTIEG") ? COLORS.red : w.startsWith("NEUANFANG") ? COLORS.green : COLORS.grey)}
          />
          <div style={{ margin: "40px auto 0", width: interpolate(prog(frame, second + 30, 50), [0, 1], [0, 500]), height: 3, background: `linear-gradient(90deg, ${COLORS.red}, ${COLORS.grey}, ${COLORS.green})` }} />
        </div>
        {/* Zuschauerfrage */}
        <div
          style={{
            position: "absolute",
            left: 70,
            width: 940,
            top: 600,
            textAlign: "center",
            opacity: Math.min(1, askS * 1.3),
            transform: `translateY(${(1 - askS) * 50}px)`,
          }}
        >
          <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 100, color: COLORS.white, letterSpacing: -3, lineHeight: 1.04 }}>
            Wie siehst du
            <br />
            Deutschlands <span style={{ color: COLORS.gold }}>Zukunft?</span>
          </div>
          <div
            style={{
              margin: "56px auto 0",
              display: "inline-flex",
              alignItems: "center",
              gap: 16,
              padding: "18px 34px",
              borderRadius: 60,
              border: "1.5px solid rgba(245,245,245,0.25)",
              background: "rgba(255,255,255,0.04)",
              opacity: prog(frame, ask + 40, 20),
            }}
          >
            <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={COLORS.white} strokeWidth={2} strokeLinejoin="round">
              <path d="M4 5h16v11H9l-5 4z" />
            </svg>
            <span style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 32, color: COLORS.white }}>Schreib es in die Kommentare</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
