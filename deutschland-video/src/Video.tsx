import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { TRANSITION } from "./config/design";
import { ensureFonts } from "./lib/fonts";
import { cue, sceneById, timeline } from "./lib/timeline";
import { Background, FilmGrain, GrainPreload, SceneShell, Vignette } from "./components/layers";
import { Subtitles } from "./components/Subtitles";
import { Scene01Hook } from "./scenes/Scene01Hook";
import { Scene02Stagnation } from "./scenes/Scene02Stagnation";
import { Scene03Industrie } from "./scenes/Scene03Industrie";
import { Scene04Kaufkraft } from "./scenes/Scene04Kaufkraft";
import { Scene05Buerokratie } from "./scenes/Scene05Buerokratie";
import { Scene06Demografie } from "./scenes/Scene06Demografie";
import { Scene07Infrastruktur } from "./scenes/Scene07Infrastruktur";
import { Scene08Ursachen, causeNodeFrame, CAUSES } from "./scenes/Scene08Ursachen";
import { Scene09Potenzial } from "./scenes/Scene09Potenzial";
import { Scene10Ende } from "./scenes/Scene10Ende";

ensureFonts();

const SCENES: { id: string; Comp: React.FC<{ duration: number }>; enter?: "wipe" | "zoom" | "fade" | "none" }[] = [
  { id: "hook", Comp: Scene01Hook, enter: "none" },
  { id: "stagnation", Comp: Scene02Stagnation, enter: "wipe" },
  { id: "industrie", Comp: Scene03Industrie, enter: "zoom" },
  { id: "kaufkraft", Comp: Scene04Kaufkraft, enter: "wipe" },
  { id: "buerokratie", Comp: Scene05Buerokratie, enter: "zoom" },
  { id: "demografie", Comp: Scene06Demografie, enter: "wipe" },
  { id: "infrastruktur", Comp: Scene07Infrastruktur, enter: "zoom" },
  { id: "ursachen", Comp: Scene08Ursachen, enter: "fade" },
  { id: "potenzial", Comp: Scene09Potenzial, enter: "zoom" },
  { id: "ende", Comp: Scene10Ende, enter: "fade" },
];

type Sfx = { frame: number; file: string; volume: number };

/** Soundeffekte – an Szenenwechsel und gesprochene Schluesselwoerter gekoppelt */
const buildSfx = (): Sfx[] => {
  const at = (id: string, word: string, offset = 0, occ = 0) => sceneById(id).startFrame + cue(id, word, occ, offset);
  const start = (id: string, offset = 0) => sceneById(id).startFrame + offset;
  const list: Sfx[] = [
    { frame: 0, file: "bass_hit", volume: 0.85 },
    { frame: at("hook", "Doch", -10), file: "whoosh_down", volume: 0.22 },
    { frame: start("stagnation", -100), file: "riser", volume: 0.18 },
  ];
  for (const s of SCENES.slice(1)) {
    list.push({ frame: start(s.id, -6), file: s.id === "ende" ? "soft_hit" : "whoosh", volume: s.id === "ende" ? 0.6 : 0.3 });
  }
  list.push(
    { frame: at("stagnation", "0,2", -22), file: "soft_hit", volume: 0.55 },
    { frame: at("stagnation", "USA", -8), file: "click", volume: 0.3 },
    { frame: at("stagnation", "Investitionen", -8), file: "whoosh_down", volume: 0.22 },
    { frame: at("industrie", "Strom", -8), file: "glitch", volume: 0.25 },
    { frame: at("industrie", "40.000", -24), file: "tick", volume: 0.35 },
    { frame: at("industrie", "Firmenpleiten", -20), file: "gate", volume: 0.55 },
    { frame: at("kaufkraft", "Hundert", -8), file: "click", volume: 0.3 },
    { frame: at("kaufkraft", "82", -30), file: "glitch", volume: 0.25 },
    { frame: at("kaufkraft", "doch", -6), file: "soft_hit", volume: 0.35 },
    { frame: at("buerokratie", "64", -20), file: "impact", volume: 0.35 },
    { frame: at("buerokratie", "Bei", -8), file: "click", volume: 0.3 },
    { frame: at("demografie", "Auf", -8), file: "click", volume: 0.3 },
    { frame: at("demografie", "2070", -10), file: "soft_hit", volume: 0.4 },
    { frame: at("infrastruktur", "4.000", -26), file: "impact", volume: 0.35 },
    { frame: at("infrastruktur", "Nur", -8), file: "whoosh", volume: 0.22 },
    { frame: at("infrastruktur", "Und", -8), file: "click", volume: 0.3 },
    { frame: at("potenzial", "In", -4), file: "whoosh", volume: 0.2 },
    { frame: at("ende", "Sondern", -4), file: "impact", volume: 0.3 },
    { frame: at("ende", "Wie", -6), file: "soft_hit", volume: 0.45 },
  );
  // Papierstapel
  const pStart = start("buerokratie", 14);
  const pEnd = at("buerokratie", "Bei", -12);
  for (let f = pStart; f < pEnd; f += 26) list.push({ frame: f, file: "paper", volume: 0.12 });
  // Ursachen-Knoten
  const uDur = sceneById("ursachen").durationInFrames;
  CAUSES.forEach((_, i) => list.push({ frame: start("ursachen", causeNodeFrame(i, uDur)), file: "tick", volume: 0.3 }));
  return list.filter((s) => s.frame >= 0);
};

const SFX = buildSfx();

export const DeutschlandVideo: React.FC = () => {
  const total = timeline.durationInFrames;
  return (
    <AbsoluteFill style={{ background: "#0B0D10" }}>
      <GrainPreload />
      <Background />
      {SCENES.map(({ id, Comp, enter }) => {
        const sc = sceneById(id);
        const isLast = id === "ende";
        const dur = sc.durationInFrames + (isLast ? 0 : TRANSITION);
        return (
          <Sequence key={id} from={sc.startFrame} durationInFrames={dur} name={sc.title} premountFor={30}>
            <SceneShell duration={isLast ? sc.durationInFrames + 999 : sc.durationInFrames} enter={enter}>
              <Comp duration={sc.durationInFrames} />
            </SceneShell>
          </Sequence>
        );
      })}
      <Vignette />
      <Subtitles />
      <FilmGrain />

      {/* ---------- Audio ---------- */}
      <Audio src={staticFile("audio/voiceover.wav")} volume={1} />
      <Audio
        src={staticFile("audio/music.wav")}
        volume={(f) => interpolate(f, [0, 20, total - 30, total], [0.35, 0.62, 0.62, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      />
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.frame} durationInFrames={Math.min(240, total - s.frame)} name={`sfx-${s.file}`}>
          <Audio src={staticFile(`audio/sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
