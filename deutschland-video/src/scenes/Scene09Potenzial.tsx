import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, springAt } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Headline, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { DeclineCurve, GermanyMap } from "../components/GermanyMap";

const ID = "potenzial";

const TILES: { title: string; value?: string; sub?: string; icon: string; tone?: string }[] = [
  { title: "Forschung & Entwicklung", value: "3,17 %", sub: "des BIP (2024) – Rekord seit 1995", icon: "◎", tone: COLORS.green },
  { title: "Erneuerbare Energien", value: "55,1 %", sub: "des Stromverbrauchs (2025)", icon: "☀", tone: COLORS.green },
  { title: "Mittelstand", sub: "Tausende „Hidden Champions“", icon: "▣" },
  { title: "Ingenieurwesen", sub: "Maschinen- & Anlagenbau", icon: "⚙" },
  { title: "Qualifizierte Fachkräfte", sub: "Duale Ausbildung", icon: "◆" },
  { title: "Digitalisierung & KI", sub: "Industrielle Anwendungen", icon: "◇" },
];

export const Scene09Potenzial: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const grid = cue(ID, "In") - 10;
  const question = cue(ID, "entscheidende") - 16;
  const zoomOut = prog(frame, 0, grid, EASE.inOut);
  const mapScale = interpolate(zoomOut, [0, 1], [1.25, 0.72]);
  const arrowP = prog(frame, 70, 60, EASE.out);

  return (
    <AbsoluteFill>
      <SceneLabel index={8} label="Potenzial" color={COLORS.green} />
      <Headline words={["Nicht", "am", { text: "Ende.", color: COLORS.green }]} start={cue(ID, "nicht") - 8} size={110} top={292} weight={900} exitAt={question} />

      {/* Beat A – Kurve stoppt, Kamera zoomt heraus */}
      <Reveal start={0} end={grid} style={{ left: 0, top: 440, width: 1080, height: 820 }} from="scale">
        <div style={{ position: "absolute", left: 130, top: 0, transform: `scale(${mapScale})`, transformOrigin: "50% 45%" }}>
          <GermanyMap width={820} glow={0.25 + 0.5 * zoomOut} dim={0.65 - 0.35 * zoomOut} tilt={30} rotate={-5} showNeighbours={zoomOut} depth={12} />
        </div>
        <div style={{ position: "absolute", left: 110, top: 160 }}>
          <DeclineCurve start={-120} dur={170} width={860} height={430} stopAt={0.7} />
          {/* gruene Gegenbewegung ab dem Stopp-Punkt */}
          <svg width={860} height={430} style={{ position: "absolute", overflow: "visible" }}>
            <path
              d="M600 260 C 660 250, 700 200, 740 150 S 800 60, 840 30"
              stroke={COLORS.green}
              strokeWidth={8}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={360}
              strokeDashoffset={360 * (1 - arrowP)}
              style={{ filter: `drop-shadow(0 0 14px ${COLORS.green})` }}
            />
          </svg>
        </div>
        <div style={{ position: "absolute", left: 70, top: 700, opacity: prog(frame, 60, 20) }}>
          <div style={{ display: "inline-flex", gap: 12, alignItems: "center", background: "rgba(52,199,89,0.12)", border: `1px solid ${COLORS.green}66`, borderRadius: 40, padding: "10px 22px" }}>
            <span style={{ color: COLORS.green, fontFamily: FONTS.display, fontWeight: 800, fontSize: 30 }}>+0,2 %</span>
            <span style={{ color: COLORS.white, fontFamily: FONTS.body, fontWeight: 600, fontSize: 24 }}>BIP Q3 2026 ggü. Vorquartal – erste Signale</span>
          </div>
        </div>
      </Reveal>
      <SourceTag ids={["destatis_q3_2026"]} start={60} end={grid} />

      {/* Beat B – Potenziale */}
      <Reveal start={grid} end={question} style={{ left: 70, top: 470 }}>
        <div style={{ display: "grid", gridTemplateColumns: "430px 430px", gap: 20 }}>
          {TILES.map((t, i) => {
            const s = springAt(frame, grid + 6 + i * 14, "snappy");
            const big = Boolean(t.value);
            return (
              <div
                key={t.title}
                style={{
                  height: big ? 270 : 190,
                  gridColumn: "auto",
                  background: big ? "linear-gradient(160deg, rgba(52,199,89,0.16), rgba(52,199,89,0.03))" : "rgba(255,255,255,0.035)",
                  border: `1px solid ${big ? COLORS.green + "66" : "rgba(245,245,245,0.1)"}`,
                  borderRadius: 20,
                  padding: "22px 26px",
                  opacity: Math.min(1, s * 1.4),
                  transform: `translateY(${(1 - s) * 40}px)`,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ fontSize: 40, color: t.tone ?? COLORS.gold, lineHeight: 1 }}>{t.icon}</div>
                <div>
                  {t.value && <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 84, color: COLORS.green, letterSpacing: -3, lineHeight: 1 }}>{t.value}</div>}
                  <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 32, color: COLORS.white, marginTop: 6 }}>{t.title}</div>
                  {t.sub && <div style={{ fontFamily: FONTS.body, fontWeight: 500, fontSize: 22, color: COLORS.grey, marginTop: 4 }}>{t.sub}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </Reveal>
      <SourceTag ids={["destatis_fue_2024", "uba_ee_2025"]} start={grid + 6} end={question} />

      {/* Beat C – Die entscheidende Frage */}
      <Reveal start={question} style={{ left: 70, top: 560, width: 880 }}>
        <Kicker color={COLORS.grey} size={40}>
          Die entscheidende Frage:
        </Kicker>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 118, color: COLORS.white, letterSpacing: -4, lineHeight: 1.0, marginTop: 20 }}>
          Gelingen die Reformen <span style={{ color: COLORS.gold }}>rechtzeitig?</span>
        </div>
        <ClockBar start={question + 20} />
      </Reveal>
    </AbsoluteFill>
  );
};

const ClockBar: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, 200, (t) => t);
  return (
    <div style={{ marginTop: 70, width: 880 }}>
      <div style={{ height: 6, background: "#22262D", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${p * 100}%`, height: 6, background: `linear-gradient(90deg, ${COLORS.gold}, ${COLORS.red})` }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontFamily: FONTS.body, fontSize: 22, color: COLORS.grey, fontWeight: 600 }}>
        <span>heute</span>
        <span>Zeit für Reformen</span>
      </div>
    </div>
  );
};
