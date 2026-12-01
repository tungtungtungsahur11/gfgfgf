import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Headline, Kicker, Panel, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { HBarChart } from "../components/charts";
import data from "../data/economy.json";

const ID = "stagnation";

export const Scene02Stagnation: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const usa = cue(ID, "USA") - 8;
  const inv = cue(ID, "Investitionen") - 8;
  const numCue = cue(ID, "0,2");
  const g = data.gdpGrowth2025.items;
  return (
    <AbsoluteFill>
      <SceneLabel index={1} label="Wachstum" />
      <Headline words={["Wachstum?", { text: "Fast", color: COLORS.white }, { text: "Stillstand.", color: COLORS.red }]} start={6} size={78} top={286} />

      {/* Beat A – Deutschland 2025 */}
      <Reveal start={10} end={usa} style={{ left: 70, top: 520 }}>
        <Kicker>Reales BIP-Wachstum Deutschland</Kicker>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, marginTop: 6 }}>
          <Counter to={0.2} decimals={1} sign suffix=" %" start={14} dur={Math.max(40, numCue - 14)} size={250} color={COLORS.red} />
        </div>
        <Kicker color={COLORS.white} size={34} style={{ marginTop: 4 }}>
          im Jahr 2025
        </Kicker>
        <div style={{ display: "flex", gap: 18, marginTop: 56 }}>
          {data.germanyRecentGrowth.items.map((it, i) => {
            const p = prog(frame, numCue + 10 + i * 10, 24);
            return (
              <Panel key={it.year} style={{ padding: "22px 30px", opacity: p, transform: `translateY(${(1 - p) * 20}px)`, minWidth: 330 }}>
                <div style={{ fontFamily: FONTS.body, fontSize: 24, fontWeight: 600, color: COLORS.grey }}>{it.year}</div>
                <div style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: it.value <= 0.2 ? COLORS.red : COLORS.white }}>
                  {it.value > 0 ? "+" : "±"}
                  {it.value.toFixed(1).replace(".", ",")} %
                </div>
                {it.note && <div style={{ fontFamily: FONTS.body, fontSize: 19, color: COLORS.grey, maxWidth: 300 }}>{it.note}</div>}
              </Panel>
            );
          })}
        </div>
      </Reveal>
      <SourceTag ids={["destatis_bip_2025", "destatis_revision_2026"]} extra="real, ggü. Vorjahr" start={20} end={usa} />

      {/* Beat B – Internationaler Vergleich */}
      <Reveal start={usa} end={inv} style={{ left: 70, top: 500 }} from="left">
        <Kicker color={COLORS.white} size={34} style={{ marginBottom: 34 }}>
          Reales BIP-Wachstum 2025 <span style={{ color: COLORS.grey }}>· in %</span>
        </Kicker>
        <HBarChart
          start={usa + 10}
          max={2.5}
          ticks={[0, 0.5, 1, 1.5, 2, 2.5]}
          unit=" %"
          valuePrefix={() => "+"}
          items={g.map((it) => ({
            name: it.name,
            value: it.value,
            highlight: it.highlight,
            color: it.name === "USA" ? COLORS.green : it.highlight ? COLORS.red : COLORS.grey,
          }))}
        />
      </Reveal>
      <SourceTag ids={["bea_gdp_2025", "eurostat_gdp_2025", "destatis_bip_2025"]} start={usa + 6} end={inv} />

      {/* Beat C – Investitionen */}
      <Reveal start={inv} style={{ left: 70, top: 520 }}>
        <Kicker color={COLORS.white} size={34}>
          Investitionen in Maschinen &amp; Anlagen
        </Kicker>
        <Kicker size={26} style={{ marginTop: 4 }}>
          Ausrüstungsinvestitionen 2025, real, ggü. Vorjahr
        </Kicker>
        <div style={{ marginTop: 20 }}>
          <Counter to={-2.3} decimals={1} suffix=" %" start={inv + 8} dur={50} size={220} color={COLORS.red} />
        </div>
        <FallingArrow start={inv + 14} />
      </Reveal>
      <SourceTag ids={["destatis_bip_2025"]} extra="preisbereinigt" start={inv + 6} end={duration} />
    </AbsoluteFill>
  );
};

const FallingArrow: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, 60, EASE.inOut);
  const len = 900;
  const d = "M20 40 C 220 50, 320 90, 420 170 S 640 330, 820 360";
  return (
    <svg width={900} height={420} style={{ marginTop: 10, overflow: "visible" }}>
      <path d={d} stroke={COLORS.red} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} style={{ filter: `drop-shadow(0 0 14px ${COLORS.red})` }} />
      <g opacity={interpolate(p, [0.85, 1], [0, 1], { extrapolateLeft: "clamp" })} transform="translate(820 360) rotate(12)">
        <path d="M-34 -22 L4 0 L-34 22" stroke={COLORS.red} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};
