import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COLORS, EASE, TRANSITION } from "../config/design";
import { prog, rand } from "../lib/anim";

/** Hintergrund: dunkler Verlauf, feines Raster, schwebende Partikel (Parallax) */
export const Background: React.FC<{ tint?: string }> = ({ tint = "rgba(212,175,55,0.05)" }) => {
  const frame = useCurrentFrame();
  const drift = frame * 0.15;
  return (
    <AbsoluteFill style={{ background: COLORS.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 900px at 50% 38%, ${tint}, transparent 70%), radial-gradient(900px 700px at 80% 100%, rgba(255,59,48,0.035), transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(245,245,245,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(245,245,245,0.025) 1px, transparent 1px)",
          backgroundSize: "90px 90px",
          backgroundPosition: `0 ${-drift}px`,
          maskImage: "radial-gradient(circle at 50% 45%, black 20%, transparent 75%)",
        }}
      />
      {Array.from({ length: 34 }).map((_, i) => {
        const depth = 0.3 + rand(i) * 0.9;
        const x = rand(i * 2.3) * 1080;
        const y = (((rand(i * 5.1) * 2200 - frame * depth * 0.6) % 2200) + 2200) % 2200 - 140;
        const s = 2 + depth * 3;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.sin(frame / 90 + i) * 12 * depth,
              top: y,
              width: s,
              height: s,
              borderRadius: s,
              background: i % 7 === 0 ? COLORS.gold : COLORS.white,
              opacity: 0.05 + depth * 0.1,
              filter: depth < 0.6 ? "blur(1.5px)" : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Dezente Filmkoernung (vorgenerierte Rauschkacheln, pro Frame versetzt) */
export const FilmGrain: React.FC<{ opacity?: number }> = ({ opacity = 0.075 }) => {
  const frame = useCurrentFrame();
  const tile = Math.floor(frame / 2) % 6;
  const ox = Math.floor(rand(frame * 1.7) * 384);
  const oy = Math.floor(rand(frame * 3.1) * 384);
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${staticFile(`grain${tile}.png`)})`,
        backgroundPosition: `${ox}px ${oy}px`,
        opacity,
        mixBlendMode: "overlay",
        pointerEvents: "none",
      }}
    />
  );
};

export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "radial-gradient(ellipse 75% 60% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)",
      pointerEvents: "none",
    }}
  />
);

/** Preload fuer Grain-Kacheln (vermeidet Flackern beim ersten Frame) */
export const GrainPreload: React.FC = () => (
  <div style={{ display: "none" }}>
    {Array.from({ length: 6 }).map((_, i) => (
      <Img key={i} src={staticFile(`grain${i}.png`)} />
    ))}
  </div>
);

/**
 * Szenen-Wrapper: weiche Ueberblendung mit Maskenwischer, Zoom und dezentem
 * Bewegungsunschaerfe-Effekt; dazu eine langsame "Kamerafahrt".
 */
export const SceneShell: React.FC<{
  duration: number;
  children: React.ReactNode;
  camera?: { fromScale?: number; toScale?: number; fromY?: number; toY?: number };
  enter?: "wipe" | "zoom" | "fade" | "none";
}> = ({ duration, children, camera = {}, enter = "wipe" }) => {
  const frame = useCurrentFrame();
  const inP = enter === "none" ? 1 : prog(frame, 0, TRANSITION + 6, EASE.out);
  const outP = prog(frame, duration, TRANSITION, EASE.in);
  const camT = interpolate(frame, [0, duration + TRANSITION], [0, 1], { extrapolateRight: "clamp", easing: EASE.soft });
  const scale = interpolate(camT, [0, 1], [camera.fromScale ?? 1.0, camera.toScale ?? 1.035]);
  const y = interpolate(camT, [0, 1], [camera.fromY ?? 0, camera.toY ?? -14]);
  const enterScale = enter === "zoom" ? 1.12 - 0.12 * inP : 1;
  const blur = (1 - inP) * 14 + outP * 18;
  const clip = enter === "wipe" ? `inset(${(1 - inP) * 100}% 0 0 0)` : undefined;
  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(1, inP * 1.4) * (1 - outP),
        transform: `translateY(${y - outP * 60}px) scale(${scale * enterScale * (1 + outP * 0.04)})`,
        filter: blur > 0.4 ? `blur(${blur}px)` : undefined,
        clipPath: clip,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
