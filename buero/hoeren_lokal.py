"""Läuft im venv. Schreibt mit: hoeren_lokal.py QUELLE ZIEL.json -> [[wort, start, ende], ...]"""
import json, subprocess, sys
from pathlib import Path
import numpy as np, sherpa_onnx

O = Path(__file__).parent / ".stimmen/ohren"
RATE, FENSTER = 16000, 512


def woerter(tokens, zeiten, versatz, ende):
    out = []
    for i, (t, z) in enumerate(zip(tokens, zeiten)):
        bis = min(zeiten[i + 1] if i + 1 < len(zeiten) else z + .4, z + .5)
        t = t.replace("▁", " ")
        if t.startswith(" ") or not out:
            out.append([t.strip(), z + versatz, 0])
        else:
            out[-1][0] += t.strip()
        out[-1][2] = min(bis + versatz, ende)
    return [w for w in out if w[0]]


def main(quelle, ziel):
    r = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(O / "encoder.int8.onnx"), decoder=str(O / "decoder.int8.onnx"),
        joiner=str(O / "joiner.int8.onnx"), tokens=str(O / "tokens.txt"),
        model_type="nemo_transducer", num_threads=4)
    c = sherpa_onnx.VadModelConfig()
    c.silero_vad.model = str(O / "vad.onnx")
    c.silero_vad.min_silence_duration = 0.35
    c.silero_vad.max_speech_duration = 20
    c.sample_rate = RATE
    vad, alle = sherpa_onnx.VoiceActivityDetector(c, buffer_size_in_seconds=60), []

    def leeren():
        while not vad.empty():
            a = np.array(vad.front.samples, dtype=np.float32); start = vad.front.start / RATE
            vad.pop()
            s = r.create_stream(); s.accept_waveform(RATE, a); r.decode_stream(s)
            alle.extend(woerter(s.result.tokens, s.result.timestamps, start, start + len(a) / RATE))
            print(f"\r{start / 60:.1f} min", end="", file=sys.stderr)

    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", quelle, "-vn", "-ar", str(RATE), "-ac", "1",
                          "-f", "f32le", "-"], stdout=subprocess.PIPE)
    while len(b := p.stdout.read(FENSTER * 4)) == FENSTER * 4:
        vad.accept_waveform(np.frombuffer(b, np.float32)); leeren()
    vad.flush(); leeren()
    if p.wait() or not alle:
        sys.exit("Keine lesbare Tonspur oder keine Sprache gefunden.")
    Path(ziel).write_text(json.dumps(alle, ensure_ascii=False), "utf-8")


main(*sys.argv[1:])
