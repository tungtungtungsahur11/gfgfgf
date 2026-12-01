import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import { COLORS, FONTS, SAFE, SPRING, VIDEO, toneColor } from "../config/design";
import { timeline } from "../lib/timeline";
import music from "../data/music.json";

/**
 * Wortgenau synchronisierte Untertitel (3–6 Woerter je Block).
 * – Woerter leuchten auf, sobald sie gesprochen werden (Karaoke-Prinzip)
 * – Schluesselbegriffe/Zahlen farbig und groesser
 * – Position oberhalb der TikTok/Reels-Bedienelemente
 */
export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / VIDEO.fps;
  const { chunks, words } = timeline;
  // Ab dem finalen Musik-Hit uebernimmt die Grosstypografie
  if (t >= music.final - 0.05) return null;
  // In der Schlussszene steht der gesprochene Text bereits als Grosstypografie im Bild
  const frageStart = timeline.scenes.find((s) => s.id === "frage")?.start ?? Infinity;
  if (t >= frageStart + 0.2) return null;
  const idx = chunks.findIndex((c, i) => {
    const next = chunks[i + 1];
    const hideAt = next ? Math.min(next.start - 0.02, c.end + 0.7) : c.end + 0.9;
    return t >= c.start - 0.06 && t < hideAt;
  });
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const next = chunks[idx + 1];
  const hideAt = next ? Math.min(next.start - 0.02, chunk.end + 0.7) : chunk.end + 0.9;
  const startF = (chunk.start - 0.06) * VIDEO.fps;
  const s = spring({ frame: frame - startF, fps: VIDEO.fps, config: SPRING.snappy });
  const fadeOut = interpolate(t, [hideAt - 0.12, hideAt], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const gapToNext = next ? next.start - chunk.end : 1;
  const out = gapToNext > 0.25 ? fadeOut : 1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: SAFE.subtitleTop,
          left: SAFE.left - 10,
          width: SAFE.contentRight - SAFE.left + 20,
          height: SAFE.subtitleBottom - SAFE.subtitleTop,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            textAlign: "center",
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 62,
            lineHeight: 1.12,
            letterSpacing: -0.5,
            opacity: Math.min(1, s * 1.5) * out,
            transform: `translateY(${(1 - s) * 26}px) scale(${0.94 + 0.06 * s})`,
            textShadow: "0 4px 24px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)",
          }}
        >
          {chunk.words.map((wi) => {
            const w = words[wi];
            const spoken = t >= w.start - 0.03;
            const wp = spring({ frame: frame - (w.start - 0.03) * VIDEO.fps, fps: VIDEO.fps, config: SPRING.pop });
            const accent = w.color && w.color !== "w";
            const color = spoken ? (w.color ? toneColor(w.color) : COLORS.white) : "rgba(245,245,245,0.42)";
            const big = w.isNumber || accent;
            return (
              <span
                key={wi}
                style={{
                  display: "inline-block",
                  margin: big ? "0 16px" : "0 9px",
                  color,
                  fontSize: big ? 70 : undefined,
                  transform: spoken ? `scale(${1 + (big ? 0.08 : 0.03) * Math.max(0, 1 - wp) + (big ? 0.02 : 0)})` : "scale(1)",
                  textShadow: spoken && accent ? `0 0 26px ${toneColor(w.color)}66, 0 4px 24px rgba(0,0,0,0.85)` : undefined,
                }}
              >
                {w.display}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
