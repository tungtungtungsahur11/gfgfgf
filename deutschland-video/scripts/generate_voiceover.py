#!/usr/bin/env python3
"""
Erzeugt den deutschen Voiceover (Coqui TTS, VITS-Modell "thorsten", maennlich)
mit Sprechregie (Tempo je Satz, Pausen, gedehnte Betonungen, Auswahl der
ausdrucksstaerksten Aufnahme) inklusive wortgenauer Zeitstempel und schreibt:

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
    ("g", "ɡ"),                    # ASCII-g aus dem G2P-Raten ist nicht im Modellvokabular
    ("mɪllɪoːnən", "mɪljoːnən"),   # Millionen
    ("maːʁoːdə", "maʁoːdə"),       # marode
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


def _infer(model, ids, durations=None, seed=SEED):
    torch.manual_seed(seed)
    x = torch.LongTensor(ids).unsqueeze(0)
    aux = {"x_lengths": torch.LongTensor([len(ids)])}
    if durations is not None:
        aux["durations"] = torch.FloatTensor(durations).unsqueeze(0)
    with torch.no_grad():
        out = model.inference(x, aux_input=aux)
    wav = out["model_outputs"].squeeze().cpu().numpy().astype(np.float32)
    dur = out["durations"].squeeze().cpu().numpy().astype(np.float64)
    return wav, dur


def word_token_ranges(chars):
    """Token-Indexbereiche je Wort (Leerzeichen trennen die Woerter)."""
    ranges, start = [], None
    for i, c in enumerate(chars):
        if c == " ":
            if start is not None:
                ranges.append((start, i))
                start = None
        elif c not in ("<BLNK>", "<PAD>", "<BOS>", "<EOS>") and start is None:
            start = i
    if start is not None:
        ranges.append((start, len(chars)))
    return ranges


def expressiveness(wav):
    """Tonhoehen-Variabilitaet in Halbtoenen (hoeher = weniger monoton)."""
    import librosa

    f0, voiced, _ = librosa.pyin(wav, fmin=60, fmax=260, sr=SR, frame_length=1024)
    f0 = f0[voiced & ~np.isnan(f0)]
    if len(f0) < 10:
        return 0.0
    st = 12 * np.log2(f0 / np.median(f0))
    return float(np.std(st))


def synth_sentence(model, text, length_scale, emph=(), stretch=1.3, candidates=4, seed_base=SEED):
    """Mehrere Takes erzeugen, Betonungswoerter dehnen, ausdrucksstaerksten Take waehlen."""
    model.length_scale = length_scale
    model.inference_noise_scale = 0.62
    model.inference_noise_scale_dp = 0.75
    ids = model.tokenizer.text_to_ids(text)
    chars = [model.tokenizer.characters.id_to_char(i) for i in ids]
    words = [re.sub(r"[^\wäöüÄÖÜß]", "", w).lower() for w in text.split()]
    emph_set = {e.lower() for e in emph}
    ranges = word_token_ranges(chars)
    takes = []
    for k in range(candidates):
        seed = seed_base + k * 101
        wav, dur = _infer(model, ids, seed=seed)
        emph_mask = np.zeros(len(dur), dtype=bool)
        if emph_set and len(ranges) == len(words):
            d2 = dur.copy()
            for (a, b), w in zip(ranges, words):
                if w in emph_set:
                    d2[a:b] *= stretch
                    emph_mask[a:b] = True
            wav, dur = _infer(model, ids, durations=np.ceil(d2), seed=seed)
        takes.append((expressiveness(wav), len(wav), wav, dur, emph_mask, seed))
    lens = np.array([t[1] for t in takes])
    med = np.median(lens)
    # Ausreisser beim Tempo verwerfen, dann ausdrucksstaerksten Take nehmen
    ok = [t for t in takes if abs(t[1] - med) / med < 0.12] or takes
    best = max(ok, key=lambda t: t[0])
    return best[2], best[3], chars, best[4], best[0]


def apply_emphasis_gain(wav, dur, emph_mask, gain_db):
    """Betonte Woerter dezent lauter (weiche Huellkurve)."""
    if not emph_mask.any() or gain_db == 0:
        return wav
    frames = np.repeat(emph_mask.astype(float), dur.astype(int))
    env = np.repeat(frames, HOP)[: len(wav)]
    env = np.pad(env, (0, max(0, len(wav) - len(env))))
    k = np.hanning(int(0.06 * SR))
    env = np.convolve(env, k / k.sum(), "same")
    return wav * (1 + (10 ** (gain_db / 20) - 1) * env)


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
    """Sprecher-Mastering: Entrauschen, Tieferlegen (Formanten erhalten), EQ fuer
    Waerme + Praesenz, De-Esser, Kompression, Lautheit (-16 LUFS Stem; Endmix -14)."""
    af = ",".join(
        [
            "aresample=48000",
            "afftdn=nr=10:nf=-50:tn=1",
            "rubberband=pitch=0.935:formant=preserved:transients=smooth:pitchq=quality",
            "highpass=f=70:poles=2",
            "equalizer=f=115:t=q:w=0.9:g=3",
            "equalizer=f=330:t=q:w=1.1:g=-2.2",
            "equalizer=f=3400:t=q:w=1.2:g=2.6",
            "equalizer=f=9000:t=q:w=1.5:g=-1.5",
            "deesser=i=0.45:m=0.5:f=0.5:s=o",
            "acompressor=threshold=-22dB:ratio=3.2:attack=6:release=110:makeup=3:knee=4",
            "alimiter=limit=0.89:attack=3:release=40",
            "loudnorm=I=-16:TP=-1.5:LRA=7",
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
    bpm = cfg.get("bpm", 92)
    eighth = 60 / bpm / 2
    quarter = 60 / bpm

    if len(sys.argv) > 2 and sys.argv[1] == "--test":
        wav, dur, chars, _, ex = synth_sentence(model, sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.0, candidates=1)
        sf.write("test.wav", wav, SR)
        print(len(wav) / SR, "expr", ex)
        return

    placed = []  # (start_s, wav)
    t = 0.0  # Ende der letzten Phrase
    next_min = 0.0
    timeline = {"fps": FPS, "bpm": bpm, "scenes": [], "sentences": [], "words": [], "chunks": []}
    fallback_count = 0

    for s_idx, scene in enumerate(cfg["scenes"]):
        if s_idx == 0:
            next_min = scene.get("leadIn", 0.0)
        scene_voice_start = None
        for sent in scene["sentences"]:
            spoken, tokens = parse_sentence(sent["text"])
            rate = sent.get("rate", 1.0) * cfg.get("baseRate", 1.0)
            wav, dur, chars, emph_mask, ex = synth_sentence(
                model, spoken, rate, sent.get("emph", []), cfg.get("emphStretch", 1.3), cfg.get("candidates", 4)
            )
            wav = apply_emphasis_gain(wav, dur, emph_mask, cfg.get("emphGainDb", 2.0))
            spoken_words = spoken.split()
            spans = word_spans(dur, chars, len(spoken_words))
            if spans is None:
                fallback_count += 1
                print(f"  ! Wortanzahl abweichend, proportionale Verteilung: {spoken}")
                spans = proportional_spans(spoken_words, len(wav) / SR)
            wav, offset = trim_silence(wav)
            off_s = offset / SR
            # Satzanfang auf das Musikraster legen
            grid = quarter if sent.get("beat") == "quarter" else eighth
            sent_start = np.ceil((next_min - 1e-6) / grid) * grid
            if scene_voice_start is None:
                scene_voice_start = sent_start
            sent_id = len(timeline["sentences"])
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
            placed.append((sent_start, wav))
            t = sent_start + len(wav) / SR
            timeline["sentences"].append(
                {"scene": scene["id"], "text": spoken, "start": round(float(sent_start), 3), "end": round(float(t), 3), "expressiveness": round(ex, 2)}
            )
            next_min = t + max(cfg.get("minGap", 0.14), sent.get("pauseAfter", 0) * cfg.get("pauseScale", 1.0))
        timeline["scenes"].append(
            {"id": scene["id"], "title": scene["title"], "voiceStart": round(float(scene_voice_start), 3), "voiceEnd": round(float(t), 3)}
        )
        if scene.get("tail"):
            next_min = t + scene["tail"]

    total = float(np.ceil(next_min / quarter) * quarter)
    # Szenenwechsel eine Achtel vor dem ersten Wort (Bild fuehrt den Ton, Schnitt auf dem Beat)
    scenes = timeline["scenes"]
    for i, sc in enumerate(scenes):
        sc["start"] = 0.0 if i == 0 else round(sc["voiceStart"] - eighth, 3)
    for i, sc in enumerate(scenes):
        sc["end"] = round(scenes[i + 1]["start"], 3) if i + 1 < len(scenes) else round(total, 3)
        sc["startFrame"] = round(sc["start"] * FPS)
        sc["endFrame"] = round(sc["end"] * FPS)
        sc["durationInFrames"] = sc["endFrame"] - sc["startFrame"]
    timeline["durationInSeconds"] = round(total, 3)
    timeline["durationInFrames"] = scenes[-1]["endFrame"]

    words = timeline["words"]
    for c in build_chunks(words, max_words=4, max_chars=30):
        timeline["chunks"].append(
            {"words": c, "start": words[c[0]]["start"], "end": words[c[-1]]["end"], "scene": words[c[0]]["scene"]}
        )

    audio = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for st, w in placed:
        i0 = int(round(st * SR))
        audio[i0 : i0 + len(w)] += w
    audio = audio[: int(total * SR)]
    OUT_WAV.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.wav"
        sf.write(raw, audio, SR)
        master(raw, OUT_WAV)
    OUT_TIMELINE.write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding="utf-8")
    n_words = sum(len(s["text"].split()) for s in timeline["sentences"])
    speech = sum(s["end"] - s["start"] for s in timeline["sentences"])
    print(f"Gesamtdauer: {total:.2f} s | {n_words} Woerter | Sprechtempo {n_words / speech * 60:.0f} WpM (reine Sprechzeit)")
    print(f"Fallbacks: {fallback_count}")
    for sc in scenes:
        print(f"  {sc['id']:<14} {sc['start']:7.2f} – {sc['end']:7.2f}  ({sc['end'] - sc['start']:.1f} s)")


if __name__ == "__main__":
    main()
