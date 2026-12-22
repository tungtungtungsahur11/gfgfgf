#!/usr/bin/env python3
"""Highlight-Clips aus einer langen Aufnahme, mit Originalton und Untertiteln.

  clips.py mitschrift aufnahme.mp4 --name folge361
  clips.py schneiden folge361 --id 2026-12-22-clip-eins --start 12:30 --ende 13:05 \\
      --titel "Kurze Überschrift" --quelle URL --erlaubnis "Wer, wann, wo erlaubt"

Ohne --erlaubnis entsteht der Clip nur als Entwurf und lässt sich nicht freigeben."""
import argparse, json, re, sys, tempfile, subprocess
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import schneiden as s

HIER = Path(__file__).parent


def sekunden(t):
    if not re.fullmatch(r"(\d+:){0,2}\d+(\.\d+)?", t):
        raise ValueError(f"Zeit '{t}' bitte als 12:30, 1:02:30 oder Sekunden.")
    x = 0.0
    for teil in t.split(":"):
        x = x * 60 + float(teil)
    return x


def uhr(t):
    return f"{int(t) // 3600}:{int(t) // 60 % 60:02}:{int(t) % 60:02}"


def mitschrift_text(woerter):
    """Eine Zeile pro Satz oder Sprechpause, vorn die Zeit."""
    zeilen, z = [], []
    for i, w in enumerate(woerter):
        z.append(w)
        pause = i + 1 < len(woerter) and woerter[i + 1][1] - w[2] > .8
        if w[0][-1] in ".!?" or pause or len(z) >= 40:
            zeilen.append(f"[{uhr(z[0][1])}] " + " ".join(x[0] for x in z)); z = []
    if z:
        zeilen.append(f"[{uhr(z[0][1])}] " + " ".join(x[0] for x in z))
    return "\n".join(zeilen) + "\n"


def ausschnitt(woerter, start, ende):
    """Grenzen auf ganze Wörter legen. Gibt (start, ende, Wörter ab null) zurück."""
    if ende <= start:
        raise ValueError("Das Ende muss nach dem Start liegen.")
    w = [x for x in woerter if (x[1] + x[2]) / 2 >= start and (x[1] + x[2]) / 2 <= ende]
    if not w:
        raise ValueError("In diesem Abschnitt wird nicht gesprochen.")
    a, b = max(0, w[0][1] - .12), w[-1][2] + .3
    if b - a > 180:
        raise ValueError("Clip ist länger als 3 Minuten.")
    return a, b, [(x[0], x[1] - a, x[2] - a) for x in w]


def quellordner(name):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", name):
        raise ValueError("Name nur mit a-z, 0-9 und Bindestrich.")
    return s.BUERO / "quellen" / name


def mitschrift(datei, name):
    if not (HIER / ".stimmen/ohren/fertig").exists():
        raise ValueError("Erst ausführen: bash buero/ohren_einrichten.sh")
    datei = Path(datei).resolve(strict=True)
    o = quellordner(name); o.mkdir(parents=True, exist_ok=True)
    r = subprocess.run([str(HIER / ".stimmen/venv/bin/python"), str(HIER / "hoeren_lokal.py"),
                        str(datei), str(o / "woerter.json")], stderr=subprocess.PIPE, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-600:])
    w = json.loads((o / "woerter.json").read_text("utf-8"))
    (o / "mitschrift.txt").write_text(mitschrift_text(w), "utf-8")
    (o / "quelle.json").write_text(json.dumps({"datei": str(datei)}))
    return o / "mitschrift.txt", len(w)


def clip(name, vid, start, ende, titel, quelle, erlaubnis="", layout="ganz", x=0.5):
    if not 0 <= x <= 1:
        raise ValueError("--x muss zwischen 0 (links) und 1 (rechts) liegen.")
    o = quellordner(name)
    datei = json.loads((o / "quelle.json").read_text())["datei"]
    a, b, w = ausschnitt(json.loads((o / "woerter.json").read_text("utf-8")), start, ende)
    (s.BUERO / "videos" / vid).mkdir(parents=True, exist_ok=True)
    ziel = s.ordner_von(vid)
    if (ziel / "drehbuch.json").exists() and json.loads((ziel / "drehbuch.json").read_text("utf-8")).get("art") != "clip":
        raise ValueError(f"'{vid}' ist schon ein anderes Video.")
    if layout == "fuellen":
        bild = f"[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:x='(iw-1080)*{x}'[b]"
    else:      # ganzes Bild vor unscharfem Hintergrund
        bild = ("[0:v]split[h][v];[h]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=12:3,"
                "eq=brightness=-0.15,scale=1080:1920[h2];[v]scale=1080:1240:force_original_aspect_ratio=decrease[v2];"
                "[h2][v2]overlay=(W-w)/2:(H-h)/2-60[b]")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        ass = s.untertitel(w, 3)
        ass = ass.replace("\n\n[Events]", "\nStyle: T,Inter,76,&H00101010,&H00FFFFFF,&H00FFFFFF,-1,3,14,0,8,110,150,230\n\n[Events]")
        kopf = titel.replace("\\", "").replace("{", "(").replace("}", ")").replace("\n", " ")
        (tmp / "u.ass").write_text(ass + f"Dialogue: 1,0:00:00.00,{s._zeit(b - a)},T,{kopf}\n", "utf-8")
        s.lauf("ffmpeg", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", datei, "-filter_complex",
               f"{bild};[b]fps=30,setsar=1,ass={tmp / 'u.ass'},format=yuv420p[v];"
               f"[0:a]loudnorm=I=-15:TP=-1.5,aresample=44100,afade=t=in:d=0.04,afade=t=out:st={b - a - .12:.3f}:d=0.12[a]",
               "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
               "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", ziel / "video.mp4")
    s.lauf("ffmpeg", "-y", "-ss", "0.5", "-i", ziel / "video.mp4", "-frames:v", "1", ziel / "titelbild.png")
    (ziel / "drehbuch.json").write_text(json.dumps(dict(
        art="clip", titel=titel, aufnahme=name, von=round(a, 2), bis=round(b, 2), wortlaut=" ".join(x[0] for x in w),
        quellen=[quelle], erlaubnis=erlaubnis.strip(), beschreibung="", hashtags=[], muster=[]),
        ensure_ascii=False, indent=2), "utf-8")
    return ziel / "video.mp4", b - a


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    u = p.add_subparsers(dest="cmd", required=True)
    c = u.add_parser("mitschrift"); c.add_argument("datei"); c.add_argument("--name", required=True)
    c = u.add_parser("schneiden"); c.add_argument("name"); c.add_argument("--id", required=True)
    c.add_argument("--start", required=True); c.add_argument("--ende", required=True)
    c.add_argument("--titel", required=True); c.add_argument("--quelle", required=True)
    c.add_argument("--erlaubnis", default=""); c.add_argument("--layout", choices=["ganz", "fuellen"], default="ganz")
    c.add_argument("--x", type=float, default=.5, help="Ausschnitt bei 'fuellen': 0 links, 1 rechts")
    a = p.parse_args()
    try:
        if a.cmd == "mitschrift":
            z, n = mitschrift(a.datei, a.name); print(f"Fertig: {z} ({n} Wörter)")
        else:
            z, d = clip(a.name, a.id, sekunden(a.start), sekunden(a.ende), a.titel, a.quelle, a.erlaubnis, a.layout, a.x)
            print(f"Fertig: {z} ({d:.1f} s)" + ("" if a.erlaubnis.strip() else " NUR ENTWURF: Erlaubnis fehlt."))
    except (ValueError, OSError, RuntimeError) as e:
        sys.exit(f"Fehler: {e}")
