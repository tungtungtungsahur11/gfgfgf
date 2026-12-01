import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Headline, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { Donut } from "../components/charts";
import { Bridge, IconWifi, School, Train } from "../components/illustrations";

const ID = "infrastruktur";

export const Scene07Infrastruktur: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const rail = cue(ID, "Nur") - 8;
  const kommunen = cue(ID, "Und") - 8;
  const damage = prog(frame, 20, rail - 40, EASE.inOut);

  // Zug: faehrt an, stockt, faehrt wieder an (Verspaetung)
  const trainX = interpolate(frame, [rail, rail + 50, rail + 90, rail + 140, kommunen], [-560, -120, -60, -40, 400], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.inOut,
  });

  return (
    <AbsoluteFill>
      <SceneLabel index={6} label="Infrastruktur" />
      <Headline words={["Risse", "im", { text: "Fundament.", color: COLORS.red }]} start={6} size={78} top={286} />

      {/* Beat A – Bruecken */}
      <Reveal start={4} end={rail} style={{ left: 70, top: 480 }}>
        <Kicker color={COLORS.white} size={32}>
          Sanierungsbedürftige Autobahnbrücken
        </Kicker>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <Counter to={4000} start={cue(ID, "4.000") - 26} dur={44} size={190} color={COLORS.red} suffix="+" />
        </div>
        <Kicker size={28}>von rund 28.000 Brücken</Kicker>
      </Reveal>
      <Reveal start={10} end={rail} style={{ left: 90, top: 820 }} from="scale">
        <Bridge damage={damage} width={900} />
      </Reveal>
      <SourceTag ids={["bmv_bruecken"]} start={20} end={rail} />

      {/* Beat B – Bahn */}
      <Reveal start={rail} end={kommunen} style={{ left: 70, top: 480 }}>
        <Kicker color={COLORS.white} size={32}>
          Pünktlichkeit DB-Fernverkehr 2025
        </Kicker>
        <div style={{ display: "flex", gap: 40, alignItems: "center", marginTop: 26 }}>
          <Donut value={60.1} start={rail + 8} size={400} color={COLORS.red} label="pünktlich" />
          <div style={{ fontFamily: FONTS.body, color: COLORS.grey, fontSize: 26, lineHeight: 1.45, fontWeight: 500, maxWidth: 400 }}>
            Vorjahr: <span style={{ color: COLORS.white, fontWeight: 700 }}>62,5 %</span>
            <br />
            Ziel des Bundes mittelfristig: <span style={{ color: COLORS.white, fontWeight: 700 }}>≥ 80 %</span>
            <br />
            <span style={{ fontSize: 22 }}>pünktlich = weniger als 6 min Verspätung</span>
          </div>
        </div>
        <div style={{ position: "relative", width: 940, height: 160, marginTop: 70, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 128, height: 4, background: "#3A404A" }} />
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: i * 40, top: 132, width: 22, height: 8, background: "#22262D" }} />
          ))}
          <div style={{ position: "absolute", top: 12, left: 0, width: 940, height: 120 }}>
            <Train x={trainX} />
          </div>
        </div>
      </Reveal>
      <SourceTag ids={["db_bilanz_2025"]} start={rail + 6} end={kommunen} />

      {/* Beat C – Kommunen / Schulen / Internet */}
      <Reveal start={kommunen} style={{ left: 70, top: 480 }}>
        <Kicker color={COLORS.white} size={32}>
          Investitionsrückstand der Kommunen
        </Kicker>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <Counter to={231} start={cue(ID, "230") - 26} dur={50} size={200} color={COLORS.red} />
          <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 64, color: COLORS.red }}>Mrd. €</div>
        </div>
        <Kicker size={28}>
          davon Schulen: <span style={{ color: COLORS.white }}>68,9 Mrd. €</span> · Straßen: <span style={{ color: COLORS.white }}>53,7 Mrd. €</span>
        </Kicker>
      </Reveal>
      <Reveal start={kommunen + 12} style={{ left: 90, top: 870 }} from="scale">
        <School decay={prog(frame, kommunen + 20, 90)} width={460} />
      </Reveal>
      <Reveal start={kommunen + 30} style={{ left: 640, top: 920 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <IconWifi size={130} color={COLORS.grey} level={0.3 + 0.25 * Math.abs(Math.sin(frame / 20))} />
          <Spinner />
          <Kicker size={22} style={{ textAlign: "center" }}>
            Symbolbild
          </Kicker>
        </div>
      </Reveal>
      <SourceTag ids={["kfw_kommunalpanel_2026"]} extra="wahrgenommen, Stand 2026" start={kommunen + 6} end={duration} />
    </AbsoluteFill>
  );
};

const Spinner: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={60} height={60} style={{ transform: `rotate(${frame * 6}deg)` }}>
      <circle cx={30} cy={30} r={22} stroke="#2A2F37" strokeWidth={6} fill="none" />
      <path d="M30 8 A22 22 0 0 1 52 30" stroke={COLORS.grey} strokeWidth={6} fill="none" strokeLinecap="round" />
    </svg>
  );
};
