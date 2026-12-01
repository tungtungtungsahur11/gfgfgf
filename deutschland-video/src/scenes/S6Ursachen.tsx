import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, springAt } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Kicker, SceneLabel, Slam } from "../components/ui";

const ID = "ursachen";

const Y0 = 2004;
const Y1 = 2027;
const X = (y: number) => 60 + ((y - Y0) / (Y1 - Y0)) * 1700;

/** Langfristige Strukturprobleme (Bänder) und internationale Krisen (Ereignisse) */
const BANDS = [
  { label: "Investitionsstau", from: 2005, to: 2026.5 },
  { label: "Energieabhängigkeit", from: 2005, to: 2022.2 },
  { label: "Bürokratie", from: 2005, to: 2026.5 },
  { label: "Demografischer Wandel", from: 2010, to: 2026.5 },
  { label: "Strukturwandel Auto & Digital", from: 2016, to: 2026.5 },
];
const EVENTS = [
  { y: 2008.8, label: "Finanzkrise" },
  { y: 2020.2, label: "Pandemie" },
  { y: 2022.15, label: "Energiepreisschock" },
  { y: 2023.5, label: "Rezession" },
  { y: 2025.3, label: "US-Zölle" },
];

/** „Das alles ist nicht über Nacht entstanden. … tiefgreifenden wirtschaftlichen Wandels." */
export const S6Ursachen: React.FC<{ duration: number }> = () => {
  const frame = useCurrentFrame();
  const nacht = cue(ID, "Nacht");
  const vers = cue(ID, "Es") - 4;
  const krisen = cue(ID, "internationaler") - 6;
  const wandel = cue(ID, "tiefgreifenden") - 6;
  const climax = cue(ID, "Wandels");
  // Kamerafahrt entlang der Zeitachse: Start im Jahr 2026, Fahrt zurueck, dann Totale
  const camX = interpolate(frame, [0, vers, krisen, wandel, climax + 30], [-X(2026.5) + 860, -X(2004.5), -X(2007), -X(2012) + 60, -X(2004.5) + 40], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.inOut,
  });
  const camS = interpolate(frame, [wandel, climax + 10], [1, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
  const heat = prog(frame, wandel, climax - wandel, EASE.in);
  const flash = frame >= climax ? Math.max(0, 1 - (frame - climax) / 14) : 0;

  return (
    <AbsoluteFill>
      <SceneLabel index={5} label="Ursachen" />
      <div style={{ position: "absolute", top: 300, left: 70, opacity: 1 - prog(frame, vers - 4, 12) }}>
        <Kicker color={COLORS.white} size={54} style={{ fontWeight: 900, letterSpacing: -1 }}>
          Nicht über <span style={{ color: COLORS.gold }}>Nacht</span> entstanden.
        </Kicker>
      </div>
      <div style={{ position: "absolute", top: 300, left: 70, opacity: prog(frame, vers, 12) * (1 - prog(frame, wandel - 4, 10)) }}>
        <Kicker color={COLORS.white} size={46} style={{ fontWeight: 900 }}>
          {frame < krisen ? "Jahrelange Versäumnisse" : "Internationale Krisen"}
        </Kicker>
      </div>

      <div
        style={{
          position: "absolute",
          top: 470,
          left: 0,
          width: 1900,
          height: 800,
          transform: `translateX(${camX}px) scale(${camS})`,
          transformOrigin: "0% 40%",
        }}
      >
        {/* Zeitachse */}
        <div style={{ position: "absolute", left: 40, top: 560, width: X(Y1) - 40, height: 2, background: "rgba(245,245,245,0.3)" }} />
        {Array.from({ length: Y1 - Y0 }).map((_, i) => {
          const y = Y0 + i + 1;
          const major = y % 5 === 0;
          return (
            <div key={y} style={{ position: "absolute", left: X(y), top: major ? 548 : 554, width: 2, height: major ? 26 : 14, background: "rgba(245,245,245,0.35)" }}>
              {major && <div style={{ position: "absolute", top: 34, left: -40, width: 80, textAlign: "center", fontFamily: FONTS.body, fontSize: 30, color: COLORS.grey, fontWeight: 600 }}>{y}</div>}
            </div>
          );
        })}
        {/* Strukturelle Baender (Versaeumnisse) */}
        {BANDS.map((b, i) => {
          const p = prog(frame, vers + i * 7, 50, EASE.out);
          const w = (X(b.to) - X(b.from)) * p;
          return (
            <div key={b.label} style={{ position: "absolute", left: X(b.from), top: 80 + i * 86, height: 62, width: w, borderRadius: 10, background: `linear-gradient(90deg, rgba(255,59,48,${0.12 + 0.25 * heat}), rgba(255,59,48,${0.35 + 0.5 * heat}))`, border: "1px solid rgba(255,59,48,0.55)", overflow: "hidden", boxShadow: heat > 0.2 ? `0 0 ${40 * heat}px rgba(255,59,48,${0.4 * heat})` : undefined }}>
              <div style={{ padding: "12px 20px", fontFamily: FONTS.display, fontWeight: 800, fontSize: 32, color: COLORS.white, whiteSpace: "nowrap" }}>{b.label}</div>
            </div>
          );
        })}
        {/* Krisen-Ereignisse */}
        {EVENTS.map((e, i) => {
          const s = springAt(frame, krisen + i * 6, "pop");
          return (
            <div key={e.label} style={{ position: "absolute", left: X(e.y) - 120, top: 470 - (i % 3) * 66, width: 260, textAlign: "center", opacity: Math.min(1, s * 1.5), transform: `scale(${0.5 + 0.5 * s})` }}>
              <div style={{ display: "inline-block", padding: "8px 16px", borderRadius: 30, background: COLORS.red, fontFamily: FONTS.display, fontWeight: 800, fontSize: 28, color: COLORS.white, boxShadow: `0 0 30px ${COLORS.red}88` }}>{e.label}</div>
              <div style={{ margin: "0 auto", width: 3, height: 40 + (i % 3) * 66, background: COLORS.red }} />
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 70, top: 1250, opacity: prog(frame, vers, 20) }}>
        <Kicker size={22}>Schematische Zeitleiste · Ereignisse: Finanzkrise 2008/09, Corona 2020, Energiepreisschock 2022, Rezession 2023, US-Zölle 2025</Kicker>
      </div>
      <Slam text="WANDEL" at={climax - 3} size={170} color={COLORS.white} top={330} shake={1.4} />
      <AbsoluteFill style={{ background: COLORS.red, opacity: flash * 0.22, mixBlendMode: "screen" }} />
    </AbsoluteFill>
  );
};
