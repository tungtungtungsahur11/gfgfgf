import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Kicker, SourceTag } from "../components/ui";
import { GermanyMap } from "../components/GermanyMap";

const ID = "wendung";

/** Die Musik bricht ab, alles verlangsamt sich: „Doch Deutschland ist noch lange nicht am Ende. Die entscheidende Frage ist eine andere." */
export const S7Wendung: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const nicht = cue(ID, "nicht");
  const frage = cue(ID, "Die") - 6;
  const light = prog(frame, 6, 120, EASE.soft);
  const scale = interpolate(frame, [0, duration + 20], [1.12, 0.96]);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 190, top: 500, transform: `scale(${scale})`, transformOrigin: "50% 45%", opacity: prog(frame, 0, 40) }}>
        <GermanyMap width={700} glow={0.15 + 0.45 * light} dim={0.85 - 0.45 * light} tilt={30} rotate={-5} showNeighbours={0.6} depth={12} />
      </div>
      <div style={{ position: "absolute", top: 300, left: 70, width: 940, opacity: prog(frame, nicht - 20, 30) * (1 - prog(frame, frage - 6, 18)) }}>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 92, color: COLORS.white, letterSpacing: -3, lineHeight: 1.02 }}>
          Noch lange <span style={{ color: COLORS.green }}>nicht am Ende.</span>
        </div>
        <div style={{ display: "flex", gap: 18, marginTop: 34 }}>
          {[
            { v: "3,17 %", l: "des BIP für Forschung (2024)" },
            { v: "55,1 %", l: "Ökostrom-Anteil (2025)" },
          ].map((c, i) => {
            const p = prog(frame, nicht + 10 + i * 14, 30);
            return (
              <div key={c.v} style={{ flex: 1, padding: "18px 24px", borderRadius: 18, border: `1px solid ${COLORS.green}55`, background: "rgba(52,199,89,0.08)", opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
                <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 64, color: COLORS.green }}>{c.v}</div>
                <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 24, color: COLORS.grey }}>{c.l}</div>
              </div>
            );
          })}
        </div>
      </div>
      <SourceTag ids={["destatis_fue_2024", "uba_ee_2025"]} start={nicht + 10} end={frage} />
      <div style={{ position: "absolute", top: 330, left: 70, width: 940, opacity: prog(frame, frage, 30) }}>
        <Kicker color={COLORS.grey} size={44} style={{ fontWeight: 700 }}>
          Die entscheidende Frage
        </Kicker>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 104, color: COLORS.gold, letterSpacing: -3, opacity: prog(frame, cue(ID, "andere") - 6, 24), filter: `blur(${(1 - prog(frame, cue(ID, "andere") - 6, 24)) * 10}px)` }}>
          ist eine andere.
        </div>
      </div>
    </AbsoluteFill>
  );
};
