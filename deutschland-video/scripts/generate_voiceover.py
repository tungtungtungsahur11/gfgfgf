#!/usr/bin/env python3
"""
Erzeugt den deutschen Voiceover (Coqui TTS, VITS-Modell "thorsten", maennlich)
inklusive wortgenauer Zeitstempel und schreibt:

  public/audio/voiceover.wav   (48 kHz, gemastert)
  src/data/timeline.json       (Szenen-, Satz-, Wort- und Untertitel-Timing)

Wortgenaue Synchronisation: Das VITS-Modell sagt fuer jedes Phonem-Token eine
Dauer (in Audio-Frames) voraus. Leerzeichen-Token trennen die Woerter, daher
lassen sich Start/Ende jedes gesprochenen Wortes exakt aus den Dauern ablesen –
ohne nachtraegliche Spracherkennung.

Aufruf:
  TTS_MODEL_DIR=/opt/tts/models/tts_models--de--thorsten--vits \
  python scripts/generate_voiceover.py [--test "Text"]
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
import torch

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "script" / "voiceover.json"
OUT_WAV = ROOT / "public" / "audio" / "voiceover.wav"
OUT_TIMELINE = ROOT / "src" / "data" / "timeline.json"
MODEL_DIR = Path(os.environ.get("TTS_MODEL_DIR", "/opt/tts/models/tts_models--de--thorsten--vits"))
SR = 22050
HOP = 256
FPS = 60
SEED = 7

# ---------------------------------------------------------------- markup ---
TOKEN_RE = re.compile(r"\[([^\]|]+)\|([^\]|]+)(?:\|([rgyw]))?\]|(\S+)")
COLOR_MARKS = {"*": "r", "^": "y", "+": "g"}


def parse_sentence(text):
    """Liefert (gesprochener Text, Liste von Anzeige-Tokens).
    Jedes Anzeige-Token: {display, color, nSpoken}."""
    spoken_words, tokens = [], []
    for m in TOKEN_RE.finditer(text):
        if m.group(4) is not None:
            raw = m.group(4)
            if re.fullmatch(r"[.,:;!?]+", raw) and tokens:
                # Satzzeichen direkt hinter einer [..]-Gruppe anhaengen
                tokens[-1]["display"] += raw
                spoken_words[-1] += raw
                continue
            color = None
            if len(raw) >= 2 and raw[0] in COLOR_MARKS:
                mark = raw[0]
                end = raw.rfind(mark)
                if end > 0:
                    color = COLOR_MARKS[mark]
                    raw = raw[1:end] + raw[end + 1:]
            spoken_words.append(raw)
            tokens.append({"display": raw, "color": color, "nSpoken": 1})
        else:
            display, spoken, color = m.group(1), m.group(2), m.group(3)
            parts = spoken.split()
            spoken_words.extend(parts)
            tokens.append({"display": display, "color": color or "w", "nSpoken": len(parts), "isNumber": True})
    return " ".join(spoken_words), tokens


# ------------------------------------------------------------------- tts ---
# Aussprache-Korrekturen auf Phonem-Ebene (gruut-Konvention des Thorsten-Modells).
# Abkuerzungen werden buchstabiert, damit "USA" als "U-Es-A" gesprochen wird.
PHONEME_FIXES = [
    ("ʔʊ s ʔa", "ʔuː ʔɛs ʔaː"),   # U S A
    ("ə ʔʊ", "ʔeː ʔuː"),           # E U
]


def load_model():
    from TTS.utils.synthesizer import Synthesizer

    synth = Synthesizer(
        tts_checkpoint=str(MODEL_DIR / "model_file.pth"),
        tts_config_path=str(MODEL_DIR / "config.json"),
        use_cuda=False,
    )
    model = synth.tts_model
    ph = model.tokenizer.phonemizer
    orig = ph.phonemize

    def patched(text, separator="", language=None):
        out = orig(text, separator=separator, language=language)
        for bad, good in PHONEME_FIXES:
            out = out.replace(bad, good)
        return out

    ph.phonemize = patched
    return model


def synth_sentence(model, text, length_scale):
    torch.manual_seed(SEED)
    model.length_scale = length_scale
    model.inference_noise_scale = 0.5
    model.inference_noise_scale_dp = 0.6
    ids = model.tokenizer.text_to_ids(text)
    chars = [model.tokenizer.characters.id_to_char(i) for i in ids]
    x = torch.LongTensor(ids).unsqueeze(0)
    with torch.no_grad():
        out = model.inference(x, aux_input={"x_lengths": torch.LongTensor([len(ids)])})
    wav = out["model_outputs"].squeeze().cpu().numpy().astype(np.float32)
    dur = out["durations"].squeeze().cpu().numpy().astype(np.float64)
    return wav, dur, chars


def word_spans(dur, chars, n_words):
    """Zeitspannen (s) je Wort anhand der Leerzeichen-Token."""
    cum = np.concatenate([[0.0], np.cumsum(dur)]) * HOP / SR
    spans, start_idx = [], None
    for i, c in enumerate(chars):
        if c == " ":
            if start_idx is not None:
                spans.append((cum[start_idx], cum[i]))
                start_idx = None
        elif c not in ("<BLNK>", "<PAD>", "<BOS>", "<EOS>") and start_idx is None:
            start_idx = i
    if start_idx is not None:
        # letztes Wort: Ende = letztes Nicht-Satzzeichen-Token
        last = len(chars)
        while last > start_idx and chars[last - 1] in ("<BLNK>", ".", ",", "!", "?", ":", ";", "<EOS>"):
            last -= 1
        spans.append((cum[start_idx], cum[last]))
    # Satzzeichen am Wortende nicht als gesprochene Zeit werten (bereits durch Leerzeichen getrennt)
    if len(spans) != n_words:
        return None
    return spans


def trim_silence(wav, thresh=0.01):
    idx = np.where(np.abs(wav) > thresh)[0]
    if len(idx) == 0:
        return wav, 0
    start = max(0, idx[0] - int(0.02 * SR))
    end = min(len(wav), idx[-1] + int(0.06 * SR))
    return wav[start:end], start


def proportional_spans(words, total):
    weights = np.array([max(2, len(w)) for w in words], dtype=float)
    edges = np.concatenate([[0], np.cumsum(weights)]) / weights.sum() * total
    return [(edges[i], edges[i + 1]) for i in range(len(words))]


# --------------------------------------------------------------- chunks ---
def build_chunks(words, max_words=5, max_chars=36):
    """Untertitel-Gruppen von 2-5 Anzeige-Tokens.
    1) Saetze an Satzzeichen in Phrasen teilen, 2) jede Phrase gleichmaessig
    aufteilen (keine verwaisten Einzelwoerter), 3) Einwort-Phrasen anhaengen."""
    def clen(ids):
        return sum(len(words[j]["display"]) + 1 for j in ids) - 1

    phrases, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        nxt = words[i + 1] if i + 1 < len(words) else None
        if w["display"].endswith((".", ",", "?", "!", ":")) or nxt is None or nxt.get("sentenceStart"):
            phrases.append(cur)
            cur = []

    chunks = []
    for ph in phrases:
        if len(ph) == 1 and chunks:
            prev = chunks[-1]
            same_sentence = words[prev[-1]]["sentence"] == words[ph[0]]["sentence"]
            if same_sentence and len(prev) < max_words + 1 and clen(prev + ph) <= max_chars + 4:
                chunks[-1] = prev + ph
                continue
        k = max(1, -(-len(ph) // max_words))
        while True:
            size, rem = divmod(len(ph), k)
            parts, pos = [], 0
            for n in range(k):
                step = size + (1 if n < rem else 0)
                parts.append(ph[pos:pos + step])
                pos += step
            if all(clen(pt) <= max_chars for pt in parts) or k >= len(ph):
                break
            k += 1
        chunks.extend(parts)
    return chunks


# ----------------------------------------------------------------- main ---
def master(in_wav, out_wav):
    """Leichtes Tieferlegen (Formanten erhalten), EQ, Kompression, Loudness."""
    af = ",".join(
        [
            "aresample=48000",
            "rubberband=pitch=0.955:formant=preserved:transients=smooth",
            "highpass=f=65",
            "equalizer=f=140:t=q:w=1.0:g=2.5",
            "equalizer=f=320:t=q:w=1.2:g=-1.5",
            "equalizer=f=3200:t=q:w=1.5:g=1.5",
            "equalizer=f=7500:t=q:w=2:g=-2",
            "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2",
            "loudnorm=I=-16:TP=-1.5:LRA=9",
            "aresample=48000",
        ]
    )
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(in_wav), "-af", af, "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        check=True,
    )


def main():
    cfg = json.loads(SCRIPT.read_text(encoding="utf-8"))
    model = load_model()

    if len(sys.argv) > 2 and sys.argv[1] == "--test":
        wav, dur, chars = synth_sentence(model, sys.argv[2], cfg["lengthScale"])
        sf.write("test.wav", wav, SR)
        print("".join(c if len(c) == 1 else "" for c in chars), len(wav) / SR)
        return

    pieces = []
    t = 0.0
    timeline = {"fps": FPS, "scenes": [], "sentences": [], "words": [], "chunks": []}
    fallback_count = 0

    for s_idx, scene in enumerate(cfg["scenes"]):
        lead = scene.get("leadIn", 0.0)
        if lead:
            pieces.append(np.zeros(int(lead * SR), dtype=np.float32))
            t += lead
        scene_start_voice = t
        for sent in scene["sentences"]:
            spoken, tokens = parse_sentence(sent["text"])
            wav, dur, chars = synth_sentence(model, spoken, cfg["lengthScale"])
            spoken_words = spoken.split()
            spans = word_spans(dur, chars, len(spoken_words))
            if spans is None:
                fallback_count += 1
                print(f"  ! Wortanzahl abweichend, proportionale Verteilung: {spoken}")
                spans = proportional_spans(spoken_words, len(wav) / SR)
            wav, offset = trim_silence(wav)
            off_s = offset / SR
            sent_start = t
            sent_id = len(timeline["sentences"])
            # Anzeige-Tokens auf gesprochene Woerter abbilden
            k = 0
            for ti, tok in enumerate(tokens):
                a = spans[k][0] - off_s
                b = spans[k + tok["nSpoken"] - 1][1] - off_s
                k += tok["nSpoken"]
                timeline["words"].append(
                    {
                        "display": tok["display"],
                        "color": tok["color"],
                        "isNumber": bool(tok.get("isNumber")),
                        "start": round(sent_start + max(0.0, a), 3),
                        "end": round(sent_start + max(0.0, b), 3),
                        "scene": scene["id"],
                        "sentence": sent_id,
                        "sentenceStart": ti == 0,
                        "sentenceEnd": ti == len(tokens) - 1,
                    }
                )
            pieces.append(wav)
            t += len(wav) / SR
            timeline["sentences"].append(
                {"scene": scene["id"], "text": spoken, "start": round(sent_start, 3), "end": round(t, 3)}
            )
            gap = sent.get("pauseAfter", 0) + cfg["sentenceGap"]
            pieces.append(np.zeros(int(gap * SR), dtype=np.float32))
            t += gap
        voice_end = t
        # Mindestdauer der Szene
        min_d = scene.get("minDuration", 0)
        scene_start = 0.0 if s_idx == 0 else scene_start_voice - 0.25
        if voice_end - scene_start < min_d:
            pad = min_d - (voice_end - scene_start)
            pieces.append(np.zeros(int(pad * SR), dtype=np.float32))
            t += pad
        if scene.get("tail"):
            pieces.append(np.zeros(int(scene["tail"] * SR), dtype=np.float32))
            t += scene["tail"]
        elif s_idx < len(cfg["scenes"]) - 1:
            pieces.append(np.zeros(int(cfg["sceneGap"] * SR), dtype=np.float32))
            t += cfg["sceneGap"]
        timeline["scenes"].append(
            {"id": scene["id"], "title": scene["title"], "voiceStart": round(scene_start_voice, 3), "voiceEnd": round(voice_end, 3)}
        )

    # Szenengrenzen: Szene beginnt 0,25 s vor ihrem ersten Wort (Bild fuehrt den Ton)
    scenes = timeline["scenes"]
    for i, sc in enumerate(scenes):
        sc["start"] = 0.0 if i == 0 else round(sc["voiceStart"] - 0.25, 3)
    for i, sc in enumerate(scenes):
        sc["end"] = round(scenes[i + 1]["start"], 3) if i + 1 < len(scenes) else round(t, 3)
        sc["startFrame"] = round(sc["start"] * FPS)
        sc["endFrame"] = round(sc["end"] * FPS)
        sc["durationInFrames"] = sc["endFrame"] - sc["startFrame"]
    timeline["durationInSeconds"] = round(t, 3)
    timeline["durationInFrames"] = scenes[-1]["endFrame"]

    # Untertitel-Chunks
    words = timeline["words"]
    for c in build_chunks(words):
        timeline["chunks"].append(
            {"words": c, "start": words[c[0]]["start"], "end": words[c[-1]]["end"], "scene": words[c[0]]["scene"]}
        )

    audio = np.concatenate(pieces)
    OUT_WAV.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.wav"
        sf.write(raw, audio, SR)
        master(raw, OUT_WAV)
    OUT_TIMELINE.write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    n_words = sum(len(s["text"].split()) for s in timeline["sentences"])
    speech = sum(s["end"] - s["start"] for s in timeline["sentences"])
    print(f"Gesamtdauer: {t:.2f} s | {n_words} Woerter | Sprechtempo {n_words / speech * 60:.0f} WpM (reine Sprechzeit)")
    print(f"Fallbacks: {fallback_count}")
    for sc in scenes:
        print(f"  {sc['id']:<14} {sc['start']:7.2f} – {sc['end']:7.2f}  ({sc['end'] - sc['start']:.1f} s)")


if __name__ == "__main__":
    main()
