#!/usr/bin/env python3
"""Schickt ein freigegebenes Video als ENTWURF in den TikTok-Posteingang.
Veröffentlicht wird danach von Hand in der TikTok-App.

Braucht eine TikTok-Entwickler-App mit dem Recht video.upload. Der Zugangsschlüssel kommt
aus TIKTOK_ACCESS_TOKEN oder wird vom Netzwerk-Proxy eingesetzt."""
import argparse, json, os, sys, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from freigabe import abdruck, ist_frei
from schneiden import ordner_von

API = "https://open.tiktokapis.com"
STUECK = 32 * 1024 * 1024


def stuecke(groesse, stueck=STUECK):
    """TikTok-Regel: Anzahl abgerundet, das letzte Stück nimmt den Rest mit."""
    if groesse <= 0:
        raise ValueError("Das Video ist leer.")
    if groesse <= stueck:
        return groesse, [(0, groesse - 1)]
    n = groesse // stueck
    return stueck, [(i * stueck, groesse - 1 if i == n - 1 else (i + 1) * stueck - 1) for i in range(n)]


def hochladen(vid, api=API):
    o = ordner_von(vid)
    if not ist_frei(vid):
        raise ValueError("Nicht freigegeben (oder nach der Freigabe geändert).")
    beleg = o / "hochgeladen.json"
    fassung = abdruck(o)
    if beleg.exists() and json.loads(beleg.read_text())["abdruck"] == fassung:
        raise ValueError("Diese Fassung wurde schon hochgeladen.")
    daten = (o / "video.mp4").read_bytes()
    groesse, teile = stuecke(len(daten))
    req = urllib.request.Request(
        api + "/v2/post/publish/inbox/video/init/",
        json.dumps({"source_info": {"source": "FILE_UPLOAD", "video_size": len(daten),
                                    "chunk_size": groesse, "total_chunk_count": len(teile)}}).encode(),
        {"Content-Type": "application/json; charset=UTF-8",
         "Authorization": "Bearer " + os.environ.get("TIKTOK_ACCESS_TOKEN", "proxy")})
    with urllib.request.urlopen(req, timeout=60) as r:
        antwort = json.load(r)
    if antwort.get("error", {}).get("code", "ok") != "ok":
        raise RuntimeError(f"TikTok: {antwort['error']}")
    info = antwort["data"]
    for a, b in teile:
        put = urllib.request.Request(info["upload_url"], daten[a:b + 1], {
            "Content-Type": "video/mp4", "Content-Range": f"bytes {a}-{b}/{len(daten)}"}, method="PUT")
        urllib.request.urlopen(put, timeout=300).close()
    beleg.write_text(json.dumps({"publish_id": info["publish_id"], "abdruck": fassung}))
    return info["publish_id"]


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("id")
    try:
        print("Als Entwurf gesendet, publish_id:", hochladen(p.parse_args().id))
    except urllib.error.HTTPError as e:
        sys.exit(f"Fehler: TikTok HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    except (ValueError, OSError, RuntimeError) as e:
        sys.exit(f"Fehler: {e}")
