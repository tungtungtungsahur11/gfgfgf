import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { fmt, prog } from "../lib/anim";
import { cue } from "../lib/timeline";
import { Headline, Kicker, Reveal, SceneLabel, SourceTag } from "../components/ui";
import data from "../data/economy.json";

const ID = "demografie";

/*
 * Schematische Altersstruktur (KEINE exakten Bevoelkerungszahlen):
 * Form "Pyramide" (1970er) -> "Glocke mit Babyboomer-Buckel" (2024) -> "Urne" (2070).
 * Breite je 5-Jahres-Altersgruppe, relativ. Im Video als "schematisch" gekennzeichnet.
 */
const BANDS = 20; // 0–4 ... 95–99
const shape = (stage: number, i: number) => {
  const age = i * 5;
  const pyramid = Math.max(0.08, 1 - age / 95) * 0.95 + (age >= 25 && age <= 30 ? -0.12 : 0);
  const bell = (() => {
    const boomer = Math.exp(-((age - 60) ** 2) / (2 * 9 ** 2)) * 0.38;
    const base = 0.62 - Math.max(0, age - 70) * 0.022;
    return Math.max(0.05, base + boomer);
  })();
  const urn = (() => {
    const base = 0.56 + Math.min(age, 70) * 0.0015 - Math.max(0, age - 75) * 0.024;
    return Math.max(0.06, base + Math.exp(-((age - 82) ** 2) / (2 * 6 ** 2)) * 0.12);
  })();
  if (stage <= 1) return interpolate(stage, [0, 1], [pyramid, bell]);
  return interpolate(stage, [1, 2], [bell, urn]);
};

export const Scene06Demografie: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const n33 = cue(ID, "33");
  const n2070 = cue(ID, "2070");
  const work = cue(ID, "Das") - 8;
  const stage = interpolate(frame, [16, n33 - 6, n2070 - 10, n2070 + 50], [0, 1, 1, 2], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE.inOut });
  const yearLabel = stage < 0.5 ? "1970er" : stage < 1.5 ? "2024" : "2070";
  const p2070 = prog(frame, n2070 - 10, 50, EASE.inOut);
  const oldShare = interpolate(p2070, [0, 1], [33, 61]);
  const ratioP = prog(frame, n33 - 30, 24);
  const wa = data.demography;

  return (
    <AbsoluteFill>
      <SceneLabel index={5} label="Demografie" />
      <Headline words={["Eine", "Gesellschaft", { text: "altert.", color: COLORS.gold }]} start={6} size={78} top={286} />

      {/* Beat A – Altersaufbau (schematisch) + Verhaeltnis */}
      <Reveal start={6} end={work} style={{ left: 50, top: 470 }}>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 64, color: stage > 1.5 ? COLORS.gold : COLORS.white, marginLeft: 30 }}>{yearLabel}</div>
        <svg width={520} height={500} viewBox="0 0 880 640">
          {Array.from({ length: BANDS }).map((_, i) => {
            const w = shape(stage, i) * 400;
            const y = 600 - (i + 1) * 29;
            const age = i * 5;
            const color = age >= 65 ? COLORS.gold : age >= 20 ? "#C9CCD1" : COLORS.grey;
            const op = age >= 65 ? 0.95 : 0.75;
            return (
              <g key={i}>
                <rect x={440 - w} y={y} width={Math.max(0, w - 4)} height={24} rx={3} fill={color} opacity={op} />
                <rect x={444} y={y} width={Math.max(0, w - 4)} height={24} rx={3} fill={color} opacity={op * 0.85} />
              </g>
            );
          })}
          <text x={4} y={630} fill={COLORS.grey} fontFamily={FONTS.body} fontSize={28}>
            0 J.
          </text>
          <text x={4} y={40} fill={COLORS.grey} fontFamily={FONTS.body} fontSize={28}>
            100
          </text>
        </svg>
        <div style={{ display: "flex", gap: 22, marginLeft: 30, fontFamily: FONTS.body, fontSize: 22, fontWeight: 600, color: COLORS.grey }}>
          <span><span style={{ color: COLORS.gold }}>■</span> 65+</span>
          <span><span style={{ color: "#C9CCD1" }}>■</span> 20–64</span>
          <span>schematisch</span>
        </div>
      </Reveal>
      <Reveal start={n33 - 30} end={work} style={{ left: 590, top: 520, width: 360 }}>
        <Kicker color={COLORS.white} size={28}>
          Menschen ab 67 je 100 im Alter 20–66
        </Kicker>
        <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: p2070 < 0.98 ? 190 : 120, whiteSpace: "nowrap", letterSpacing: -5, color: p2070 > 0.5 ? COLORS.red : COLORS.gold, fontVariantNumeric: "tabular-nums", lineHeight: 1.05, marginTop: 10 }}>
          {p2070 < 0.98 ? fmt(oldShare, 0) : "43–61"}
        </div>
        <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 52, color: COLORS.white }}>{p2070 > 0.5 ? "im Jahr 2070" : "heute"}</div>
        {p2070 > 0.5 && <Kicker size={22} style={{ marginTop: 8 }}>Spanne je nach Geburten, Lebenserwartung & Zuwanderung</Kicker>}
      </Reveal>
      <div style={{ position: "absolute", left: 90, top: 1090, opacity: ratioP * (1 - prog(frame, work, 14)) }}>
        <DotGrid filled={Math.round(oldShare)} start={n33 - 24} />
      </div>
      <SourceTag ids={["destatis_bev_2025"]} extra="16. kBV" start={n33 - 24} end={work} />

      {/* Beat C – Erwerbsbevoelkerung */}
      <Reveal start={work} style={{ left: 70, top: 480 }}>
        <Kicker color={COLORS.white} size={32}>
          Menschen im Erwerbsalter (20–66), Mio.
        </Kicker>
        <WorkforceBars start={work + 8} wa={wa} />
        <Kicker color={COLORS.green} size={30} style={{ marginTop: 30, opacity: prog(frame, cue(ID, "Zuwanderung") - 10, 20) }}>
          Wie stark der Rückgang ausfällt, hängt vor allem an der Zuwanderung.
        </Kicker>
      </Reveal>
      <SourceTag ids={["destatis_bev_2025"]} extra="16. koord. Bevölkerungsvorausberechnung" start={work + 6} end={duration} />
    </AbsoluteFill>
  );
};

const DotGrid: React.FC<{ filled: number; start: number }> = ({ filled, start }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(25, 26px)", gap: 8, marginTop: 0 }}>
      {Array.from({ length: 100 }).map((_, i) => {
        const p = prog(frame, start + i * 0.35, 12);
        const on = i < filled;
        return (
          <div
            key={i}
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              background: on ? (i >= 33 ? COLORS.red : COLORS.gold) : "#2A2F37",
              opacity: p,
              transform: `scale(${0.4 + 0.6 * p})`,
            }}
          />
        );
      })}
    </div>
  );
};

const WorkforceBars: React.FC<{ start: number; wa: typeof data.demography }> = ({ start, wa }) => {
  const frame = useCurrentFrame();
  const H = 420;
  const max = 60;
  const p1 = prog(frame, start, 40);
  const p2 = prog(frame, start + 24, 50);
  const bar = (v: number) => (v / max) * H;
  const label = (v: number, color: string) => (
    <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 48, color, fontVariantNumeric: "tabular-nums" }}>{fmt(v, 1)}</div>
  );
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 90, height: H + 120, marginTop: 20, paddingLeft: 40, position: "relative" }}>
      <div style={{ position: "absolute", left: 0, bottom: 56, width: 860, height: 2, background: "rgba(245,245,245,0.35)" }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        {label(wa.workingAge2024.value * p1, COLORS.white)}
        <div style={{ width: 200, height: bar(wa.workingAge2024.value) * p1, background: "linear-gradient(180deg,#E6E8EB,#9EA3AA)", borderRadius: "8px 8px 0 0" }} />
        <div style={{ fontFamily: FONTS.body, fontSize: 28, color: COLORS.grey, marginTop: 14, fontWeight: 600 }}>2024</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
          {label(wa.workingAge2070.low * p2, COLORS.red)}
          <span style={{ color: COLORS.grey, fontFamily: FONTS.display, fontSize: 40 }}>–</span>
          {label(wa.workingAge2070.high * p2, COLORS.green)}
        </div>
        <div style={{ position: "relative", width: 200, height: bar(wa.workingAge2070.high) * p2 }}>
          <div style={{ position: "absolute", bottom: 0, width: 200, height: bar(wa.workingAge2070.low) * p2, background: `linear-gradient(180deg, ${COLORS.red}, #8E241E)`, borderRadius: 0 }} />
          <div
            style={{
              position: "absolute",
              bottom: bar(wa.workingAge2070.low) * p2,
              width: 200,
              height: (bar(wa.workingAge2070.high) - bar(wa.workingAge2070.low)) * p2,
              background: `repeating-linear-gradient(45deg, ${COLORS.green}AA, ${COLORS.green}AA 10px, ${COLORS.green}55 10px, ${COLORS.green}55 20px)`,
              borderRadius: "8px 8px 0 0",
            }}
          />
        </div>
        <div style={{ fontFamily: FONTS.body, fontSize: 28, color: COLORS.grey, marginTop: 14, fontWeight: 600 }}>2070</div>
      </div>
      <div style={{ fontFamily: FONTS.body, fontSize: 22, color: COLORS.grey, maxWidth: 260, lineHeight: 1.35, paddingBottom: 70, opacity: p2 }}>
        <span style={{ color: COLORS.red }}>■</span> niedrige Zuwanderung
        <br />
        <span style={{ color: COLORS.green }}>■</span> hohe Zuwanderung
        <br />
        mittlere Variante: {fmt(wa.workingAge2070.mid, 1)}
      </div>
    </div>
  );
};
