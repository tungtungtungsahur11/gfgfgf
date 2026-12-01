import timelineJson from "../data/timeline.json";
import { VIDEO } from "../config/design";

export type TimelineWord = {
  display: string;
  color: "r" | "g" | "y" | "w" | null;
  isNumber: boolean;
  start: number;
  end: number;
  scene: string;
  sentence: number;
  sentenceStart: boolean;
  sentenceEnd: boolean;
};
export type TimelineScene = {
  id: string;
  title: string;
  voiceStart: number;
  voiceEnd: number;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
};
export type TimelineChunk = { words: number[]; start: number; end: number; scene: string };
export type Timeline = {
  fps: number;
  scenes: TimelineScene[];
  sentences: { scene: string; text: string; start: number; end: number }[];
  words: TimelineWord[];
  chunks: TimelineChunk[];
  durationInSeconds: number;
  durationInFrames: number;
};

export const timeline = timelineJson as unknown as Timeline;

export const sceneById = (id: string): TimelineScene => {
  const s = timeline.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`Szene ${id} nicht in timeline.json`);
  return s;
};

const clean = (s: string) => s.replace(/[.,:;?!]/g, "").toLowerCase();

/**
 * Frame (relativ zum Szenenstart), an dem ein Wort gesprochen wird.
 * So bleiben Grafiken synchron zur Stimme, auch wenn die Audiospur neu
 * erzeugt wird.
 */
export const cue = (sceneId: string, word: string, occurrence = 0, offsetFrames = 0): number => {
  const sc = sceneById(sceneId);
  const matches = timeline.words.filter((w) => w.scene === sceneId && clean(w.display).startsWith(clean(word)));
  const w = matches[occurrence];
  if (!w) throw new Error(`Cue "${word}" (#${occurrence}) in Szene ${sceneId} nicht gefunden`);
  return Math.round((w.start - sc.start) * VIDEO.fps) + offsetFrames;
};

/** Ende eines Wortes (relativ zum Szenenstart) */
export const cueEnd = (sceneId: string, word: string, occurrence = 0): number => {
  const sc = sceneById(sceneId);
  const matches = timeline.words.filter((w) => w.scene === sceneId && clean(w.display).startsWith(clean(word)));
  const w = matches[occurrence];
  if (!w) throw new Error(`Cue "${word}" in Szene ${sceneId} nicht gefunden`);
  return Math.round((w.end - sc.start) * VIDEO.fps);
};

export const sceneFrames = (id: string) => sceneById(id).durationInFrames;
