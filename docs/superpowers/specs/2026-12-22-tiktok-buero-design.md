# TikTok-Büro: Design (kurz)

**Ziel:** 20 Agenten beobachten Trends, erkennen Muster, geben sie über ein gemeinsames
Gedächtnis weiter und erzeugen daraus komplett eigene Kurzvideos.

**Entschieden vom Auftraggeber:** 2 Chefs, 3 Cutter, 3 Uploader, mehr als 15 Agenten erlaubt,
alles wird selbst erzeugt, Bau freigegeben.

**Ansätze:**
1. *Claude-Code-Agenten + Start-Befehl + kleine Werkzeuge (gewählt).* Läuft in Schichten, kein eigener Server.
2. Eigenes Programm über die Claude-API: liefe dauerhaft, braucht aber Server, Schlüssel und Pflege.
3. Nur eine Büro-Animation: hübsch, erzeugt aber keine Videos.

**Eigene Festlegungen:** Python (nur Standardbibliothek), ffmpeg, Chromium für Bilder; ein
Muster gilt erst mit 3 verschiedenen Belegen; Freigabe hängt am Fingerabdruck der Videodatei;
Upload nur als TikTok-Entwurf, veröffentlicht wird von Hand in der App.

**Nicht-Ziele:** fremde Videos herunterladen oder neu hochladen, automatisches Veröffentlichen,
gefälschte Klicks oder Kommentare.
