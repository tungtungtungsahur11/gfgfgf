#!/usr/bin/env python3
"""Macht aus videos/<id>/drehbuch.json ein fertiges Hochkant-Video plus Titelbild.

  python3 buero/schneiden.py <id> [--ohne-stimme]"""
import argparse, json, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import ton

BUERO = Path(__file__).parent
FPS = 30
TEMPO = {"schnell": 2, "erzaehlend": 4, "erklaerend": 3}   # Wörter pro Untertitel
SPRECHTEMPO = {"schnell": .84, "erzaehlend": .95, "erklaerend": .9}   # kleiner = schneller


def pruefe_drehbuch(d, ordner):
    fehler = []
    if d.get("stil", "erklaerend") not in TEMPO:
        fehler.append(f"stil muss eine von {list(TEMPO)} sein")
    if not d.get("szenen"):
        fehler.append("keine Szenen")
    for i, s in enumerate(d.get("szenen", []), 1):
        if not str(s.get("text", "")).strip():
            fehler.append(f"Szene {i}: Text fehlt")
        if s.get("bild"):
            p = (ordner / s["bild"]).resolve()
            if ordner.resolve() not in p.parents:
                fehler.append(f"Szene {i}: Bild muss im Videoordner liegen")
            elif not p.exists():
                fehler.append(f"Szene {i}: Bild {s['bild']} fehlt")
    if fehler:
        raise ValueError("; ".join(fehler))


def ordner_von(vid):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", vid):
        raise ValueError("Video-ID nur mit a-z, 0-9 und Bindestrich.")
    p = BUERO / "videos" / vid
    if not p.is_dir():
        raise ValueError(f"Ordner {p} gibt es nicht.")
    return p


def _zeit(t):
    cs = round(t * 100)
    return f"{cs // 360000}:{cs // 6000 % 60:02}:{cs // 100 % 60:02}.{cs % 100:02}"


def untertitel(woerter, je):
    """Wortgruppen; das gerade gesprochene Wort ist gelb. Endet an Satzzeichen."""
    kopf = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV
Style: U,Inter,84,&H00FFFFFF,&H00101010,&H80000000,-1,1,7,3,2,90,150,480

[Events]
Format: Layer,Start,End,Style,Text
"""
    gruppen, g = [], []
    for w in woerter:
        g.append(w)
        if len(g) >= je or w[0][-1] in ".!?:":
            gruppen.append(g); g = []
    if g:
        gruppen.append(g)
    sauber = lambda s: s.replace("\\", "").replace("{", "(").replace("}", ")")
    zeilen = []
    for gi, g in enumerate(gruppen):
        for i, w in enumerate(g):
            if i + 1 < len(g):
                ende = g[i + 1][1]
            else:
                naechste = gruppen[gi + 1][0][1] if gi + 1 < len(gruppen) else w[2] + .3
                ende = min(w[2] + .3, naechste)
            text = " ".join(("{\\c&H00E5FF&}" + sauber(x[0]) + "{\\c&HFFFFFF&}") if j == i
                            else sauber(x[0]) for j, x in enumerate(g))
            zeilen.append(f"Dialogue: 0,{_zeit(w[1])},{_zeit(ende)},U,{text}")
    return kopf + "\n".join(zeilen) + "\n"


def lauf(*cmd):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"{cmd[0]} fehlgeschlagen:\n{r.stderr[-1500:]}")
    return r.stdout


def dauer(p):
    return float(lauf("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p))


def schneiden(vid, ohne_stimme=False):
    ordner = ordner_von(vid)
    d = json.loads((ordner / "drehbuch.json").read_text("utf-8"))
    pruefe_drehbuch(d, ordner)
    kanal = json.loads((BUERO / "kanal.json").read_text("utf-8"))
    szenen, alle_woerter, t = [], [], 0.0
    for s in d["szenen"]:
        if ohne_stimme:
            mp3, w = None, ton.woerter_geschaetzt(s["text"])
            laenge = w[-1][2] + .35
        else:
            if kanal.get("stimme", "thorsten") == "thorsten":
                mp3, w = ton.sprechen_lokal(s["text"], SPRECHTEMPO[d.get("stil", "erklaerend")], ordner / ".stimme")
            else:
                mp3, w = ton.sprechen(s["text"], d.get("stimme_id") or kanal["stimme_id"], ordner / ".stimme")
            laenge = max(dauer(mp3), w[-1][2]) + .2
        bilder = round(laenge * FPS)
        laenge = bilder / FPS
        alle_woerter += [(x, a + t, b + t) for x, a, b in w]
        szenen.append((s, mp3, bilder, laenge))
        t += laenge
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        auftrag = [dict(ueberschrift=s.get("ueberschrift"), emoji=s.get("emoji"), farben=s.get("farben"),
                        bild=str((ordner / s["bild"]).resolve()) if s.get("bild") else None,
                        ziel=str(tmp / f"{i}.png")) for i, (s, *_) in enumerate(szenen)]
        titel = d.get("titelbild") or {}
        auftrag.append(dict(auftrag[0], ueberschrift=titel.get("text") or d.get("titel") or auftrag[0]["ueberschrift"],
                            emoji=titel.get("emoji") or auftrag[0]["emoji"], gross=True, ziel=str(tmp / "titel.png")))
        (tmp / "auftrag.json").write_text(json.dumps(auftrag))
        lauf("node", BUERO / "bilder.js", tmp / "auftrag.json")
        (tmp / "u.ass").write_text(untertitel(alle_woerter, TEMPO[d.get("stil", "erklaerend")]), "utf-8")

        def szene(i):
            _, mp3, bilder, laenge = szenen[i]
            zoom = f"1+0.07*on/{bilder}" if i % 2 == 0 else f"1.07-0.07*on/{bilder}"
            ton_ein = ["-i", mp3] if mp3 else ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono"]
            lauf("ffmpeg", "-y", "-i", tmp / f"{i}.png", *ton_ein, "-filter_complex",
                 f"[0:v]scale=1620:2880,zoompan=z='{zoom}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d={bilder}:s=1080x1920:fps={FPS},format=yuv420p[v];"
                 f"[1:a]aresample=44100,aformat=channel_layouts=mono,apad[a]",
                 "-map", "[v]", "-map", "[a]", "-t", f"{laenge:.5f}", "-c:v", "libx264", "-preset", "veryfast",
                 "-crf", "16", "-c:a", "pcm_s16le", tmp / f"s{i}.mkv")

        with ThreadPoolExecutor(2) as pool:
            list(pool.map(szene, range(len(szenen))))
        (tmp / "liste.txt").write_text("".join(f"file 's{i}.mkv'\n" for i in range(len(szenen))))
        ton.musik(tmp / "musik.wav", t, d.get("musik", "neugierig"))
        laut = 0.8 if ohne_stimme else 0.16
        ziel = ordner / "video.mp4"
        lauf("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", tmp / "liste.txt", "-i", tmp / "musik.wav",
             "-filter_complex", f"[0:v]ass={tmp / 'u.ass'}[v];[1:a]aresample=44100,volume={laut},afade=t=out:st={max(0, t - 1):.2f}:d=1[m];"
             f"[0:a][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5,aresample=44100[a]",
             "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", ziel)
        (ordner / "titelbild.png").write_bytes((tmp / "titel.png").read_bytes())
    return ziel, dauer(ziel)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("id"); p.add_argument("--ohne-stimme", action="store_true")
    a = p.parse_args()
    try:
        z, s = schneiden(a.id, a.ohne_stimme)
        print(f"Fertig: {z} ({s:.1f} s, {'OHNE' if a.ohne_stimme else 'mit'} Stimme)")
    except (ton.StimmeFehler, ValueError, OSError, RuntimeError) as e:
        sys.exit(f"Fehler: {e}")
