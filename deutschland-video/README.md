# Deutschland – Wie eine Wirtschaftsmacht langsam zerfällt

Programmatisch erzeugte Motion-Graphics-Doku für TikTok, Instagram Reels und YouTube Shorts.
Gebaut mit **Remotion (React + TypeScript)**, lokaler **Coqui-TTS-Sprecherstimme**, selbst synthetisierter Musik und selbst synthetisierten Soundeffekten sowie **FFmpeg** für den Export.

| Eigenschaft | Wert |
|---|---|
| Format | 9:16, 1080 × 1920 px |
| Framerate | 60 fps |
| Länge | ≈ 66 s (Länge folgt automatisch der Sprecherspur) |
| Video / Audio | H.264 High Profile, yuv420p · AAC 320 kbit/s, 48 kHz, −14 LUFS |
| Sprache | Deutsch, männlicher Sprecher, wortgenau synchronisierte Untertitel |
| Ergebnis | `out/deutschland-wendepunkt.mp4` (+ `out/cover.jpg`); fertige Fassung liegt in `release/` |

## Schnellstart

```bash
# 1) Node-Abhängigkeiten
npm install

# 2) Python-Umgebung für Voiceover und Audio (Python 3.10–3.12)
python3 -m venv .venv && . .venv/bin/activate
pip install torch torchaudio coqui-tts torchcodec gruut gruut-lang-de soundfile scipy numpy pillow
sudo apt-get install -y ffmpeg espeak-ng   # ffmpeg mit rubberband-Filter

# 3) Sprachmodell (männliche deutsche Stimme "Thorsten", VITS, ~300 MB)
mkdir -p models && cd models
curl -LO https://github.com/coqui-ai/TTS/releases/download/v0.7.0_models/tts_models--de--thorsten--vits.zip
unzip tts_models--de--thorsten--vits.zip && cd ..
export TTS_MODEL_DIR=$PWD/models/tts_models--de--thorsten--vits

# 4) Alles erzeugen und rendern (Karte → Stimme → Musik/SFX → Video → Final-Encode)
PYTHON=.venv/bin/python npm run render
```

* Vorschau / Bearbeitung: `npm run studio`
* Nur das Video neu rendern (Audio unverändert): `SKIP_AUDIO=1 npm run render`
* Eigenen Chromium nutzen: `REMOTION_BROWSER=/pfad/zu/chrome-headless-shell npm run render`
* QA-Standbilder: `node scripts/preview-frames.mjs out/preview 120 900 2400`

## Projektstruktur

```
script/voiceover.json          Sprechertext je Szene (+ Markup für Untertitel-Farben und Zahlen)
scripts/
  generate_voiceover.py        TTS → public/audio/voiceover.wav + src/data/timeline.json
  generate_music_sfx.py        Score + Soundeffekte (prozedural, lizenzfrei)
  build-map.mjs                Deutschland-Umriss (Natural Earth) → src/data/germany.json
  render.sh                    komplette Pipeline inkl. FFmpeg-Endexport
  preview-frames.mjs           QA-Standbilder
src/
  config/design.ts             zentrale Designkonfiguration (Farben, Typo, Safe Zones, Easing)
  data/economy.json            alle Wirtschaftsdaten (mit Quellen-IDs)
  data/sources.json            Quellenverzeichnis (wird im Video eingeblendet)
  data/timeline.json           erzeugt: Szenen-, Satz- und Wort-Timing
  components/                  Diagramme, Karte, Illustrationen, Untertitel, Ebenen
  scenes/S1Hook … S8Frage      je eine Komponente pro Szene
  Video.tsx                    Komposition: Szenen, Übergänge, Voiceover, Musik, SFX
SOURCES.md                     Quellen- und Methodikübersicht
```

## Version 2: Dramaturgie, Stimme und Musik

**Storyboard (8 Szenen):** Hook „Deutschland … zerfällt“ → Einst (Motor Europas) → Heute (Stagnation, Industrie, Stellen, Ausland) → Geldbeutel (Wohnen · Lebensmittel · Energie) → Tiefer (Infrastruktur · Digitalisierung · Bürokratie · Alterung) → Ursachen (Zeitleiste, Höhepunkt) → Wendung (Musik bricht ab) → Frage (Abstieg oder Neuanfang?).

**Sprechregie** (`script/voiceover.json`, nichts davon wird mitgesprochen):
* `rate` je Satz: Schlüsselaussagen langsamer (bis 1,25), Übergänge schneller (≈ 0,95)
* `emph`: Betonungswörter werden über die vom Modell vorhergesagten Phonemdauern um 30 % gedehnt und um +2 dB angehoben
* `pauseAfter`: dramaturgische Pausen (z. B. nach „Deutschland.“ und nach „Schafft Deutschland den Wandel?“)
* Je Satz werden 5 Takes erzeugt. Automatisch gewählt wird der mit der größten Tonhöhenvariation, also der am wenigsten monotone; Ausreißer beim Tempo werden verworfen.
* Satzanfänge werden auf das Achtelraster der Musik (92 BPM) gelegt. Dadurch fallen Schnitte, Stimme und Musik zusammen.
* Mastering: Entrauschen (afftdn), Tieferlegen um ≈ 1,2 Halbtöne mit erhaltenen Formanten, EQ (Wärme 115 Hz, Schlammabsenkung 330 Hz, Präsenz 3,4 kHz), De-Esser, Kompressor, Limiter. Der Endmix wird zweistufig auf −14 LUFS normalisiert, True Peak ≤ −1 dBTP.

**Score** (`scripts/generate_music_sfx.py`): Er ist vollständig synthetisiert und damit lizenzfrei: Sub-Drone, Uhr-Ticken, Pulsbass in Achteln und Sechzehnteln, Streicherflächen, Spiccato- und Tremolo-Streicher, Braams, Taiko-Rhythmus, aufsteigende Synth-Arpeggios, Riser und Swells. Der Spannungsbogen folgt den tatsächlichen Szenengrenzen. Gezielte Stille gibt es vor „zerfällt“, nach dem Höhepunkt und vor dem finalen Hit. Unter der Stimme wird die Musik automatisch um 9 dB abgesenkt, die Hits um 4 dB. Alle Hit-Zeitpunkte landen in `src/data/music.json`; das Bild reagiert darauf mit Zoom-Punch, Lichtblitz und rotem Glühen.

**ElevenLabs (optional):** Das Projekt ist darauf vorbereitet, die Stimme zu ersetzen. Der hinterlegte API-Key hatte allerdings keine Berechtigung für „Text to Speech“. Mit einem Key, der diese Berechtigung hat, lässt sich `public/audio/voiceover.wav` über den Endpunkt `/v1/text-to-speech/{voice_id}/with-timestamps` erzeugen. Die Zeichen-Zeitstempel ersetzen dann die Wortzeiten in `timeline.json`.

## So funktioniert die Synchronisation

1. `generate_voiceover.py` synthetisiert jeden Satz einzeln mit dem VITS-Modell.
2. Das Modell liefert für jedes Phonem eine vorhergesagte Dauer. Über die Leerzeichen-Token ergeben sich daraus **exakte Wortgrenzen**. Eine nachträgliche Spracherkennung ist nicht nötig.
3. Die Satzanfänge werden auf das Beat-Raster gelegt, daraus ergeben sich die Szenengrenzen → `timeline.json`.
4. In den Szenen werden Animationen über `cue("szene", "Wort")` an gesprochene Wörter gekoppelt.

## Design

* Palette: Hintergrund `#0B0D10`, Weiß `#F5F5F5`, Rot `#FF3B30` (negativ), Grau `#8A8F98`, Grün `#34C759` (positiv), Gold `#D4AF37` (historische Stärke).
* Typografie: Inter Tight (Headlines) und Inter (Text), lokal eingebunden (SIL OFL).
* Safe Zones: oben 220 px, unten ≥ 380 px, rechts 150 px frei für die Bedienelemente der Plattformen. Untertitel liegen bei y = 1360–1540.
* Effekte: kinetische Typografie mit Maskenreveal, Spring-Animationen, Kamerafahrt pro Szene, Parallax-Partikel, Wisch- und Zoom-Übergänge mit Bewegungsunschärfe, Filmkorn und Vignette.

## Audio

* **Stimme:** Coqui TTS, Modell `tts_models/de/thorsten/vits` (Thorsten-Voice, CC0). Nachbearbeitung mit FFmpeg: leicht tiefer gelegt (Formanten erhalten), EQ, Kompressor, −16 LUFS.
* **Musik:** cineastischer Score, vollständig in Python synthetisiert (Details siehe Version 2). Es werden keine Fremdsamples verwendet, daher gibt es keine Lizenzfragen.
* **SFX:** Bass-Hit, Whoosh, Klick, Tick, Impact, Rolltor, Riser, Glitch, Papier. Alles synthetisiert.

## Abhängigkeiten, Lizenzen und transparente Hinweise

* Es wird **kein API-Schlüssel und kein Cloud-Dienst** benötigt. Alles läuft lokal.
* Downloads beim Setup: npm-Pakete, PyPI-Pakete und das Thorsten-Modell von GitHub Releases.
* Kartendaten: Natural Earth (Public Domain) über das npm-Paket `world-atlas`.
* Die TTS-Stimme ist eine neuronale Open-Source-Stimme. Sie klingt natürlich, erreicht aber nicht die Qualität eines professionellen Sprechers. Für die Veröffentlichung kann `public/audio/voiceover.wav` durch eine Studioaufnahme ersetzt werden. Danach sollte das Timing aus dieser Aufnahme neu ermittelt werden, z. B. mit WhisperX, oder es wird manuell angepasst.
* Die Bevölkerungspyramide und die Kennzeichnung der Industriestandorte sind **schematische bzw. symbolische Darstellungen** und im Video ausdrücklich so beschriftet. Alle Zahlenwerte stammen aus den Quellen in `SOURCES.md`.
