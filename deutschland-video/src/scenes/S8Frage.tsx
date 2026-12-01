import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS, VIDEO } from "../config/design";
import { prog, springAt } from "../lib/anim";
import { cue, sceneById } from "../lib/timeline";
import music from "../data/music.json";

const ID = "frage";

/** „Schafft Deutschland den Wandel? … Oder verliert es endgültig den Anschluss?" → ABSTIEG ODER NEUANFANG? */
export const S8Frage: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const q1 = cue(ID, "Schafft") - 4;
  const q2 = cue(ID, "Oder") - 4;
  const fin = Math.round((music.final - sceneById(ID).start) * VIDEO.fps);
  const s1 = springAt(frame, q1, "smooth");
  const s2 = springAt(frame, q2, "smooth");
  const sf = springAt(frame, fin, "pop");
  const ask = fin + 34;
  const outQ = prog(frame, fin - 8, 10, EASE.in);
  const k = Math.max(0, 1 - (frame - fin) / 22);
  const shake = frame >= fin ? { x: Math.sin(frame * 2.4) * 18 * k, y: Math.cos(frame * 3.3) * 12 * k } : { x: 0, y: 0 };
  const flash = frame >= fin ? Math.max(0, 1 - (frame - fin) / 10) : 0;
  const black = prog(frame, 0, 20);
  return (
    <AbsoluteFill style={{ background: `rgba(0,0,0,${0.85 * black})` }}>
      <AbsoluteFill style={{ opacity: 1 - outQ }}>
        <div style={{ position: "absolute", top: 520, left: 70, width: 940, textAlign: "center", opacity: Math.min(1, s1 * 1.4), transform: `translateY(${(1 - s1) * 40}px) scale(${1 + 0.03 * prog(frame, q1, 120)})` }}>
          <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 104, color: COLORS.white, letterSpacing: -3, lineHeight: 1.02 }}>
            Schafft Deutschland
            <br />
            den <span style={{ color: COLORS.green }}>Wandel?</span>
          </div>
        </div>
        <div style={{ position: "absolute", top: 860, left: 70, width: 940, textAlign: "center", opacity: Math.min(1, s2 * 1.4), transform: `translateY(${(1 - s2) * 40}px)` }}>
          <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 84, color: COLORS.grey, letterSpacing: -2, lineHeight: 1.05 }}>
            Oder verliert es endgültig
            <br />
            den <span style={{ color: COLORS.red }}>Anschluss?</span>
          </div>
        </div>
      </AbsoluteFill>
      {frame >= fin - 1 && (
        <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px)` }}>
          <div style={{ position: "absolute", top: 600, left: 40, width: 1000, textAlign: "center", opacity: Math.min(1, sf * 1.6), transform: `scale(${1.5 - 0.5 * sf})`, filter: sf < 0.9 ? `blur(${(1 - sf) * 16}px)` : undefined }}>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 150, letterSpacing: -5, lineHeight: 0.95 }}>
              <span style={{ color: COLORS.red }}>ABSTIEG</span>
              <br />
              <span style={{ color: COLORS.grey, fontSize: 90 }}>ODER</span>
              <br />
              <span style={{ color: COLORS.green }}>NEUANFANG?</span>
            </div>
          </div>
          <div style={{ position: "absolute", top: 1130, left: 0, width: 1080, textAlign: "center", opacity: prog(frame, ask, 16), transform: `translateY(${(1 - prog(frame, ask, 20)) * 20}px)` }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 18, padding: "20px 38px", borderRadius: 60, border: "1.5px solid rgba(245,245,245,0.3)", background: "rgba(255,255,255,0.05)" }}>
              <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={COLORS.white} strokeWidth={2} strokeLinejoin="round">
                <path d="M4 5h16v11H9l-5 4z" />
              </svg>
              <span style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 44, color: COLORS.white }}>Was denkst du?</span>
            </div>
          </div>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: COLORS.white, opacity: flash * 0.35, pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#000", opacity: prog(frame, duration - 24, 24) * 0.5 }} />
    </AbsoluteFill>
  );
};
