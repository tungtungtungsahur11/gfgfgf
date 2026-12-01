import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, rand } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Kicker, Reveal, SceneLabel, Slam, SourceTag } from "../components/ui";
import { GermanyMap } from "../components/GermanyMap";
import { FactorySkyline, PeopleGrid } from "../components/illustrations";

const ID = "industrie";

/** „Die Wirtschaft stagniert. Die Industrie steht unter Druck. …Ausland." */
export const S3Industrie: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const stag = cue(ID, "Wirtschaft") - 8;
  const druck = cue(ID, "Industrie") - 8;
  const stellen = cue(ID, "Unternehmen") - 8;
  const ausland = cue(ID, "verlagern") - 8;
  const auslandWord = cue(ID, "Ausland");

  return (
    <AbsoluteFill>
      <SceneLabel index={2} label="Heute" color={COLORS.red} />

      {/* Beat 1 – Stagnation */}
      <Reveal start={stag} end={druck} style={{ left: 70, top: 330, width: 900 }}>
        <Kicker color={COLORS.white} size={34}>
          Reales BIP-Wachstum
        </Kicker>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 30, marginTop: 10 }}>
          {[
            { y: "2024", v: 0.0 },
            { y: "2025", v: 0.2 },
          ].map((b, i) => (
            <div key={b.y} style={{ opacity: prog(frame, stag + 6 + i * 8, 14) }}>
              <Counter to={b.v} decimals={1} sign={b.v > 0} prefix={b.v === 0 ? "±" : ""} suffix=" %" start={stag + 6 + i * 8} dur={30} size={150} color={i ? COLORS.red : "#C9CCD1"} />
              <Kicker size={28}>{b.y}</Kicker>
            </div>
          ))}
        </div>
        <svg width={900} height={160} style={{ marginTop: 30 }}>
          <line x1={0} x2={900 * prog(frame, stag + 10, 40)} y1={80} y2={80} stroke={COLORS.red} strokeWidth={6} style={{ filter: `drop-shadow(0 0 10px ${COLORS.red})` }} />
          <text x={0} y={140} fill={COLORS.grey} fontFamily={FONTS.body} fontSize={24}>
            Nulllinie – die Wirtschaft tritt auf der Stelle
          </text>
        </svg>
      </Reveal>
      <Slam text="STAGNIERT." at={cue(ID, "stagniert") - 2} size={130} color={COLORS.red} top={880} out={druck - 4} />
      <SourceTag ids={["destatis_bip_2025", "destatis_revision_2026"]} extra="real" start={stag + 6} end={druck} />

      {/* Beat 2 – Industrie unter Druck */}
      <Reveal start={druck} end={stellen} style={{ left: 0, top: 300, width: 1080 }} from="scale">
        <div style={{ paddingLeft: 70 }}>
          <Kicker color={COLORS.white} size={34}>
            Industrieproduktion 2025
          </Kicker>
          <Counter to={-1.6} decimals={1} suffix=" %" start={druck + 4} dur={30} size={190} color={COLORS.red} />
        </div>
        <div style={{ marginTop: 40, transform: `scaleY(${1 - 0.12 * prog(frame, cue(ID, "Druck") - 4, 20, EASE.out)})`, transformOrigin: "50% 100%" }}>
          <FactorySkyline width={1080} height={420} darkness={interpolate(frame, [druck, stellen], [0.1, 0.75], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} smoke={0.8} parallax={frame} />
        </div>
      </Reveal>
      <SourceTag ids={["destatis_produktion_2025"]} extra="ggü. 2024" start={druck + 4} end={stellen} />

      {/* Beat 3 – Stellenabbau */}
      <Reveal start={stellen} end={ausland} style={{ left: 70, top: 320, width: 900 }}>
        <Kicker color={COLORS.white} size={34}>
          Autoindustrie, Beschäftigte
        </Kicker>
        <Counter to={-42300} start={stellen + 4} dur={40} size={170} color={COLORS.red} />
        <Kicker size={26}>1. Halbjahr 2026 ggü. Vorjahr · niedrigster Stand seit 2005</Kicker>
        <div style={{ marginTop: 40, position: "relative" }}>
          <PeopleGrid count={40} highlight={0} cols={10} size={46} startFrame={stellen} stagger={0.4} color="#3A404A" />
          {/* rote Markierung: Stellen fallen weg */}
          <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "repeat(10, 46px)", gap: 46 * 0.45 }}>
            {Array.from({ length: 40 }).map((_, i) => {
              const t = stellen + 14 + rand(i * 2.1) * 50;
              const on = rand(i * 5.7) < 0.35;
              const p = on ? prog(frame, t, 18, EASE.in) : 0;
              return (
                <svg key={i} width={46} height={57} viewBox="0 0 20 25" style={{ opacity: on ? Math.min(1, p * 3) * (1 - p * 0.8) : 0, transform: `translateY(${p * 40}px)` }}>
                  <circle cx={10} cy={6} r={5} fill={COLORS.red} />
                  <path d="M2 25 Q2 13 10 13 Q18 13 18 25 Z" fill={COLORS.red} />
                </svg>
              );
            })}
          </div>
        </div>
      </Reveal>
      <SourceTag ids={["destatis_auto_2026"]} start={stellen + 4} end={ausland} />

      {/* Beat 4 – Verlagerung ins Ausland */}
      <Reveal start={ausland} style={{ left: 0, top: 300, width: 1080, height: 980 }}>
        <div style={{ position: "absolute", left: 40, top: 120 }}>
          <GermanyMap width={440} glow={0.15} dim={0.8} tilt={30} rotate={-6} depth={8} />
        </div>
        <svg width={1080} height={900} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {Array.from({ length: 6 }).map((_, i) => {
            const x0 = 200 + rand(i) * 160;
            const y0 = 260 + rand(i * 4) * 380;
            const x1 = 1120;
            const y1 = 150 + i * 120;
            const cx = (x0 + x1) / 2;
            const cy = Math.min(y0, y1) - 160;
            const p = prog(frame, ausland + 10 + i * 7, 46, EASE.inOut);
            const len = 1100;
            const t = p;
            const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
            const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
            return (
              <g key={i}>
                <path d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke={COLORS.red} strokeWidth={3} strokeDasharray={len} strokeDashoffset={len * (1 - p)} opacity={0.75} />
                <circle cx={x0} cy={y0} r={9} fill={COLORS.gold} opacity={1 - p * 0.7} />
                {p > 0.02 && p < 0.99 && <rect x={bx - 14} y={by - 10} width={28} height={20} rx={3} fill={COLORS.gold} />}
              </g>
            );
          })}
        </svg>
        <div style={{ position: "absolute", right: 150, top: 40, textAlign: "right" }}>
          <Kicker color={COLORS.white} size={34}>
            Jedes <span style={{ color: COLORS.red, fontWeight: 900, fontSize: 64 }}>dritte</span>
          </Kicker>
          <Kicker size={26}>große Industrieunternehmen verlagert
            <br />bereits Produktion ins Ausland</Kicker>
        </div>
      </Reveal>
      <Slam text="AUSLAND" at={auslandWord - 2} size={140} color={COLORS.red} top={1110} />
      <SourceTag ids={["dihk_2026"]} extra="Umfrage, >500 Beschäftigte" start={ausland + 6} end={duration} />
    </AbsoluteFill>
  );
};
