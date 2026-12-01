import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { COLORS, TRANSITION, VIDEO } from "./config/design";
import { ensureFonts } from "./lib/fonts";
import { cue, sceneById, timeline } from "./lib/timeline";
import { Background, FilmGrain, GrainPreload, SceneShell, Vignette } from "./components/layers";
import { Subtitles } from "./components/Subtitles";
import { S1Hook } from "./scenes/S1Hook";
import { S2Einst } from "./scenes/S2Einst";
import { S3Industrie } from "./scenes/S3Industrie";
import { S4Alltag } from "./scenes/S4Alltag";
import { S5Tiefer } from "./scenes/S5Tiefer";
import { S6Ursachen } from "./scenes/S6Ursachen";
import { S7Wendung } from "./scenes/S7Wendung";
import { S8Frage } from "./scenes/S8Frage";
import music from "./data/music.json";

ensureFonts();

const SCENES: { id: string; Comp: React.FC<{ duration: number }>; enter?: "wipe" | "zoom" | "fade" | "none" }[] = [
  { id: "hook", Comp: S1Hook, enter: "none" },
  { id: "vergangenheit", Comp: S2Einst, enter: "zoom" },
  { id: "industrie", Comp: S3Industrie, enter: "wipe" },
  { id: "alltag", Comp: S4Alltag, enter: "zoom" },
  { id: "tiefer", Comp: S5Tiefer, enter: "zoom" },
  { id: "ursachen", Comp: S6Ursachen, enter: "wipe" },
  { id: "wendung", Comp: S7Wendung, enter: "fade" },
  { id: "frage", Comp: S8Frage, enter: "fade" },
];

type Sfx = { frame: number; file: string; volume: number };

/** Zusaetzliche Sounddesign-Akzente (die grossen Hits stecken im Score) */
const buildSfx = (): Sfx[] => {
  const at = (id: string, word: string, offset = 0) => sceneById(id).startFrame + cue(id, word, 0, offset);
  const list: Sfx[] = [];
  for (const s of SCENES.slice(1)) {
    if (s.id === "wendung" || s.id === "frage") continue;
    list.push({ frame: sceneById(s.id).startFrame - 10, file: "whoosh", volume: 0.22 });
  }
  list.push(
    { frame: at("industrie", "Wirtschaft", -2), file: "click", volume: 0.25 },
    { frame: at("industrie", "Unternehmen", -4), file: "glitch", volume: 0.18 },
    { frame: at("industrie", "verlagern", 4), file: "whoosh_down", volume: 0.2 },
    { frame: at("alltag", "spüren", -6), file: "click", volume: 0.25 },
    { frame: at("tiefer", "Marode", -8), file: "whoosh", volume: 0.18 },
    { frame: at("tiefer", "Langsame", -8), file: "whoosh", volume: 0.18 },
    { frame: at("tiefer", "Bürokratische", -8), file: "paper", volume: 0.25 },
    { frame: at("tiefer", "Und", -8), file: "whoosh", volume: 0.18 },
  );
  return list.filter((s) => s.frame >= 0);
};
const SFX = buildSfx();

/** Kamera-Puls auf die Musik-Hits (Zoom-Punch + kurzer Lichtblitz) */
const HitFX: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const t = frame / VIDEO.fps;
  let punch = 0;
  let flash = 0;
  let red = 0;
  for (const e of music.events) {
    const dt = t - e.t;
    if (dt < 0 || dt > 1) continue;
    const k = Math.exp(-dt / 0.14) * e.strength;
    punch += k;
    if (e.kind === "climax" || e.kind === "final" || e.kind === "impact") flash += Math.exp(-dt / 0.08) * e.strength;
    if (e.kind === "braam" || e.kind === "climax") red += Math.exp(-dt / 0.25) * e.strength;
  }
  // langsamer Beat-Atem waehrend des Hauptteils
  const beatPhase = (t / music.beat) % 1;
  const inMain = t > sceneById("vergangenheit").start && t < sceneById("wendung").start;
  const breathe = inMain ? Math.exp(-beatPhase * 6) * 0.006 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1 + Math.min(punch, 1.4) * 0.035 + breathe})` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.9), transparent 70%)", opacity: Math.min(flash, 1) * 0.08, pointerEvents: "none" }} />
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${220}px rgba(255,59,48,${Math.min(red, 1) * 0.35})`, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

export const DeutschlandVideo: React.FC = () => {
  const total = timeline.durationInFrames;
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      <GrainPreload />
      <Background />
      <HitFX>
        {SCENES.map(({ id, Comp, enter }) => {
          const sc = sceneById(id);
          const isLast = id === "frage";
          const tr = id === "wendung" ? 30 : TRANSITION;
          const dur = sc.durationInFrames + (isLast ? 0 : tr);
          return (
            <Sequence key={id} from={sc.startFrame} durationInFrames={dur} name={sc.title} premountFor={30}>
              <SceneShell duration={isLast ? sc.durationInFrames + 999 : sc.durationInFrames} enter={enter}>
                <Comp duration={sc.durationInFrames} />
              </SceneShell>
            </Sequence>
          );
        })}
      </HitFX>
      <Vignette />
      <Subtitles />
      <FilmGrain />

      {/* ---------- Audio ---------- */}
      <Audio src={staticFile("audio/voiceover.wav")} volume={1} />
      <Audio src={staticFile("audio/music.wav")} volume={0.62} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.frame} durationInFrames={Math.min(180, total - s.frame)} name={`sfx-${s.file}`}>
          <Audio src={staticFile(`audio/sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
