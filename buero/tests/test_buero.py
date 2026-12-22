import json, sys, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import pytest
sys.path.insert(0, str(Path(__file__).parents[1]))
import clips, freigabe, gedaechtnis as g, hochladen as h, schneiden as s, ton


@pytest.fixture(autouse=True)
def buero(tmp_path, monkeypatch):
    monkeypatch.setattr(g, "ORDNER", tmp_path / "muster")
    monkeypatch.setattr(s, "BUERO", tmp_path)
    o = tmp_path / "videos" / "v1"
    o.mkdir(parents=True)
    (o / "video.mp4").write_bytes(b"film")
    (o / "drehbuch.json").write_text("{}")
    return o


def test_muster_braucht_drei_verschiedene_belege():
    m = g.neu("Frage zuerst", "einstieg", "Beginnt mit Frage", "scout")
    for i in range(2):
        g.beleg(m["id"], f"q{i}", "n", "scout")
    with pytest.raises(ValueError):
        g.beleg(m["id"], "q1", "doppelt", "scout")
    with pytest.raises(ValueError):
        g.pruefen(m["id"], "bestaetigt", "x")
    g.beleg(m["id"], "q2", "n", "scout")
    assert g.pruefen(m["id"], "bestaetigt", "x")["status"] == "bestaetigt"


def test_doppeltes_muster_und_umlaute():
    assert g.neu("Größe Übung!", "optik", "b", "x")["id"] == "groesse-uebung"
    with pytest.raises(ValueError):
        g.neu("groesse uebung", "optik", "b", "x")


def test_briefing_zeigt_ergebnisse():
    assert "leer" in g.briefing()
    g.neu("A", "thema", "b", "x"); g.ergebnis("a", "v1", 10, ""); g.ergebnis("a", "v1", 500, "gut")
    assert "500 Aufrufe" in g.briefing() and "10 Aufrufe" not in g.briefing()


def test_wortzeiten():
    al = dict(characters=list("Hi du"), character_start_times_seconds=[0, 1, 2, 3, 4],
              character_end_times_seconds=[1, 2, 3, 4, 5])
    assert ton.woerter_aus_zeichen(al) == [("Hi", 0, 2), ("du", 3, 5)]


def test_untertitel_ueberlappen_nicht_und_sind_sicher():
    t = s.untertitel(ton.woerter_geschaetzt("Eins {zwei} drei. Vier fünf"), 3)
    z = [x.split(",") for x in t.splitlines() if x.startswith("Dialogue")]
    assert len(z) == 5 and all(a[2] <= b[1] for a, b in zip(z, z[1:]))
    assert "(zwei)" in t


def test_drehbuch_fehler(buero):
    with pytest.raises(ValueError, match="Text fehlt"):
        s.pruefe_drehbuch({"szenen": [{"text": " "}]}, buero)
    with pytest.raises(ValueError, match="im Videoordner"):
        s.pruefe_drehbuch({"szenen": [{"text": "a", "bild": "../../x.png"}]}, buero)
    with pytest.raises(ValueError):
        s.ordner_von("../v1")


def frei():
    freigabe.eintragen("v1", "rechte", True, ""); freigabe.eintragen("v1", "qualitaet", True, "")
    freigabe.eintragen("v1", "mensch", True, "")


def test_mensch_erst_nach_pruefungen_und_aenderung_hebt_auf(buero):
    with pytest.raises(ValueError):
        freigabe.eintragen("v1", "mensch", True, "")
    frei()
    assert freigabe.ist_frei("v1")
    (buero / "video.mp4").write_bytes(b"neu")
    assert not freigabe.ist_frei("v1")


def test_spaeteres_nein_sperrt():
    frei(); freigabe.eintragen("v1", "rechte", False, "Musik")
    assert not freigabe.ist_frei("v1")


def test_stuecke():
    assert h.stuecke(10, 100) == (10, [(0, 9)])
    assert h.stuecke(250, 100) == (100, [(0, 99), (100, 249)])
    with pytest.raises(ValueError):
        h.stuecke(0)


def test_hochladen_nur_frei_und_nur_einmal(buero):
    bekommen = {}

    class T(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_POST(self):
            bekommen["init"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.send_response(200); self.end_headers()
            self.wfile.write(json.dumps({"data": {"publish_id": "p1", "upload_url": url + "/up"},
                                         "error": {"code": "ok"}}).encode())
        def do_PUT(self):
            bekommen["film"] = self.rfile.read(int(self.headers["Content-Length"]))
            bekommen["range"] = self.headers["Content-Range"]
            self.send_response(201); self.end_headers()

    srv = HTTPServer(("127.0.0.1", 0), T); url = f"http://127.0.0.1:{srv.server_port}"
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with pytest.raises(ValueError, match="Nicht freigegeben"):
        h.hochladen("v1", url)
    assert not bekommen
    frei()
    assert h.hochladen("v1", url) == "p1"
    assert bekommen["film"] == b"film" and bekommen["range"] == "bytes 0-3/4"
    with pytest.raises(ValueError, match="schon hochgeladen"):
        h.hochladen("v1", url)
    srv.shutdown()


def test_woerter_bleiben_in_ihrem_satz():
    w = ton.woerter_aus_saetzen([("Hallo du.", 0, 1), ("Und tschüss.", 1.2, 2)])
    assert [x[0] for x in w] == ["Hallo", "du.", "Und", "tschüss."]
    assert w[1][2] == pytest.approx(1) and w[2][1] == 1.2 and w[3][2] == pytest.approx(2)


def test_zeiten():
    assert clips.sekunden("1:02:30") == 3750 and clips.sekunden("12:30.5") == 750.5
    with pytest.raises(ValueError):
        clips.sekunden("abc")


def test_ausschnitt_schneidet_keine_woerter_an():
    w = [["eins", 1, 1.4], ["zwei.", 1.5, 2], ["drei", 3, 3.5]]
    a, b, x = clips.ausschnitt(w, 1.1, 2.5)
    assert a == pytest.approx(.88) and b == pytest.approx(2.3) and [i[0] for i in x] == ["eins", "zwei."]
    with pytest.raises(ValueError):
        clips.ausschnitt(w, 5, 6)
    with pytest.raises(ValueError):
        clips.ausschnitt(w, 2, 1)


def test_clip_ohne_erlaubnis_bleibt_gesperrt(buero):
    (buero / "drehbuch.json").write_text(json.dumps({"art": "clip", "erlaubnis": ""}))
    with pytest.raises(ValueError, match="Erlaubnis"):
        freigabe.eintragen("v1", "rechte", True, "")
    (buero / "drehbuch.json").write_text(json.dumps({"art": "clip", "erlaubnis": "Zusage per Mail"}))
    frei()
    assert freigabe.ist_frei("v1")
