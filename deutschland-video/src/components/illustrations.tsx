import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONTS } from "../config/design";
import { prog, rand } from "../lib/anim";

/* ------------------------------------------------------------ Fabriken -- */

/** Industrielle Silhouette mit Fenstern, Schornsteinen und Rauch.
 *  darkness 0..1 schaltet Fenster nacheinander aus, smoke 0..1 Rauchintensitaet. */
export const FactorySkyline: React.FC<{ width?: number; height?: number; darkness?: number; smoke?: number; parallax?: number }> = ({
  width = 1080,
  height = 420,
  darkness = 0,
  smoke = 1,
  parallax = 0,
}) => {
  const frame = useCurrentFrame();
  const buildings = [
    { x: 0, w: 170, h: 210, roof: "saw" },
    { x: 165, w: 120, h: 300, roof: "flat", chimney: 60 },
    { x: 280, w: 210, h: 240, roof: "saw" },
    { x: 485, w: 90, h: 360, roof: "flat", chimney: 30 },
    { x: 570, w: 230, h: 260, roof: "saw" },
    { x: 795, w: 130, h: 320, roof: "flat", chimney: 45 },
    { x: 920, w: 180, h: 230, roof: "saw" },
  ];
  let win = 0;
  return (
    <svg width={width} height={height} viewBox={`0 0 1080 ${height}`} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="factFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1A1E24" />
          <stop offset="1" stopColor="#0E1014" />
        </linearGradient>
        <filter id="smokeBlur">
          <feGaussianBlur stdDeviation={10} />
        </filter>
      </defs>
      {/* Rauch */}
      {buildings
        .filter((b) => b.chimney)
        .map((b, bi) =>
          Array.from({ length: 7 }).map((_, k) => {
            const life = ((frame * 0.6 + k * 24 + bi * 11) % 170) / 170;
            const cx = b.x + b.w / 2 + 10 + life * 90 + Math.sin(life * 6 + k) * 10 + parallax * 0.3;
            const cy = height - b.h - 70 - life * 200;
            return <circle key={`${bi}-${k}`} cx={cx} cy={cy} r={16 + life * 46} fill="#8A8F98" opacity={(1 - life) * 0.22 * smoke} filter="url(#smokeBlur)" />;
          }),
        )}
      {buildings.map((b, bi) => {
        const top = height - b.h;
        const roof =
          b.roof === "saw"
            ? Array.from({ length: Math.floor(b.w / 45) })
                .map((_, k) => `L${b.x + k * 45 + 30},${top - 34} L${b.x + k * 45 + 45},${top}`)
                .join(" ")
            : "";
        const d = `M${b.x},${height} L${b.x},${top} ${roof} L${b.x + b.w},${top} L${b.x + b.w},${height} Z`;
        const rows = Math.floor((b.h - 60) / 46);
        const cols = Math.floor((b.w - 24) / 34);
        return (
          <g key={bi}>
            {b.chimney && <rect x={b.x + b.w / 2} y={top - 110} width={22} height={112} fill="#15181D" />}
            <path d={d} fill="url(#factFill)" stroke="rgba(245,245,245,0.08)" strokeWidth={1.5} />
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => {
                win++;
                const threshold = rand(win * 7.7);
                const on = darkness < threshold ? 1 : 0;
                const flicker = 0.8 + 0.2 * Math.sin(frame / 9 + win);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={b.x + 14 + c * 34}
                    y={top + 26 + r * 46}
                    width={18}
                    height={24}
                    rx={2}
                    fill={on ? COLORS.gold : "#1C2026"}
                    opacity={on ? 0.75 * flicker : 1}
                  />
                );
              }),
            )}
          </g>
        );
      })}
      <rect x={0} y={height - 4} width={1080} height={4} fill="rgba(245,245,245,0.12)" />
    </svg>
  );
};

/** Produktionslinie: Kisten auf Foerderband, Geschwindigkeit 0..1 */
export const ConveyorBelt: React.FC<{ width?: number; speedCurve: (f: number) => number; tone?: string }> = ({ width = 860, speedCurve, tone = COLORS.gold }) => {
  const frame = useCurrentFrame();
  // Position integrieren (deterministisch): Summe der Geschwindigkeiten bis frame
  let pos = 0;
  for (let f = 0; f < frame; f += 2) pos += speedCurve(f) * 2 * 5;
  const boxes = 7;
  const spacing = width / (boxes - 1);
  return (
    <svg width={width} height={170} style={{ overflow: "visible" }}>
      <rect x={0} y={110} width={width} height={20} rx={10} fill="#1C2026" stroke="rgba(245,245,245,0.12)" />
      {Array.from({ length: 18 }).map((_, i) => {
        const x = ((i * (width / 17) - (pos % (width / 17)) + width) % width) + 0;
        return <circle key={i} cx={x} cy={120} r={6} fill="#2C313A" />;
      })}
      {Array.from({ length: boxes }).map((_, i) => {
        const x = ((i * spacing + pos) % (width + spacing)) - spacing / 2;
        return (
          <g key={i} transform={`translate(${x} 38)`}>
            <rect width={66} height={66} rx={6} fill={tone} opacity={0.85} />
            <rect x={6} y={6} width={54} height={14} rx={3} fill="#0B0D10" opacity={0.35} />
          </g>
        );
      })}
      {/* Roboterarm */}
      <g transform={`translate(${width * 0.55} 0)`}>
        <rect x={-14} y={-90} width={28} height={70} fill="#2A2F37" />
        <g transform={`rotate(${Math.sin(frame / 14) * 25 * speedCurve(frame)} 0 -20)`}>
          <rect x={-10} y={-20} width={20} height={60} rx={6} fill="#3A404A" />
          <rect x={-22} y={36} width={44} height={10} rx={3} fill={COLORS.grey} />
        </g>
      </g>
    </svg>
  );
};

/** Rolltor, das sich schliesst (0 = offen, 1 = geschlossen) */
export const FactoryGate: React.FC<{ close: number; width?: number; height?: number; lightOn?: number }> = ({ close, width = 520, height = 440, lightOn = 1 }) => {
  const slatH = 26;
  const doorH = (height - 80) * close;
  return (
    <svg width={width} height={height}>
      <rect x={0} y={0} width={width} height={height} rx={8} fill="#14171C" stroke="rgba(245,245,245,0.14)" strokeWidth={2} />
      {/* Halle innen (Licht) */}
      <rect x={40} y={60} width={width - 80} height={height - 80} fill={interpolateColors(lightOn, [0, 1], ["#0B0D10", "#3A3016"])} />
      <ellipse cx={width / 2} cy={height - 40} rx={(width - 80) / 2} ry={40} fill={COLORS.gold} opacity={0.25 * lightOn} />
      {/* Tor-Lamellen */}
      <g>
        <clipPath id="gateClip">
          <rect x={40} y={60} width={width - 80} height={doorH} />
        </clipPath>
        <g clipPath="url(#gateClip)">
          {Array.from({ length: Math.ceil((height - 80) / slatH) + 1 }).map((_, i) => (
            <rect key={i} x={40} y={60 + doorH - (i + 1) * slatH} width={width - 80} height={slatH - 3} fill="#2A2F37" />
          ))}
        </g>
      </g>
      <rect x={30} y={40} width={width - 60} height={24} rx={4} fill="#22262D" />
      {/* Warnlicht */}
      <circle cx={width - 60} cy={24} r={10} fill={COLORS.red} opacity={close > 0.05 && close < 0.99 ? 0.4 + 0.6 * Math.abs(Math.sin(close * 30)) : close >= 0.99 ? 1 : 0.2} />
    </svg>
  );
};

/* ------------------------------------------------------------ Alltag ---- */

export const ShoppingCart: React.FC<{ size?: number; color?: string }> = ({ size = 260, color = COLORS.white }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 100 80" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8 H16 L26 54 H80 L90 20 H20" />
    <circle cx={32} cy={68} r={6} />
    <circle cx={74} cy={68} r={6} />
    <path d="M30 32 H84 M28 43 H82" opacity={0.4} />
  </svg>
);

export const IconBread: React.FC<{ size?: number; color?: string }> = ({ size = 70, color = COLORS.white }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={2.6} strokeLinejoin="round">
    <path d="M8 22c0-7 7-12 16-12s16 5 16 12c0 2-2 3-3 3v13H11V25c-1 0-3-1-3-3z" />
    <path d="M18 16l-2 6M26 15l-2 6M33 17l-2 5" opacity={0.6} />
  </svg>
);
export const IconHouse: React.FC<{ size?: number; color?: string }> = ({ size = 70, color = COLORS.white }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={2.6} strokeLinejoin="round">
    <path d="M6 22L24 7l18 15M11 19v21h26V19" />
    <path d="M20 40V28h8v12" />
  </svg>
);
export const IconBolt: React.FC<{ size?: number; color?: string }> = ({ size = 70, color = COLORS.white }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={2.6} strokeLinejoin="round">
    <path d="M27 4L10 27h12l-3 17 18-24H25z" />
  </svg>
);
export const IconWifi: React.FC<{ size?: number; color?: string; level?: number }> = ({ size = 70, color = COLORS.white, level = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round">
    <path d="M6 18c10-9 26-9 36 0" opacity={level > 0.75 ? 1 : 0.2} />
    <path d="M12 25c7-6 17-6 24 0" opacity={level > 0.5 ? 1 : 0.2} />
    <path d="M18 32c4-3 8-3 12 0" opacity={level > 0.25 ? 1 : 0.2} />
    <circle cx={24} cy={38} r={2.5} fill={color} />
  </svg>
);

/** 100-Euro-Schein, dessen Wert schrumpft (value 0..1 = sichtbarer Anteil) */
export const Banknote: React.FC<{ width?: number; visible: number; label?: string }> = ({ width = 760, visible, label = "100" }) => {
  const h = width * 0.5;
  return (
    <div style={{ position: "relative", width, height: h }}>
      {/* Geisterbild des urspruenglichen Werts */}
      <div style={{ position: "absolute", inset: 0, border: `2px dashed rgba(245,245,245,0.25)`, borderRadius: 18 }} />
      <div style={{ position: "absolute", left: 0, top: 0, height: h, width: width * visible, overflow: "hidden", borderRadius: "18px 0 0 18px" }}>
        <svg width={width} height={h} viewBox="0 0 200 100">
          <defs>
            <linearGradient id="note" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#3F6B4A" />
              <stop offset="1" stopColor="#24402C" />
            </linearGradient>
            <pattern id="guilloche" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M0 4 Q2 0 4 4 T8 4" stroke="rgba(255,255,255,0.12)" fill="none" strokeWidth={0.6} />
            </pattern>
          </defs>
          <rect width={200} height={100} rx={9} fill="url(#note)" />
          <rect width={200} height={100} rx={9} fill="url(#guilloche)" />
          <circle cx={150} cy={50} r={30} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={1.2} />
          <circle cx={150} cy={50} r={22} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
          <text x={14} y={34} fill="#F5F5F5" fontFamily={FONTS.display} fontWeight={800} fontSize={26}>
            {label}
          </text>
          <text x={14} y={88} fill="rgba(245,245,245,0.8)" fontFamily={FONTS.display} fontWeight={700} fontSize={11} letterSpacing={2}>
            EURO
          </text>
          <text x={186} y={88} textAnchor="end" fill="rgba(245,245,245,0.8)" fontFamily={FONTS.display} fontWeight={800} fontSize={18}>
            €
          </text>
        </svg>
      </div>
      {/* Bruchkante */}
      {visible < 0.999 && (
        <div style={{ position: "absolute", left: width * visible - 2, top: 0, height: h, width: 4, background: COLORS.red, boxShadow: `0 0 24px ${COLORS.red}` }} />
      )}
    </div>
  );
};

/** Wachsender Formularstapel */
export const PaperStack: React.FC<{ count: number; maxCount?: number; width?: number }> = ({ count, maxCount = 40, width = 380 }) => {
  const frame = useCurrentFrame();
  const n = Math.floor(count);
  const frac = count - n;
  const sheets = Array.from({ length: Math.min(n + 1, maxCount) });
  return (
    <div style={{ position: "relative", width, height: 560 }}>
      {sheets.map((_, i) => {
        const isFalling = i === n;
        const y = 540 - i * 12 - 60;
        const fallY = isFalling ? interpolate(frac, [0, 1], [-300, 0], { easing: EASE.in }) : 0;
        const rot = (rand(i * 3.3) - 0.5) * 7 + (isFalling ? (1 - frac) * 12 : 0);
        const dx = (rand(i * 9.1) - 0.5) * 26;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 20 + dx,
              top: y + fallY,
              width: width - 40,
              height: 64,
              background: i % 5 === 4 ? "#E9E3D2" : "#F1EEE6",
              borderRadius: 4,
              transform: `rotate(${rot}deg)`,
              boxShadow: "0 6px 14px rgba(0,0,0,0.5)",
              opacity: isFalling ? frac * 1.5 : 1,
            }}
          >
            <div style={{ position: "absolute", left: 18, top: 14, width: "55%", height: 6, background: "#B9B4A6", borderRadius: 3 }} />
            <div style={{ position: "absolute", left: 18, top: 30, width: "75%", height: 5, background: "#D3CEC1", borderRadius: 3 }} />
            {i % 4 === 1 && <div style={{ position: "absolute", right: 18, top: 12, width: 40, height: 40, borderRadius: 20, border: `3px solid ${COLORS.red}`, opacity: 0.6, transform: `rotate(${frame % 3}deg)` }} />}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------- Infrastruktur -- */

/** Bruecke mit wachsenden Rissen und leichter Absenkung */
export const Bridge: React.FC<{ damage: number; width?: number }> = ({ damage, width = 900 }) => {
  const sag = damage * 18;
  const deckY = 210 + sag;
  const cracks = [
    "M300 212 l12 26 l-8 18 l14 22",
    "M470 214 l-10 30 l12 16 l-6 24",
    "M620 212 l8 22 l-12 20",
    "M380 300 l18 40 l-6 30",
    "M560 300 l-14 44 l10 26",
  ];
  return (
    <svg width={width} height={460} viewBox="0 0 900 460" style={{ overflow: "visible" }}>
      {/* Wasser */}
      {Array.from({ length: 5 }).map((_, i) => (
        <path key={i} d={`M0 ${410 + i * 12} Q 225 ${400 + i * 12} 450 ${410 + i * 12} T 900 ${410 + i * 12}`} stroke="rgba(138,143,152,0.18)" strokeWidth={2} fill="none" />
      ))}
      {/* Pfeiler */}
      {[230, 450, 670].map((x, i) => (
        <rect key={i} x={x - 28} y={deckY + 30 - (i === 1 ? sag * 0.3 : 0)} width={56} height={400 - deckY} fill="#1D2127" stroke="rgba(245,245,245,0.12)" />
      ))}
      {/* Boegen */}
      <path d={`M0 ${deckY + 34} Q 115 ${deckY + 170} 230 ${deckY + 34} Q 340 ${deckY + 170} 450 ${deckY + 34 + sag * 0.3} Q 560 ${deckY + 170} 670 ${deckY + 34} Q 785 ${deckY + 170} 900 ${deckY + 34}`} stroke="#2E333B" strokeWidth={10} fill="none" />
      {/* Fahrbahn */}
      <path d={`M0 210 Q 450 ${210 + sag * 2} 900 210 L900 244 Q 450 ${244 + sag * 2} 0 244 Z`} fill="#262B33" stroke="rgba(245,245,245,0.2)" />
      <path d={`M0 227 Q 450 ${227 + sag * 2} 900 227`} stroke={COLORS.white} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="26 22" fill="none" />
      {/* Gelaender */}
      {Array.from({ length: 31 }).map((_, i) => (
        <line key={i} x1={i * 30} x2={i * 30} y1={210 + Math.sin((i / 30) * Math.PI) * sag * 2} y2={180 + Math.sin((i / 30) * Math.PI) * sag * 2} stroke="#3A404A" strokeWidth={3} />
      ))}
      {/* Risse */}
      {cracks.map((d, i) => {
        const p = interpolate(damage, [i * 0.15, i * 0.15 + 0.35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return <path key={i} d={d} stroke={COLORS.red} strokeWidth={3.5} fill="none" strokeDasharray={140} strokeDashoffset={140 * (1 - p)} style={{ filter: `drop-shadow(0 0 6px ${COLORS.red})` }} />;
      })}
      {/* Warnschild */}
      <g transform={`translate(780 ${120 + sag})`} opacity={interpolate(damage, [0.5, 0.7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
        <path d="M0 -40 L38 26 L-38 26 Z" fill="none" stroke={COLORS.red} strokeWidth={5} strokeLinejoin="round" />
        <text x={0} y={18} textAnchor="middle" fill={COLORS.red} fontFamily={FONTS.display} fontWeight={900} fontSize={40}>
          !
        </text>
      </g>
    </svg>
  );
};

/** Zug, der verspaetet stockend faehrt */
export const Train: React.FC<{ x: number; width?: number }> = ({ x, width = 520 }) => (
  <svg width={width} height={120} viewBox="0 0 520 120" style={{ position: "absolute", left: x, overflow: "visible" }}>
    <path d="M10 30 Q10 10 40 10 H470 Q510 14 516 70 V90 H10 Z" fill="#E9EBEE" />
    <rect x={10} y={68} width={506} height={10} fill={COLORS.red} />
    {Array.from({ length: 9 }).map((_, i) => (
      <rect key={i} x={40 + i * 48} y={26} width={34} height={26} rx={4} fill="#1D2127" />
    ))}
    <path d="M462 22 H498 Q508 30 510 52 H462 Z" fill="#1D2127" />
    {[70, 130, 380, 440].map((cx) => (
      <circle key={cx} cx={cx} cy={98} r={12} fill="#2A2F37" />
    ))}
  </svg>
);

/** Schulgebaeude (sanierungsbeduerftig) */
export const School: React.FC<{ decay: number; width?: number }> = ({ decay, width = 420 }) => (
  <svg width={width} height={width * 0.75} viewBox="0 0 400 300">
    <path d="M20 120 L200 30 L380 120" fill="none" stroke="#3A404A" strokeWidth={6} />
    <rect x={40} y={118} width={320} height={170} fill="#1A1E24" stroke="rgba(245,245,245,0.15)" />
    <rect x={170} y={200} width={60} height={88} fill="#0E1014" />
    {Array.from({ length: 6 }).map((_, i) => (
      <rect key={i} x={62 + (i % 3) * 36 + (i >= 3 ? 196 : 0)} y={142 + (i % 2) * 0} width={24} height={30} fill={rand(i * 4.2) < decay ? "#2A2F37" : COLORS.gold} opacity={0.75} />
    ))}
    <rect x={150} y={70} width={100} height={22} fill="#1A1E24" />
    <text x={200} y={87} textAnchor="middle" fontFamily={FONTS.display} fontWeight={800} fontSize={16} fill={COLORS.grey} letterSpacing={3}>
      SCHULE
    </text>
    {/* Risse / Abplatzungen */}
    <path d="M90 230 l14 18 l-6 22" stroke={COLORS.red} strokeWidth={3} fill="none" opacity={decay} />
    <path d="M300 190 l-12 26 l8 20" stroke={COLORS.red} strokeWidth={3} fill="none" opacity={decay} />
    {/* Bauzaun */}
    <g opacity={decay}>
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x={20 + i * 46} y={262} width={40} height={30} fill="none" stroke="#C9A227" strokeWidth={2} />
      ))}
    </g>
  </svg>
);

/** Personen-Raster (fuer Verhaeltnis Erwerbstaetige / Rentner) */
export const PeopleGrid: React.FC<{ count: number; highlight: number; cols?: number; size?: number; color?: string; highlightColor?: string; startFrame: number; stagger?: number }> = ({
  count,
  highlight,
  cols = 10,
  size = 34,
  color = "#3A404A",
  highlightColor = COLORS.gold,
  startFrame,
  stagger = 0.6,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap: size * 0.45 }}>
      {Array.from({ length: count }).map((_, i) => {
        const p = prog(frame, startFrame + i * stagger, 14);
        const hl = i < highlight;
        return (
          <svg key={i} width={size} height={size * 1.25} viewBox="0 0 20 25" style={{ opacity: p, transform: `scale(${0.6 + 0.4 * p})` }}>
            <circle cx={10} cy={6} r={5} fill={hl ? highlightColor : color} />
            <path d="M2 25 Q2 13 10 13 Q18 13 18 25 Z" fill={hl ? highlightColor : color} />
          </svg>
        );
      })}
    </div>
  );
};
