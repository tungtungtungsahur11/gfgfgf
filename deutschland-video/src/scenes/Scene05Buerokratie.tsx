import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Headline, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { HBarChart } from "../components/charts";
import { PaperStack } from "../components/illustrations";
import data from "../data/economy.json";

const ID = "buerokratie";

export const Scene05Buerokratie: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const digital = cue(ID, "Bei") - 8;
  const costCue = cue(ID, "64");
  const stack = interpolate(frame, [10, digital], [0, 26], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.soft });
  const items = data.bureaucracy.digitalPublicServices.items;
  return (
    <AbsoluteFill>
      <SceneLabel index={4} label="Bürokratie" />
      <Headline words={["Formulare.", "Fristen.", { text: "Warten.", color: COLORS.red }]} start={6} stagger={8} size={78} top={286} />

      {/* Beat A – Formularstapel + Kosten */}
      <Reveal start={4} end={digital} style={{ left: 560, top: 640 }}>
        <PaperStack count={stack} width={360} />
      </Reveal>
      <Reveal start={costCue - 26} end={digital} style={{ left: 70, top: 560 }}>
        <Kicker color={COLORS.white} size={32}>
          Bürokratiekosten
          <br />
          der Wirtschaft
        </Kicker>
        <Counter to={64} start={costCue - 20} dur={46} size={190} color={COLORS.red} suffix="" style={{ marginTop: 14 }} />
        <Kicker color={COLORS.red} size={40} style={{ fontWeight: 800, marginTop: -6 }}>
          Mrd. € pro Jahr
        </Kicker>
        <Kicker size={24} style={{ marginTop: 40, maxWidth: 440 }}>
          nur Berichts- und Informationspflichten (Normenkontrollrat). ifo-Schätzung der gesamten entgangenen Wirtschaftsleistung: bis zu 146 Mrd. €/Jahr
        </Kicker>
      </Reveal>
      <SourceTag ids={["nkr_2025", "ifo_buerokratie_2024"]} start={costCue - 20} end={digital} />

      {/* Beat B – Digitale Verwaltung im Vergleich */}
      <Reveal start={digital} style={{ left: 70, top: 480 }} from="left">
        <Kicker color={COLORS.white} size={34}>
          Digitale Verwaltung für Bürger
        </Kicker>
        <Kicker size={26} style={{ marginBottom: 34 }}>
          EU-Score 0–100 · Digital Decade 2025
        </Kicker>
        <HBarChart
          start={digital + 10}
          max={100}
          ticks={[0, 25, 50, 75, 100]}
          decimals={1}
          barHeight={56}
          gap={30}
          items={items.map((it) => ({
            name: it.name,
            value: it.value,
            highlight: it.highlight,
            color: it.name === "Estland" ? COLORS.green : it.highlight ? COLORS.red : COLORS.grey,
          }))}
        />
        <LoadingBar start={digital + 50} />
      </Reveal>
      <SourceTag ids={["eu_digital_decade_2025"]} start={digital + 6} end={duration} />
    </AbsoluteFill>
  );
};

/** „Antrag in Bearbeitung" – bleibt stehen (Symbolbild) */
const LoadingBar: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, 18);
  const fill = interpolate(frame, [start, start + 80, start + 400], [0, 0.58, 0.62], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dots = ".".repeat(1 + (Math.floor(frame / 20) % 3));
  return (
    <div style={{ marginTop: 40, opacity: p, width: 900 }}>
      <div style={{ fontFamily: FONTS.body, fontSize: 24, color: COLORS.grey, fontWeight: 600, marginBottom: 10 }}>Antrag in Bearbeitung{dots}</div>
      <div style={{ height: 14, borderRadius: 7, background: "#1E2228", overflow: "hidden" }}>
        <div style={{ height: 14, width: `${fill * 100}%`, background: `repeating-linear-gradient(45deg, ${COLORS.grey}, ${COLORS.grey} 12px, #6E737B 12px, #6E737B 24px)`, backgroundPosition: `${frame}px 0` }} />
      </div>
    </div>
  );
};
