"""Läuft im venv der Stimme. Liest {text, tempo, wav} von stdin, schreibt WAV,
gibt je Satz Beginn und Ende (Sekunden) aus."""
import array, json, re, sys, wave
from pathlib import Path
from piper_tts import PiperVoice, SynthesisConfig

PAUSE = 0.16


def main():
    a = json.load(sys.stdin)
    v = PiperVoice.load(str(Path(__file__).parent / ".stimmen/thorsten/de_DE-thorsten-high.onnx"))
    cfg = SynthesisConfig(length_scale=a["tempo"], noise_scale=0.667, noise_w_scale=0.8)
    rate, aus, zeiten = v.config.sample_rate, array.array("h"), []
    for satz in re.split(r"(?<=[.!?:])\s+", a["text"].strip()):
        s = array.array("h")
        for c in v.synthesize(satz, cfg):
            s.frombytes(c.audio_int16_bytes)
        laut = [i for i in range(0, len(s), 64) if abs(s[i]) > 350]
        if not laut:
            raise SystemExit(f"Kein Ton erzeugt für: {satz}")
        rand = int(.04 * rate)
        s = s[max(0, laut[0] - rand):laut[-1] + 2 * rand]
        zeiten.append((satz, len(aus) / rate, (len(aus) + len(s)) / rate))
        aus.extend(s)
        aus.extend([0] * int(PAUSE * rate))
    with wave.open(a["wav"], "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(aus.tobytes())
    print(json.dumps(zeiten))


main()
