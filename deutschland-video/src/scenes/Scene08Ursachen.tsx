import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, springAt } from "../lib/anim";
import { Headline, Kicker, SceneLabel } from "../components/ui";

export const CAUSES = [
  "Investitions-\nrückstand",
  "Energie-\nabhängigkeit",
  "Geopolitische\nKrisen",
  "Demografischer\nWandel",
  "Globale\nKonkurrenz",
  "Bürokratische\nHürden",
  "Technologischer\nStrukturwandel",
  "Fehlentscheidungen\nmehrerer Regierungen",
];

export const causeNodeFrame = (i: number, duration: number) => 26 + i * Math.min(42, (duration - 120) / CAUSES.length);

export const Scene08Ursachen: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const cx = 540;
  const cy = 860;
  const R = 340;
  const rot = interpolate(frame, [0, duration], [-8, 8]);
  const nodes = CAUSES.map((label, i) => {
    const a = ((i / CAUSES.length) * 360 + rot - 90) * (Math.PI / 180);
    return { label, x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 0.86, t: causeNodeFrame(i, duration) };
  });
  const centerP = springAt(frame, 8, "smooth");
  const pulse = 1 + 0.03 * Math.sin(frame / 10);
  return (
    <AbsoluteFill>
      <SceneLabel index={7} label="Ursachen" />
      <Headline words={["Warum", "ist", "es", "so", { text: "weit", color: COLORS.white }, { text: "gekommen?", color: COLORS.gold }]} start={4} stagger={4} size={72} top={286} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {/* Speichen */}
        {nodes.map((n, i) => {
          const p = prog(frame, n.t - 6, 24, EASE.out);
          return <line key={`s${i}`} x1={cx} y1={cy} x2={cx + (n.x - cx) * p} y2={cy + (n.y - cy) * p} stroke="rgba(212,175,55,0.35)" strokeWidth={2} />;
        })}
        {/* Querverbindungen: das Zusammenspiel */}
        {nodes.map((n, i) => {
          const m = nodes[(i + 1) % nodes.length];
          const k = nodes[(i + 3) % nodes.length];
          const p = prog(frame, Math.max(n.t, m.t) + 10, 30);
          const p2 = prog(frame, nodes[nodes.length - 1].t + 20 + i * 4, 40);
          return (
            <g key={`c${i}`}>
              <line x1={n.x} y1={n.y} x2={n.x + (m.x - n.x) * p} y2={n.y + (m.y - n.y) * p} stroke="rgba(255,59,48,0.45)" strokeWidth={2} />
              <line x1={n.x} y1={n.y} x2={n.x + (k.x - n.x) * p2} y2={n.y + (k.y - n.y) * p2} stroke="rgba(255,59,48,0.22)" strokeWidth={1.5} strokeDasharray="6 8" />
            </g>
          );
        })}
        {/* Zentrum */}
        <g transform={`translate(${cx} ${cy}) scale(${centerP * pulse})`}>
          <circle r={118} fill="rgba(212,175,55,0.08)" />
          <circle r={92} fill="#14171C" stroke={COLORS.gold} strokeWidth={3} />
          <text textAnchor="middle" y={10} fill={COLORS.white} fontFamily={FONTS.display} fontWeight={800} fontSize={23} letterSpacing={1}>
            DEUTSCHLAND
          </text>
        </g>
      </svg>
      {nodes.map((n, i) => {
        const s = springAt(frame, n.t, "pop");
        const lines = n.label.split("\n");
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: n.x - 150,
              top: n.y - 50,
              width: 300,
              height: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: Math.min(1, s * 1.5),
              transform: `scale(${0.6 + 0.4 * s})`,
            }}
          >
            <div
              style={{
                background: "rgba(20,23,28,0.92)",
                border: `1.5px solid ${i === CAUSES.length - 1 ? COLORS.red : "rgba(245,245,245,0.22)"}`,
                borderRadius: 16,
                padding: "12px 18px",
                textAlign: "center",
                fontFamily: FONTS.body,
                fontWeight: 700,
                fontSize: 25,
                lineHeight: 1.15,
                color: COLORS.white,
                boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
              }}
            >
              {lines.map((l, k) => (
                <div key={k} style={{ color: k === 1 && i === CAUSES.length - 1 ? COLORS.grey : undefined, fontSize: k === 1 && i === CAUSES.length - 1 ? 20 : undefined }}>
                  {l}
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 70, top: 1292, opacity: prog(frame, nodes[nodes.length - 1].t + 30, 24) }}>
        <Kicker size={26}>Über Jahrzehnte gewachsen – über Parteigrenzen hinweg.</Kicker>
      </div>
    </AbsoluteFill>
  );
};
