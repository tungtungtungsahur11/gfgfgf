import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { fmt, prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Counter, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import { HBarChart } from "../components/charts";
import { Bridge, PaperStack } from "../components/illustrations";
import data from "../data/economy.json";

const ID = "tiefer";

/** Schematische Altersstruktur (Form, keine exakten Zahlen) */
const shape = (stage: number, i: number) => {
  const age = i * 5;
  const bell = Math.max(0.05, 0.62 - Math.max(0, age - 70) * 0.022 + Math.exp(-((age - 60) ** 2) / (2 * 81)) * 0.38);
  const urn = Math.max(0.06, 0.56 + Math.min(age, 70) * 0.0015 - Math.max(0, age - 75) * 0.024 + Math.exp(-((age - 82) ** 2) / 72) * 0.12);
  return interpolate(stage, [0, 1], [bell, urn]);
};

/** Tunnel-Effekt: Gitterrahmen fliegen auf die Kamera zu („tiefer") */
const Tunnel: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, start, end - start, (t) => t);
  const fade = 1 - prog(frame, end - 10, 10);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      {Array.from({ length: 9 }).map((_, i) => {
        const z = ((i / 9 + p * 1.6) % 1) ** 2.2;
        const s = 0.1 + z * 3.2;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 540 - 300 * s,
              top: 860 - 480 * s,
              width: 600 * s,
              height: 960 * s,
              border: `${1 + z * 3}px solid rgba(255,59,48,${0.12 + 0.4 * (1 - z)})`,
              borderRadius: 8 * s,
              opacity: z < 0.98 ? 1 : 0,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** „Doch das Problem reicht tiefer. Marode Infrastruktur. Langsame Digitalisierung. Bürokratische Hürden. Und eine Gesellschaft, die immer älter wird." */
export const S5Tiefer: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const t1 = cue(ID, "Marode") - 8;
  const t2 = cue(ID, "Langsame") - 8;
  const t3 = cue(ID, "Bürokratische") - 8;
  const t4 = cue(ID, "Und") - 8;
  const tief = cue(ID, "tiefer");
  const zoom = 1 + prog(frame, tief - 10, t1 - tief + 10, EASE.in) * 2.6;
  const ds = data.bureaucracy.digitalPublicServices.items;
  const age = prog(frame, t4 + 20, 70, EASE.inOut);

  return (
    <AbsoluteFill>
      <SceneLabel index={4} label="Strukturprobleme" />
      {/* Beat 0 – tiefer: Kamerafahrt in die Tiefe */}
      {frame < t1 + 4 && (
        <>
          <Tunnel start={0} end={t1 + 4} />
          <div
            style={{
              position: "absolute",
              top: 760,
              left: 0,
              width: 1080,
              textAlign: "center",
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: 170,
              letterSpacing: -6,
              color: COLORS.white,
              transform: `scale(${zoom})`,
              opacity: (1 - prog(frame, t1 - 8, 10)) * prog(frame, tief - 14, 10),
              filter: zoom > 1.6 ? `blur(${(zoom - 1.6) * 6}px)` : undefined,
            }}
          >
            TIEFER<span style={{ color: COLORS.red }}>.</span>
          </div>
          <div style={{ position: "absolute", top: 600, left: 0, width: 1080, textAlign: "center", opacity: prog(frame, 2, 14) * (1 - prog(frame, tief - 4, 10)) }}>
            <Kicker color={COLORS.grey} size={44} style={{ fontWeight: 700 }}>
              Doch das Problem reicht …
            </Kicker>
          </div>
        </>
      )}

      {/* 1 – Marode Infrastruktur */}
      <Reveal start={t1} end={t2} style={{ left: 70, top: 320, width: 940 }} from="scale" dur={16}>
        <Kicker color={COLORS.red} size={36} style={{ fontWeight: 800, letterSpacing: 4 }}>
          01 · MARODE INFRASTRUKTUR
        </Kicker>
        <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 10 }}>
          <Counter to={4000} start={t1 + 2} dur={30} size={170} color={COLORS.white} suffix="+" />
        </div>
        <Kicker size={28}>Autobahnbrücken sanierungsbedürftig (von rund 28.000)</Kicker>
        <div style={{ marginTop: 40, marginLeft: -10 }}>
          <Bridge damage={prog(frame, t1, t2 - t1, EASE.out)} width={900} />
        </div>
      </Reveal>
      <SourceTag ids={["bmv_bruecken"]} start={t1 + 4} end={t2} />

      {/* 2 – Langsame Digitalisierung */}
      <Reveal start={t2} end={t3} style={{ left: 70, top: 320, width: 940 }} from="right" dur={14}>
        <Kicker color={COLORS.red} size={36} style={{ fontWeight: 800, letterSpacing: 4 }}>
          02 · LANGSAME DIGITALISIERUNG
        </Kicker>
        <Kicker size={28} style={{ marginBottom: 26 }}>
          Digitale Verwaltung für Bürger · Score 0–100 (2025)
        </Kicker>
        <HBarChart start={t2 + 4} max={100} ticks={[0, 50, 100]} decimals={1} barHeight={58} gap={20} stagger={5} items={ds.map((it) => ({ name: it.name, value: it.value, highlight: it.highlight, color: it.name === "Estland" ? COLORS.green : it.highlight ? COLORS.red : COLORS.grey }))} />
        <div style={{ marginTop: 26, width: 860 }}>
          <div style={{ fontFamily: FONTS.body, fontSize: 24, color: COLORS.grey, fontWeight: 600, marginBottom: 8 }}>Wird geladen{".".repeat(1 + (Math.floor(frame / 12) % 3))}</div>
          <div style={{ height: 12, borderRadius: 6, background: "#1E2228", overflow: "hidden" }}>
            <div style={{ height: 12, width: `${interpolate(frame, [t2, t2 + 30, t3], [0, 55, 58], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%`, background: COLORS.grey }} />
          </div>
        </div>
      </Reveal>
      <SourceTag ids={["eu_digital_decade_2025"]} start={t2 + 4} end={t3} />

      {/* 3 – Bürokratische Hürden */}
      <Reveal start={t3} end={t4} style={{ left: 70, top: 320, width: 940 }} from="left" dur={14}>
        <Kicker color={COLORS.red} size={36} style={{ fontWeight: 800, letterSpacing: 4 }}>
          03 · BÜROKRATISCHE HÜRDEN
        </Kicker>
        <div style={{ display: "flex", gap: 30, alignItems: "flex-start", marginTop: 10 }}>
          <div>
            <Counter to={64} start={t3 + 2} dur={26} size={190} color={COLORS.white} />
            <Kicker color={COLORS.white} size={40} style={{ fontWeight: 800 }}>
              Mrd. € pro Jahr
            </Kicker>
            <Kicker size={24} style={{ maxWidth: 380, marginTop: 10 }}>
              Bürokratiekosten der Wirtschaft (Berichts- und Informationspflichten)
            </Kicker>
          </div>
          <div style={{ marginTop: -40 }}>
            <PaperStack count={interpolate(frame, [t3, t4], [4, 30], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} width={360} />
          </div>
        </div>
      </Reveal>
      <SourceTag ids={["nkr_2025"]} start={t3 + 4} end={t4} />

      {/* 4 – Alternde Gesellschaft */}
      <Reveal start={t4} style={{ left: 70, top: 320, width: 940 }} from="bottom" dur={16}>
        <Kicker color={COLORS.gold} size={36} style={{ fontWeight: 800, letterSpacing: 4 }}>
          04 · ALTERNDE GESELLSCHAFT
        </Kicker>
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14 }}>
          <svg width={460} height={480} viewBox="0 0 880 640">
            {Array.from({ length: 20 }).map((_, i) => {
              const w = shape(age, i) * 400;
              const y = 600 - (i + 1) * 29;
              const color = i * 5 >= 65 ? COLORS.gold : i * 5 >= 20 ? "#C9CCD1" : COLORS.grey;
              return (
                <g key={i}>
                  <rect x={440 - w} y={y} width={Math.max(0, w - 4)} height={24} rx={3} fill={color} opacity={0.85} />
                  <rect x={444} y={y} width={Math.max(0, w - 4)} height={24} rx={3} fill={color} opacity={0.7} />
                </g>
              );
            })}
          </svg>
          <div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 150, letterSpacing: -5, color: age > 0.5 ? COLORS.red : COLORS.gold, whiteSpace: "nowrap", lineHeight: 1 }}>
              {age < 0.97 ? fmt(interpolate(age, [0, 1], [33, 61]), 0) : "bis 61"}
            </div>
            <Kicker color={COLORS.white} size={32} style={{ fontWeight: 800 }}>
              {age > 0.5 ? "im Jahr 2070" : "heute (2024)"}
            </Kicker>
            <Kicker size={24} style={{ marginTop: 10, maxWidth: 360 }}>
              Menschen ab 67 je 100 Personen im Alter 20–66 · 2070: 43–61 je nach Variante
            </Kicker>
          </div>
        </div>
        <Kicker size={22} style={{ marginTop: 6 }}>
          Altersaufbau schematisch
        </Kicker>
      </Reveal>
      <SourceTag ids={["destatis_bev_2025"]} extra="Vorausberechnung" start={t4 + 4} end={duration} />
    </AbsoluteFill>
  );
};
