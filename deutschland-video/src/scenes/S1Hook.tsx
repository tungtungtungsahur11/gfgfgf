import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, rand, springAt } from "../lib/anim";
import { cue } from "../lib/timeline";
import { DeclineCurve, GermanyMap } from "../components/GermanyMap";
import { Slam } from "../components/ui";

const ID = "hook";

/** „Deutschland. Wie eine Wirtschaftsmacht … langsam zerfällt." */
export const S1Hook: React.FC<{ duration: number }> = () => {
  const frame = useCurrentFrame();
  const wie = cue(ID, "Wie") - 6;
  const langsam = cue(ID, "langsam");
  const zer = cue(ID, "zerfällt");
  const intro = prog(frame, 0, 120, EASE.out);
  const dim = prog(frame, langsam, zer - langsam + 20, EASE.inOut);
  const crack = prog(frame, zer, 26, EASE.out);
  const mapScale = interpolate(intro, [0, 1], [1.45, 1]) * (1 + 0.04 * prog(frame, zer, 40));
  // DEUTSCHLAND: erst bildfuellend, dann nach oben
  const up = prog(frame, wie, 30, EASE.inOut);
  const titleS = springAt(frame, 2, "smooth");
  const k = Math.max(0, 1 - (frame - zer) / 20);
  const shake = frame >= zer ? { x: Math.sin(frame * 2.3) * 16 * k, y: Math.cos(frame * 3.7) * 10 * k } : { x: 0, y: 0 };
  return (
    <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 190,
          top: 560,
          transform: `scale(${mapScale})`,
          transformOrigin: "50% 45%",
          opacity: Math.min(1, frame / 10),
        }}
      >
        <GermanyMap width={700} glow={(0.65 + 0.35 * Math.sin(frame / 26) ** 2) * (1 - dim)} dim={dim} tilt={34} rotate={-7} />
        {/* Bruchlinien beim Wort "zerfällt" */}
        <svg width={700} height={860} style={{ position: "absolute", left: 0, top: 0, transform: "rotateX(34deg) rotateZ(-7deg)" }}>
          {Array.from({ length: 9 }).map((_, i) => {
            const x0 = 180 + rand(i) * 340;
            const y0 = 160 + rand(i * 3) * 480;
            const d = `M${x0} ${y0} l${(rand(i * 5) - 0.5) * 160} ${60 + rand(i * 7) * 120} l${(rand(i * 9) - 0.5) * 120} ${40 + rand(i * 11) * 100}`;
            return <path key={i} d={d} stroke={COLORS.red} strokeWidth={4} fill="none" strokeDasharray={400} strokeDashoffset={400 * (1 - crack)} opacity={0.9} style={{ filter: `drop-shadow(0 0 8px ${COLORS.red})` }} />;
          })}
        </svg>
      </div>
      <div style={{ position: "absolute", left: 90, top: 740 }}>
        <DeclineCurve start={zer - 6} dur={60} width={900} height={420} />
      </div>
      {/* DEUTSCHLAND */}
      <div
        style={{
          position: "absolute",
          left: 0,
          width: 1080,
          textAlign: "center",
          top: interpolate(up, [0, 1], [740, 250]),
          fontFamily: FONTS.display,
          fontWeight: 900,
          fontSize: interpolate(up, [0, 1], [136, 108]),
          letterSpacing: interpolate(titleS, [0, 1], [14, -4]),
          color: dim > 0.5 ? COLORS.white : COLORS.gold,
          opacity: Math.min(1, titleS * 1.5),
          filter: titleS < 0.95 ? `blur(${(1 - titleS) * 18}px)` : undefined,
          textShadow: `0 0 60px rgba(212,175,55,${0.5 * (1 - dim)})`,
        }}
      >
        DEUTSCHLAND
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          width: 1080,
          top: 392,
          textAlign: "center",
          fontFamily: FONTS.display,
          fontWeight: 700,
          fontSize: 46,
          letterSpacing: 6,
          color: COLORS.grey,
          opacity: prog(frame, wie + 6, 18),
          transform: `translateY(${(1 - prog(frame, wie + 6, 22)) * 20}px)`,
        }}
      >
        WIE EINE WIRTSCHAFTSMACHT
      </div>
      <Slam text="ZERFÄLLT" at={zer} size={150} color={COLORS.red} top={470} />
    </AbsoluteFill>
  );
};
