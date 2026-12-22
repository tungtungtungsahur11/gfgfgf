# TikTok-Büro

20 Agenten beobachten Trends, merken sich Muster und erzeugen eigene Kurzvideos.

| Team | Agenten |
|---|---|
| Chefs | `chef-inhalt`, `chef-qualitaet` |
| Scouts | `scout-sounds`, `scout-einstiege`, `scout-themen`, `scout-konkurrenz` |
| Analysten | `analyst-muster`, `analyst-zweifler` |
| Autoren | `autor-ideen`, `autor-drehbuch` |
| Cutter | `cutter-schnell`, `cutter-erzaehlend`, `cutter-erklaerend` |
| Ton, Bild, Rechte | `ton-stimme`, `titelbild`, `rechte-pruefer` |
| Uploader | `uploader-texte`, `uploader-zeitplan`, `uploader-versand` |
| Auswertung | `auswerter` |

## Benutzen
- `/schicht klein Thema`: 6 Agenten, 1 Video
- `/schicht gross Thema`: alle 20, bis zu 3 Videos
- `/schicht clips NAME DATEI`: Highlights aus einer langen Aufnahme mit Originalton. Freigabe nur mit eingetragener Erlaubnis des Urhebers
- `/schicht zahlen`: Aufrufe eintragen, damit das Büro dazulernt

Das Thema steht in `kanal.json`. Neue Kollegen: eine Datei in `.claude/agents/` anlegen und in `.claude/skills/schicht/SKILL.md` einplanen.

## Gedächtnis
Ein Muster beginnt als **Verdacht**. Erst mit drei verschiedenen Belegen und nach der Prüfung durch den Zweifler wird es **bestätigt**. Ansehen: `python3 buero/gedaechtnis.py briefing`

## Voraussetzungen
- Python 3, ffmpeg, Node mit Playwright
- Stimme: `bash buero/stimme_einrichten.sh` holt die kostenlose deutsche Stimme „Thorsten“ (CC0). Alternative: in `kanal.json` `"stimme": "elevenlabs"` setzen, dafür braucht der Schlüssel das Recht „Text to Speech“
- Versand: TikTok-Entwickler-App mit dem Recht `video.upload`, sonst Video von Hand hochladen

## Grenzen
- Die Agenten lesen Texte und Zahlen über Trends, sie schauen keine Videos an.
- TikTok-Profile sind lesbar, Videolisten und Trend-Ranglisten derzeit nicht. Trends kommen deshalb vor allem aus der Websuche.
- Der Versand erzeugt nur Entwürfe. Er ist gegen einen Testserver geprüft, noch nicht mit echtem TikTok-Konto.
- Fertige Videodateien werden nicht in git gespeichert.

Tests: `python3 -m pytest buero/tests`
