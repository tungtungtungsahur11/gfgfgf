import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, rand, springAt } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Headline, Kicker, SceneLabel, Slam } from "../components/ui";

const ID = "vergangenheit";

const IconFactory: React.FC<{ c: string }> = ({ c }) => (
  <svg width={110} height={90} viewBox="0 0 48 40" fill="none" stroke={c} strokeWidth={2.4} strokeLinejoin="round">
    <path d="M3 38V18l10 6v-6l10 6v-6l10 6V6h6v32z" />
    <path d="M9 30h4M19 30h4M29 30h4" />
  </svg>
);
const IconGear: React.FC<{ c: string; rot: number }> = ({ c, rot }) => (
  <svg width={100} height={100} viewBox="0 0 48 48" fill="none" stroke={c} strokeWidth={2.4} style={{ transform: `rotate(${rot}deg)` }}>
    <circle cx={24} cy={24} r={7} />
    {Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return <line key={i} x1={24 + Math.cos(a) * 12} y1={24 + Math.sin(a) * 12} x2={24 + Math.cos(a) * 19} y2={24 + Math.sin(a) * 19} strokeWidth={5} />;
    })}
    <circle cx={24} cy={24} r={14} />
  </svg>
);
const IconEuro: React.FC<{ c: string }> = ({ c }) => (
  <svg width={100} height={100} viewBox="0 0 48 48" fill="none" stroke={c} strokeWidth={2.6} strokeLinecap="round">
    <circle cx={24} cy={24} r={20} />
    <path d="M31 15a10 10 0 1 0 0 18M12 21h14M12 27h14" />
  </svg>
);

/** „Einst der wirtschaftliche Motor Europas …" → „… gerät ins Wanken." */
export const S2Einst: React.FC<{ duration: number }> = () => {
  const frame = useCurrentFrame();
  const bew = cue(ID, "Bewundert") - 6;
  const cards = [cue(ID, "Industrie"), cue(ID, "Ingenieure"), cue(ID, "Wohlstand")];
  const doch = cue(ID, "Doch");
  const wanken = cue(ID, "Wanken");
  const broken = prog(frame, wanken, 14, EASE.out);
  const gold = interpolateColors(broken, [0, 1], [COLORS.gold, COLORS.red]);
  const k = Math.max(0, 1 - (frame - wanken) / 26);
  const wob = frame >= wanken ? Math.sin((frame - wanken) / 2.2) * 9 * k : 0;

  // goldene Aufwaertskurve (stilisiert)
  const n = 40;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const y = 1 - (0.15 + 0.7 * Math.pow(t, 1.25) + (rand(i) - 0.5) * 0.05);
    return [60 + t * 880, 200 + y * 360] as const;
  });
  const draw = prog(frame, 4, 110, EASE.inOut);
  const cut = Math.floor(pts.length * 0.78);
  const d1 = pts.slice(0, cut + 1).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const fallTo = pts[cut];
  const fall = prog(frame, wanken, 30, EASE.in);
  const d2 = `M${fallTo[0]},${fallTo[1]} L${fallTo[0] + 120 * fall},${fallTo[1] + 330 * fall}`;

  return (
    <AbsoluteFill style={{ transform: `rotate(${wob * 0.15}deg)` }}>
      <SceneLabel index={1} label={broken > 0.5 ? "Heute" : "Einst"} color={broken > 0.5 ? COLORS.red : COLORS.gold} />
      {/* Sepia-/Goldlicht der Vergangenheit */}
      <AbsoluteFill style={{ background: "radial-gradient(900px 700px at 50% 40%, rgba(212,175,55,0.10), transparent 70%)", opacity: 1 - broken }} />
      <AbsoluteFill style={{ background: "radial-gradient(900px 700px at 50% 40%, rgba(255,59,48,0.12), transparent 70%)", opacity: broken }} />

      <Headline words={[{ text: "Der", color: COLORS.white }, { text: "Motor", color: COLORS.gold }, { text: "Europas.", color: COLORS.gold }]} start={cue(ID, "Motor") - 14} size={96} top={300} exitAt={bew} />

      <svg width={1080} height={700} style={{ position: "absolute", top: 520, left: 0, overflow: "visible", opacity: 1 - prog(frame, bew - 4, 16) * 0.65 }}>
        <defs>
          <linearGradient id="einstArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={COLORS.gold} stopOpacity={0.25} />
            <stop offset="1" stopColor={COLORS.gold} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={d1} fill="none" stroke={gold} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={2000} strokeDashoffset={2000 * (1 - draw)} style={{ filter: `drop-shadow(0 0 16px ${gold})` }} />
        {frame >= wanken && <path d={d2} stroke={COLORS.red} strokeWidth={7} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 14px ${COLORS.red})` }} />}
      </svg>

      {/* Drei Säulen des Erfolgs – je Wort ein Impuls */}
      <div style={{ position: "absolute", top: 330, left: 70, width: 880, display: "flex", gap: 22 }}>
        {[
          { l: "Industrie", I: (c: string) => <IconFactory c={c} /> },
          { l: "Ingenieure", I: (c: string) => <IconGear c={c} rot={frame * 1.5} /> },
          { l: "Wohlstand", I: (c: string) => <IconEuro c={c} /> },
        ].map((it, i) => {
          const s = springAt(frame, cards[i] - 4, "pop");
          const tilt = frame >= wanken ? (i - 1) * 6 * broken + wob * (i % 2 ? 1 : -1) : 0;
          const drop = frame >= wanken ? prog(frame, wanken + i * 4, 30, EASE.in) * 60 : 0;
          return (
            <div
              key={it.l}
              style={{
                flex: 1,
                height: 280,
                borderRadius: 22,
                border: `1.5px solid ${broken > 0.5 ? "rgba(255,59,48,0.5)" : "rgba(212,175,55,0.55)"}`,
                background: broken > 0.5 ? "rgba(255,59,48,0.06)" : "linear-gradient(170deg, rgba(212,175,55,0.16), rgba(212,175,55,0.02))",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 22,
                opacity: Math.min(1, s * 1.5) * (frame < bew - 2 ? 0 : 1),
                transform: `translateY(${(1 - s) * 80 + drop}px) scale(${0.8 + 0.2 * s}) rotate(${tilt}deg)`,
              }}
            >
              {it.I(broken > 0.5 ? COLORS.red : COLORS.gold)}
              <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 36, color: COLORS.white }}>{it.l}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 70, top: 640, opacity: prog(frame, bew + 6, 18) * (1 - prog(frame, doch, 12)) }}>
        <Kicker color={COLORS.gold} size={34}>
          Bewundert in aller Welt.
        </Kicker>
      </div>
      <Slam text="INS WANKEN" at={wanken - 4} size={120} color={COLORS.red} top={720} />
      <div style={{ position: "absolute", left: 70, top: 900, opacity: prog(frame, doch, 14) * (1 - prog(frame, wanken - 6, 8)) }}>
        <Kicker color={COLORS.white} size={44} style={{ fontWeight: 800 }}>
          Doch dieses Erfolgsmodell …
        </Kicker>
      </div>
    </AbsoluteFill>
  );
};
