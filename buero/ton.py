"""Stimme (ElevenLabs) und selbst erzeugte, rechtefreie Musik."""
import array, base64, hashlib, json, math, os, subprocess, urllib.error, urllib.request, wave
from pathlib import Path


class StimmeFehler(RuntimeError):
    pass


def woerter_aus_zeichen(al):
    """Zeichen-Zeiten von ElevenLabs zu Wort-Zeiten zusammenfassen."""
    out, wort, start, ende = [], "", 0, 0
    for c, a, b in zip(al["characters"], al["character_start_times_seconds"],
                       al["character_end_times_seconds"]):
        if c.isspace():
            if wort:
                out.append((wort, start, ende))
            wort = ""
        else:
            if not wort:
                start = a
            wort, ende = wort + c, b
    if wort:
        out.append((wort, start, ende))
    return out


def woerter_geschaetzt(text):
    """Lesetempo ohne Stimme: gut mitlesbar, etwa 2,5 Wörter pro Sekunde."""
    t, out = 0.15, []
    for w in text.split():
        d = 0.24 + 0.027 * len(w) + (0.25 if w[-1] in ".!?:" else 0)
        out.append((w, t, t + d))
        t += d
    return out


def woerter_aus_saetzen(saetze):
    """Satzgrenzen sind gemessen, Wörter darin nach Länge verteilt."""
    out = []
    for satz, a, b in saetze:
        ws = satz.split()
        gew = [len(w) + 1.5 + (2 if w[-1] in ",;" else 0) for w in ws]
        t = a
        for w, g in zip(ws, gew):
            d = (b - a) * g / sum(gew)
            out.append((w, t, t + d))
            t += d
    return out


# Nachbearbeitung: Rumpeln weg, etwas Wärme und Klarheit, gleichmäßige Lautstärke.
STUDIO = ("highpass=f=75,equalizer=f=170:t=q:w=1:g=1.5,equalizer=f=400:t=q:w=1.2:g=-1.5,"
          "equalizer=f=3500:t=q:w=1:g=2.5,deesser=i=0.3,"
          "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,"
          "aresample=44100,loudnorm=I=-16:TP=-1.5")


def sprechen_lokal(text, tempo, cache):
    """Kostenlose deutsche Stimme 'Thorsten', läuft ohne Internet."""
    hier = Path(__file__).parent
    if not (hier / ".stimmen/thorsten/fertig").exists():
        raise StimmeFehler("Lokale Stimme fehlt. Einmal ausführen: bash buero/stimme_einrichten.sh")
    cache = Path(cache); cache.mkdir(parents=True, exist_ok=True)
    key = hashlib.sha256(f"thorsten|{tempo}|{STUDIO}|{text}".encode()).hexdigest()[:16]
    wav, js = cache / f"{key}.wav", cache / f"{key}.json"
    if not (wav.exists() and js.exists()):
        roh = cache / f"{key}.roh.wav"
        r = subprocess.run([str(hier / ".stimmen/venv/bin/python"), str(hier / "stimme_lokal.py")],
                           input=json.dumps(dict(text=text, tempo=tempo, wav=str(roh))),
                           capture_output=True, text=True)
        if r.returncode:
            raise StimmeFehler(f"Lokale Stimme: {r.stderr[-500:]}")
        f = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(roh), "-af", STUDIO, "-ar", "44100", str(wav)],
                           capture_output=True, text=True)
        if f.returncode:
            raise StimmeFehler(f"Nachbearbeitung: {f.stderr[-500:]}")
        roh.unlink()
        js.write_text(r.stdout.strip().splitlines()[-1])
    return wav, woerter_aus_saetzen(json.loads(js.read_text()))


def sprechen(text, stimme_id, cache):
    """Gibt (mp3-Pfad, Wort-Zeiten) zurück. Gleicher Text wird nicht doppelt bezahlt."""
    cache = Path(cache); cache.mkdir(parents=True, exist_ok=True)
    key = hashlib.sha256(f"{stimme_id}|{text}".encode()).hexdigest()[:16]
    mp3, js = cache / f"{key}.mp3", cache / f"{key}.json"
    if not (mp3.exists() and js.exists()):
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/text-to-speech/{stimme_id}/with-timestamps",
            json.dumps({"text": text, "model_id": "eleven_multilingual_v2"}).encode(),
            {"Content-Type": "application/json",
             "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy")})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.load(r)
        except urllib.error.HTTPError as e:
            raise StimmeFehler(f"ElevenLabs HTTP {e.code}: {e.read().decode(errors='replace')[:300]}")
        except OSError as e:
            raise StimmeFehler(f"ElevenLabs nicht erreichbar: {e}")
        mp3.write_bytes(base64.b64decode(d["audio_base64"]))
        js.write_text(json.dumps(d["alignment"]))
    return mp3, woerter_aus_zeichen(json.loads(js.read_text()))


def musik(pfad, sekunden, stimmung="neugierig"):
    """Kleine Begleitmusik: gezupfte Töne über weichen Akkorden."""
    rate = 22050
    folgen = {"neugierig": [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)],
              "froh": [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)],
              "spannend": [(50, 53, 57), (46, 50, 53), (48, 51, 55), (45, 49, 52)]}
    akkorde = folgen.get(stimmung, folgen["neugierig"])
    hz = lambda n: 440 * 2 ** ((n - 69) / 12)
    n = int(sekunden * rate)
    buf = [0.0] * n
    schlag = 0.3
    for i in range(int(sekunden / schlag) + 1):          # gezupft
        ak = akkorde[(i // 8) % 4]
        f = hz(ak[(i * 2) % 3] + 12 * (1 + (i % 4 == 3)))
        s0 = int(i * schlag * rate)
        for k in range(min(int(0.6 * rate), n - s0)):
            t = k / rate
            buf[s0 + k] += 0.22 * math.exp(-7 * t) * min(1, t * 200) * (
                math.sin(2 * math.pi * f * t) + 0.3 * math.sin(4 * math.pi * f * t))
    takt = 8 * schlag
    for i in range(int(sekunden / takt) + 1):            # Akkorde
        s0 = int(i * takt * rate)
        for ton in akkorde[i % 4]:
            w = 2 * math.pi * hz(ton) / rate
            for k in range(min(int(takt * rate), n - s0)):
                buf[s0 + k] += 0.07 * math.sin(math.pi * k / (takt * rate)) * math.sin(w * k)
    aus = array.array("h", (int(max(-1, min(1, x * 0.8)) * 32767) for x in buf))
    with wave.open(str(pfad), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(aus.tobytes())
