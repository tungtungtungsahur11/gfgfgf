#!/usr/bin/env python3
"""Kontrolle vor dem Hochladen. Drei Häkchen, jeweils an genau diese Datei gebunden:
rechte + qualitaet (Agenten) und danach 'freigeben' (nur der Mensch)."""
import argparse, datetime, hashlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from schneiden import ordner_von


def abdruck(ordner):
    """Video und Drehbuch (mit Beschreibungstext) zusammen."""
    h = hashlib.sha256()
    for n in ("video.mp4", "drehbuch.json"):
        p = ordner / n
        if not p.exists():
            raise ValueError(f"{n} fehlt.")
        h.update(hashlib.sha256(p.read_bytes()).digest())
    return h.hexdigest()


def stand(vid):
    o = ordner_von(vid)
    p = o / "freigabe.json"
    d = json.loads(p.read_text("utf-8")) if p.exists() else {}
    jetzt = abdruck(o)
    return {k: v for k, v in d.items() if v["abdruck"] == jetzt}


def eintragen(vid, was, ok, notiz):
    o, d = ordner_von(vid), stand(vid)
    if was == "mensch" and not all(d.get(k, {}).get("ok") for k in ("rechte", "qualitaet")):
        raise ValueError("Erst müssen Rechte und Qualität für diese Fassung geprüft sein.")
    if ok and was in ("rechte", "mensch"):
        b = json.loads((o / "drehbuch.json").read_text("utf-8"))
        if b.get("art") == "clip" and not b.get("erlaubnis"):
            raise ValueError("Fremde Aufnahme ohne eingetragene Erlaubnis.")
    if was != "mensch":
        d.pop("mensch", None)
    d[was] = dict(ok=ok, notiz=notiz, abdruck=abdruck(o),
                  am=datetime.datetime.now().isoformat(timespec="seconds"))
    (o / "freigabe.json").write_text(json.dumps(d, ensure_ascii=False, indent=2), "utf-8")


def ist_frei(vid):
    d = stand(vid)
    return all(d.get(k, {}).get("ok") for k in ("rechte", "qualitaet", "mensch"))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    s = p.add_subparsers(dest="cmd", required=True)
    a = s.add_parser("pruefung"); a.add_argument("id"); a.add_argument("was", choices=["rechte", "qualitaet"])
    a.add_argument("urteil", choices=["ok", "nein"]); a.add_argument("--notiz", required=True)
    a = s.add_parser("freigeben"); a.add_argument("id")
    a = s.add_parser("status"); a.add_argument("id")
    x = p.parse_args()
    try:
        if x.cmd == "pruefung":
            eintragen(x.id, x.was, x.urteil == "ok", x.notiz)
        elif x.cmd == "freigeben":
            eintragen(x.id, "mensch", True, "vom Menschen freigegeben")
        for k in ("rechte", "qualitaet", "mensch"):
            e = stand(x.id).get(k)
            print(f"{k:10}", "offen" if not e else ("ok" if e["ok"] else "NEIN") + f" ({e['notiz']})")
        print("Hochladen erlaubt:", "ja" if ist_frei(x.id) else "nein")
    except (ValueError, OSError) as e:
        sys.exit(f"Fehler: {e}")
