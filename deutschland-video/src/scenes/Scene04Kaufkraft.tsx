import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { fmt, prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Headline, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { LineChart, SplitBar } from "../components/charts";
import { Banknote, IconBolt, IconBread, IconHouse, ShoppingCart } from "../components/illustrations";
import data from "../data/economy.json";

const ID = "kaufkraft";

export const Scene04Kaufkraft: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const note = cue(ID, "Hundert") - 8;
  const wages = cue(ID, "Zwar") - 8;
  const tax = cue(ID, "doch") - 6;
  const food = data.purchasingPower.foodIndex.items;
  const shrink = prog(frame, cue(ID, "82") - 30, 50, EASE.inOut);

  return (
    <AbsoluteFill>
      <SceneLabel index={3} label="Kaufkraft" />
      <Headline words={["Der", "Alltag", "wird", { text: "teurer.", color: COLORS.red }]} start={6} size={78} top={286} />

      {/* Beat A – Einkaufswagen + Lebensmittelpreise */}
      <Reveal start={4} end={note} style={{ left: 70, top: 470 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ transform: `translateX(${interpolate(frame, [0, note], [-30, 10])}px)` }}>
            <ShoppingCart size={170} />
          </div>
          {[IconBread, IconHouse, IconBolt].map((Icon, i) => {
            const p = prog(frame, 16 + i * 8, 20);
            const bob = Math.sin(frame / 12 + i) * 4;
            return (
              <div key={i} style={{ opacity: p, transform: `translateY(${(1 - p) * 30 + bob}px)`, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <Icon size={66} color={COLORS.white} />
                <div style={{ color: COLORS.red, fontFamily: FONTS.display, fontWeight: 900, fontSize: 34, marginTop: -2 }}>↑</div>
              </div>
            );
          })}
        </div>
        <Kicker color={COLORS.white} size={32} style={{ marginTop: 26 }}>
          Nahrungsmittelpreise <span style={{ color: COLORS.grey }}>· Index 2020 = 100</span>
        </Kicker>
        <div style={{ position: "relative", marginTop: 6 }}>
          <LineChart
            points={food.map((f) => ({ x: f.year, y: f.value }))}
            min={80}
            max={140}
            ticks={[80, 100, 120, 140]}
            baseline={100}
            start={24}
            dur={note - 60}
            width={900}
            height={430}
          />
          <div
            style={{
              position: "absolute",
              right: 30,
              top: 0,
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: 76,
              color: COLORS.red,
              opacity: prog(frame, note - 40, 20),
            }}
          >
            +36 %
          </div>
        </div>
      </Reveal>
      <SourceTag ids={["destatis_nahrungsmittel"]} extra="Wert 2025: Jan.–Sep." start={20} end={note} />

      {/* Beat B – Kaufkraft eines 100-Euro-Scheins */}
      <Reveal start={note} end={wages} style={{ left: 120, top: 520 }} from="scale">
        <Kicker color={COLORS.white} size={34}>
          Was 100 € aus 2020 heute kaufen
        </Kicker>
        <div style={{ marginTop: 30 }}>
          <Banknote width={820} visible={1 - shrink * 0.18} />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 20, marginTop: 34 }}>
          <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 170, color: shrink > 0.5 ? COLORS.red : COLORS.white, letterSpacing: -6, fontVariantNumeric: "tabular-nums" }}>
            {fmt(interpolate(shrink, [0, 1], [100, 82]), 0)} €
          </div>
          <Kicker size={28}>Kaufkraft 2025</Kicker>
        </div>
      </Reveal>
      <SourceTag ids={["destatis_vpi_2025"]} extra="VPI 2025 = 121,9 (2020 = 100)" start={note + 6} end={wages} />

      {/* Beat C – Reallöhne */}
      <Reveal start={wages} end={tax} style={{ left: 70, top: 560 }}>
        <Kicker color={COLORS.white} size={34}>
          Reallöhne 2025
        </Kicker>
        <Counter to={1.9} decimals={1} sign suffix=" %" start={wages + 6} dur={30} size={230} color={COLORS.green} />
        <Kicker size={28}>Lohnzuwachs über der Inflation (2,2 %) – Niveau etwa wie 2019</Kicker>
      </Reveal>
      <SourceTag ids={["destatis_reallohn_2025"]} start={wages + 6} end={tax} />

      {/* Beat D – Steuern & Abgaben */}
      <Reveal start={tax} style={{ left: 70, top: 520 }}>
        <Kicker color={COLORS.white} size={34}>
          Von den Arbeitskosten gehen an den Staat
        </Kicker>
        <Kicker size={26}>Single ohne Kinder, Durchschnittslohn, 2025</Kicker>
        <div style={{ marginTop: 44 }}>
          <SplitBar share={0.493} start={tax + 6} width={900} leftLabel="Steuern & Sozialabgaben" rightLabel="Netto" />
        </div>
        <div style={{ display: "flex", gap: 40, marginTop: 64 }}>
          {data.purchasingPower.taxWedge2025.items
            .filter((x) => !x.highlight)
            .map((x, i) => {
              const p = prog(frame, tax + 40 + i * 8, 20);
              return (
                <div key={x.name} style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
                  <div style={{ fontFamily: FONTS.body, fontSize: 24, color: COLORS.grey, fontWeight: 600 }}>{x.name}</div>
                  <div style={{ fontFamily: FONTS.display, fontSize: 54, color: COLORS.white, fontWeight: 800 }}>{fmt(x.value, 1)} %</div>
                </div>
              );
            })}
        </div>
        <Kicker color={COLORS.gold} size={28} style={{ marginTop: 26, opacity: prog(frame, tax + 70, 20) }}>
          Deutschland: Platz 2 von 38 OECD-Ländern
        </Kicker>
      </Reveal>
      <SourceTag ids={["oecd_taxing_wages_2026"]} start={tax + 6} end={duration} />
    </AbsoluteFill>
  );
};
