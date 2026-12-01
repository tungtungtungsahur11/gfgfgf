import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE } from "../config/design";
import { prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { DeclineCurve, GermanyMap } from "../components/GermanyMap";
import { Headline, Kicker } from "../components/ui";

const ID = "hook";

export const Scene01Hook: React.FC<{ duration: number }> = () => {
  const frame = useCurrentFrame();
  const dimStart = cue(ID, "Doch") - 10;
  const intro = prog(frame, 0, 90, EASE.out);
  const dim = prog(frame, dimStart, 150, EASE.inOut);
  const mapScale = interpolate(intro, [0, 1], [1.18, 1]);
  const mapY = interpolate(intro, [0, 1], [80, 0]);
  const motor = cue(ID, "Motor");
  return (
    <AbsoluteFill>
      {/* Karte */}
      <div
        style={{
          position: "absolute",
          left: 210,
          top: 650,
          transform: `translateY(${mapY}px) scale(${mapScale})`,
          transformOrigin: "50% 40%",
          opacity: Math.min(1, frame / 8),
        }}
      >
        <GermanyMap width={660} glow={0.6 + 0.4 * Math.sin(frame / 28) ** 2} dim={dim} tilt={34} rotate={-7} />
      </div>
      {/* Rote Kurve ueber der Karte */}
      <div style={{ position: "absolute", left: 120, top: 800 }}>
        <DeclineCurve start={dimStart + 20} dur={170} width={840} height={380} />
      </div>
      <Headline
        words={[
          "WAS",
          "PASSIERT",
          "MIT",
          { text: "DEUTSCHLAND?", color: dim > 0.35 ? COLORS.red : COLORS.gold },
        ]}
        start={2}
        stagger={6}
        size={112}
        top={248}
        weight={900}
        tracking={-3}
      />
      <div
        style={{
          position: "absolute",
          left: 70,
          top: 606,
          opacity: prog(frame, motor - 6, 20) * (1 - prog(frame, dimStart + 40, 30)),
        }}
      >
        <Kicker color={COLORS.gold} size={30}>
          Jahrzehntelang: Exportnation &amp; Industriemotor Europas
        </Kicker>
      </div>
    </AbsoluteFill>
  );
};
