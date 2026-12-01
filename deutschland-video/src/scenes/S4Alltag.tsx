import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { fmt, prog, springAt } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { HBarChart, LineChart } from "../components/charts";
import { Banknote, IconBolt, IconBread, IconHouse } from "../components/illustrations";
import data from "../data/economy.json";

const ID = "alltag";

/** „Und während Unternehmen kämpfen … Wohnen. Lebensmittel. Energie. Vieles ist teurer geworden." */
export const S4Alltag: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const kampf = 0;
  const geld = cue(ID, "spüren") - 8;
  const list = cue(ID, "Wohnen") - 6;
  const items = [cue(ID, "Wohnen"), cue(ID, "Lebensmittel"), cue(ID, "Energie")];
  const vieles = cue(ID, "Vieles") - 6;
  const shrink = prog(frame, cue(ID, "Geldbeutel") - 20, 40, EASE.inOut);
  const elec = data.industry.electricityPrice2024.items.filter((x) => x.name !== "EU-27");

  return (
    <AbsoluteFill>
      <SceneLabel index={3} label="Alltag" />

      {/* Beat 1 – Unternehmen kaempfen: Strompreis */}
      <Reveal start={kampf} end={geld} style={{ left: 70, top: 330 }} from="left">
        <Kicker color={COLORS.white} size={34}>
          Industriestrom 2024 <span style={{ color: COLORS.grey }}>· Ø ct/kWh</span>
        </Kicker>
        <div style={{ marginTop: 30 }}>
          <HBarChart start={kampf + 6} max={16} ticks={[0, 4, 8, 12, 16]} unit=" ct" decimals={0} barHeight={60} gap={24} stagger={6} items={elec.map((it) => ({ name: it.name, value: it.value, highlight: it.highlight, color: it.highlight ? COLORS.red : COLORS.grey }))} />
        </div>
        <Kicker size={28} style={{ marginTop: 10, color: COLORS.white }}>
          Fast doppelt so teuer wie in den USA.
        </Kicker>
      </Reveal>
      <SourceTag ids={["vbw_energiepreise_2025"]} start={kampf + 6} end={geld} />

      {/* Beat 2 – Geldbeutel: Kaufkraft */}
      <Reveal start={geld} end={list} style={{ left: 120, top: 360 }} from="scale">
        <Kicker color={COLORS.white} size={34}>
          Was 100 € aus 2020 heute wert sind
        </Kicker>
        <div style={{ marginTop: 28 }}>
          <Banknote width={820} visible={1 - shrink * 0.18} />
        </div>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 190, color: shrink > 0.5 ? COLORS.red : COLORS.white, letterSpacing: -7, marginTop: 24, fontVariantNumeric: "tabular-nums" }}>
          {fmt(interpolate(shrink, [0, 1], [100, 82]), 0)} €
        </div>
      </Reveal>
      <SourceTag ids={["destatis_vpi_2025"]} extra="Kaufkraft 2025, VPI 121,9" start={geld + 6} end={list} />

      {/* Beat 3 – Wohnen. Lebensmittel. Energie. (je ein Musikimpuls) */}
      {frame >= list - 2 && frame < vieles + 14 && (
        <div style={{ position: "absolute", top: 330, left: 70, width: 880, display: "flex", flexDirection: "column", gap: 26, opacity: 1 - prog(frame, vieles, 12) }}>
          {[
            { l: "WOHNEN", I: IconHouse, sub: "Mieten & Nebenkosten" },
            { l: "LEBENSMITTEL", I: IconBread, sub: "+36 % seit 2020" },
            { l: "ENERGIE", I: IconBolt, sub: "Strom, Gas, Heizen" },
          ].map((it, i) => {
            const s = springAt(frame, items[i] - 3, "pop");
            const active = frame >= items[i] - 3 && (i === 2 || frame < items[i + 1] - 3);
            return (
              <div
                key={it.l}
                style={{
                  height: 250,
                  borderRadius: 22,
                  display: "flex",
                  alignItems: "center",
                  gap: 36,
                  padding: "0 40px",
                  background: active ? "rgba(255,59,48,0.14)" : "rgba(255,255,255,0.03)",
                  border: `1.5px solid ${active ? COLORS.red : "rgba(245,245,245,0.1)"}`,
                  opacity: Math.min(1, s * 1.6),
                  transform: `translateX(${(1 - s) * (i % 2 ? 160 : -160)}px) scale(${active ? 1.03 : 0.97})`,
                }}
              >
                <it.I size={130} color={active ? COLORS.red : COLORS.white} />
                <div>
                  <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 64, color: COLORS.white, letterSpacing: -2, whiteSpace: "nowrap" }}>
                    {it.l} <span style={{ color: COLORS.red }}>↑</span>
                  </div>
                  <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 28, color: i === 1 ? COLORS.red : COLORS.grey }}>{it.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <SourceTag ids={["destatis_nahrungsmittel"]} extra="Nahrungsmittel 2025 vs. 2020" start={items[1]} end={vieles} />

      {/* Beat 4 – Vieles ist teurer geworden: VPI */}
      <Reveal start={vieles} style={{ left: 70, top: 330 }}>
        <Kicker color={COLORS.white} size={34}>
          Verbraucherpreise <span style={{ color: COLORS.grey }}>· Index 2020 = 100</span>
        </Kicker>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 150, color: COLORS.red, letterSpacing: -5, lineHeight: 1.05 }}>+21,9 %</div>
        <LineChart
          points={[
            { x: "2020", y: 100 },
            { x: "2021", y: 103.1 },
            { x: "2022", y: 110.2 },
            { x: "2023", y: 116.7 },
            { x: "2024", y: 119.3 },
            { x: "2025", y: 121.9 },
          ]}
          min={90}
          max={125}
          ticks={[90, 100, 110, 120]}
          baseline={100}
          start={vieles + 4}
          dur={50}
          width={900}
          height={420}
        />
      </Reveal>
      <SourceTag ids={["destatis_vpi_2025"]} extra="Jahresdurchschnitte" start={vieles + 6} end={duration} />
    </AbsoluteFill>
  );
};
