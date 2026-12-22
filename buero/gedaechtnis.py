#!/usr/bin/env python3
"""Gemeinsames Gedächtnis des Büros. Jedes Muster ist eine eigene Datei,
damit mehrere Agenten gleichzeitig schreiben können."""
import argparse, datetime, json, os, re, sys, tempfile
from pathlib import Path

ORDNER = Path(__file__).parent / "gedaechtnis" / "muster"
ARTEN = ["einstieg", "aufbau", "sound", "thema", "optik", "laenge"]
MIN_BELEGE = 3


def _heute():
    return datetime.date.today().isoformat()


def slug(name):
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        name = name.lower().replace(a, b)
    s = re.sub(r"[^a-z0-9]+", "-", name).strip("-")
    if not s:
        raise ValueError("Der Name braucht Buchstaben oder Zahlen.")
    return s[:60]


def laden(mid):
    p = ORDNER / f"{slug(mid)}.json"
    if not p.exists():
        raise ValueError(f"Muster '{mid}' gibt es nicht.")
    return json.loads(p.read_text("utf-8"))


def speichern(m):
    ORDNER.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=ORDNER, suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(m, f, ensure_ascii=False, indent=2)
    os.replace(tmp, ORDNER / f"{m['id']}.json")


def alle():
    return [json.loads(p.read_text("utf-8")) for p in sorted(ORDNER.glob("*.json"))]


def neu(name, art, beschreibung, von):
    if art not in ARTEN:
        raise ValueError(f"Art muss eine von {ARTEN} sein.")
    mid = slug(name)
    if (ORDNER / f"{mid}.json").exists():
        raise ValueError(f"'{mid}' gibt es schon. Bitte mit 'beleg' ergänzen.")
    m = dict(id=mid, name=name, art=art, beschreibung=beschreibung, status="verdacht",
             gemeldet_von=von, seit=_heute(), belege=[], pruefung="", ergebnisse=[])
    speichern(m)
    return m


def beleg(mid, quelle, notiz, von):
    m = laden(mid)
    if any(b["quelle"] == quelle for b in m["belege"]):
        raise ValueError("Diese Quelle ist bei dem Muster schon eingetragen.")
    m["belege"].append(dict(quelle=quelle, notiz=notiz, von=von, am=_heute()))
    speichern(m)
    return m


def pruefen(mid, urteil, begruendung):
    m = laden(mid)
    if urteil not in ("bestaetigt", "widerlegt", "verdacht"):
        raise ValueError("Urteil: bestaetigt, widerlegt oder verdacht.")
    if urteil == "bestaetigt" and len(m["belege"]) < MIN_BELEGE:
        raise ValueError(f"Nur {len(m['belege'])} Belege, nötig sind {MIN_BELEGE}.")
    m.update(status=urteil, pruefung=begruendung)
    speichern(m)
    return m


def ergebnis(mid, video, aufrufe, notiz):
    m = laden(mid)
    if aufrufe < 0:
        raise ValueError("Aufrufe können nicht negativ sein.")
    m["ergebnisse"] = [e for e in m["ergebnisse"] if e["video"] != video]
    m["ergebnisse"].append(dict(video=video, aufrufe=aufrufe, notiz=notiz, am=_heute()))
    speichern(m)
    return m


def briefing():
    """Text, den jeder Kollege vor der Arbeit liest."""
    titel = {"bestaetigt": "BESTÄTIGT (benutzen)", "verdacht": "VERDACHT (nur zum Testen)",
             "widerlegt": "WIDERLEGT (nicht benutzen)"}
    muster, teile = alle(), []
    for status, kopf in titel.items():
        gruppe = [m for m in muster if m["status"] == status]
        if not gruppe:
            continue
        gruppe.sort(key=lambda m: -max([e["aufrufe"] for e in m["ergebnisse"]], default=0))
        teile.append(f"## {kopf}")
        for m in gruppe:
            zeile = f"- [{m['id']}] ({m['art']}) {m['name']}: {m['beschreibung']} | {len(m['belege'])} Belege"
            if m["pruefung"]:
                zeile += f" | Prüfung: {m['pruefung']}"
            for e in m["ergebnisse"]:
                zeile += f" | Eigenes Video {e['video']}: {e['aufrufe']} Aufrufe. {e['notiz']}"
            teile.append(zeile)
    return "\n".join(teile) or "Das Gedächtnis ist noch leer."


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    s = p.add_subparsers(dest="cmd", required=True)
    s.add_parser("briefing")
    a = s.add_parser("neu")
    a.add_argument("name"); a.add_argument("--art", required=True, choices=ARTEN)
    a.add_argument("--beschreibung", required=True); a.add_argument("--von", required=True)
    a = s.add_parser("beleg")
    a.add_argument("id"); a.add_argument("--quelle", required=True)
    a.add_argument("--notiz", required=True); a.add_argument("--von", required=True)
    a = s.add_parser("pruefen")
    a.add_argument("id"); a.add_argument("urteil"); a.add_argument("--begruendung", required=True)
    a = s.add_parser("ergebnis")
    a.add_argument("id"); a.add_argument("--video", required=True)
    a.add_argument("--aufrufe", type=int, required=True); a.add_argument("--notiz", default="")
    x = p.parse_args(argv)
    try:
        if x.cmd == "briefing":
            print(briefing()); return
        m = {"neu": lambda: neu(x.name, x.art, x.beschreibung, x.von),
             "beleg": lambda: beleg(x.id, x.quelle, x.notiz, x.von),
             "pruefen": lambda: pruefen(x.id, x.urteil, x.begruendung),
             "ergebnis": lambda: ergebnis(x.id, x.video, x.aufrufe, x.notiz)}[x.cmd]()
        print(f"OK: {m['id']} [{m['status']}], {len(m['belege'])} Belege")
    except ValueError as e:
        sys.exit(f"Fehler: {e}")


if __name__ == "__main__":
    main()
