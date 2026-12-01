import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE } from "../config/design";
import { prog, rand } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Headline, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { HBarChart } from "../components/charts";
import { GermanyMap } from "../components/GermanyMap";
import { ConveyorBelt, FactoryGate, FactorySkyline, IconBolt } from "../components/illustrations";
import data from "../data/economy.json";

const ID = "industrie";

export const Scene03Industrie: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const strom = cue(ID, "Strom") - 8;
  const auto = cue(ID, "Autobranche") - 16;
  const pleite = cue(ID, "Und") - 8;
  const gateClose = prog(frame, cue(ID, "Firmenpleiten") - 20, 70, EASE.inOut);
  const elec = data.industry.electricityPrice2024.items;

  // Karte: Standorte gluehen, einige erloeschen
  const cityState = (_c: { name: string }, i: number) => {
    const appear = prog(frame, 14 + i * 2, 16);
    const fails = rand(i * 1.37) < 0.5;
    const t = 40 + rand(i * 4.1) * (strom - 60);
    const fade = fails ? prog(frame, t, 24) : 0;
    const color = fails && frame > t - 14 ? COLORS.red : COLORS.gold;
    return { on: appear * (1 - fade), color, scale: 1 + (fails ? 0.5 * prog(frame, t - 14, 14) : 0) };
  };

  // Foerderband: wird langsamer, bleibt stehen
  const speed = (f: number) => interpolate(f, [auto + 30, pleite - 10], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <SceneLabel index={2} label="Industrie" />
      <Headline words={["Industrie", "unter", { text: "Druck.", color: COLORS.red }]} start={6} size={78} top={286} />

      {/* Hintergrund-Fabriken (Parallax) */}
      <div
        style={{
          position: "absolute",
          left: -20 - frame * 0.08,
          top: 900,
          opacity: 0.55 * (1 - prog(frame, strom, 20)) + 0.2,
        }}
      >
        <FactorySkyline width={1120} height={360} darkness={interpolate(frame, [0, duration], [0.05, 0.85])} smoke={1 - frame / (duration * 1.3)} parallax={frame} />
      </div>

      {/* Beat A – Karte mit Industriestandorten */}
      <Reveal start={0} end={strom} style={{ left: 200, top: 440 }} from="scale">
        <GermanyMap width={640} glow={0.3} dim={0.85} tilt={40} rotate={-5} depth={10} cityState={cityState} />
      </Reveal>
      <Reveal start={20} end={strom} style={{ left: 70, top: 1196 }}>
        <Kicker size={22}>Symbolische Darstellung · Industriezentren</Kicker>
      </Reveal>

      {/* Beat B – Strompreise */}
      <Reveal start={strom} end={auto} style={{ left: 70, top: 480 }} from="left">
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 30 }}>
          <IconBolt size={54} color={COLORS.gold} />
          <Kicker color={COLORS.white} size={34}>
            Industriestrom 2024 <span style={{ color: COLORS.grey }}>· Ø ct/kWh</span>
          </Kicker>
        </div>
        <HBarChart
          start={strom + 10}
          max={16}
          ticks={[0, 4, 8, 12, 16]}
          unit=" ct"
          decimals={0}
          barHeight={52}
          gap={26}
          items={elec.map((it) => ({ name: it.name, value: it.value, highlight: it.highlight, color: it.highlight ? COLORS.red : COLORS.grey }))}
        />
      </Reveal>
      <SourceTag ids={["vbw_energiepreise_2025"]} extra="Durchschnittswerte, nur grob vergleichbar" start={strom + 6} end={auto} />

      {/* Beat C – Autoindustrie */}
      <Reveal start={auto} end={pleite} style={{ left: 70, top: 500 }}>
        <Kicker color={COLORS.white} size={34}>
          Autoindustrie: Beschäftigte
        </Kicker>
        <Kicker size={26}>1. Halbjahr 2026 ggü. Vorjahr</Kicker>
        <div style={{ marginTop: 18 }}>
          <Counter to={-42300} start={auto + 12} dur={Math.max(46, cue(ID, "40.000") - auto - 12)} size={190} color={COLORS.red} />
        </div>
        <Kicker color={COLORS.gold} size={30} style={{ marginTop: 10 }}>
          Niedrigster Stand seit 2005
        </Kicker>
        <div style={{ marginTop: 90 }}>
          <ConveyorBelt width={900} speedCurve={speed} />
        </div>
      </Reveal>
      <SourceTag ids={["destatis_auto_2026"]} start={auto + 6} end={pleite} />

      {/* Beat D – Insolvenzen + Fabriktor */}
      <Reveal start={pleite} style={{ left: 70, top: 480 }}>
        <Kicker color={COLORS.white} size={34}>
          Unternehmensinsolvenzen 2025
        </Kicker>
        <div style={{ marginTop: 10 }}>
          <Counter from={18000} to={24064} start={pleite + 6} dur={60} size={190} color={COLORS.white} />
        </div>
        <Kicker color={COLORS.red} size={32}>
          +10,3 % · höchster Stand seit 2014
        </Kicker>
      </Reveal>
      <Reveal start={pleite + 4} style={{ left: 280, top: 800 }} from="scale">
        <FactoryGate close={gateClose} width={520} height={400} lightOn={1 - gateClose} />
      </Reveal>
      <SourceTag ids={["destatis_insolvenzen_2025"]} extra="beantragte Verfahren" start={pleite + 6} end={duration} />
    </AbsoluteFill>
  );
};
