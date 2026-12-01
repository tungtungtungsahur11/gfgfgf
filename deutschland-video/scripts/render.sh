#!/usr/bin/env bash
# Vollstaendige Pipeline: Karte -> Voiceover -> Musik/SFX -> Video -> Final-Encode
set -euo pipefail
cd "$(dirname "$0")/.."
PY="${PYTHON:-python3}"
SKIP_AUDIO="${SKIP_AUDIO:-0}"
mkdir -p out

if [ "$SKIP_AUDIO" != "1" ]; then
  node scripts/build-map.mjs
  "$PY" scripts/generate_voiceover.py
  "$PY" scripts/generate_music_sfx.py
fi

BROWSER_ARGS=()
if [ -n "${REMOTION_BROWSER:-}" ]; then BROWSER_ARGS=(--browser-executable "$REMOTION_BROWSER"); fi

npx remotion render src/index.ts Deutschland out/raw.mp4 \
  --codec h264 --crf 16 --pixel-format yuv420p --audio-codec aac --audio-bitrate 320k \
  --concurrency "${CONCURRENCY:-4}" "${BROWSER_ARGS[@]}"

# Finaler Export: H.264 High Profile, 60 fps, Faststart (Social-Upload)
# Audio: zweistufige EBU-R128-Normalisierung auf -14 LUFS, True Peak <= -1 dBTP
MEAS=$(ffmpeg -hide_banner -i out/raw.mp4 -af "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
mi=$(echo "$MEAS" | grep input_i | grep -oE '[-0-9.]+'); mtp=$(echo "$MEAS" | grep input_tp | grep -oE '[-0-9.]+')
mlra=$(echo "$MEAS" | grep input_lra | grep -oE '[-0-9.]+'); mth=$(echo "$MEAS" | grep input_thresh | grep -oE '[-0-9.]+')
off=$(echo "$MEAS" | grep target_offset | grep -oE '[-0-9.]+')
ffmpeg -y -loglevel error -i out/raw.mp4 \
  -c:v libx264 -profile:v high -level 4.2 -preset slow -crf 17 -pix_fmt yuv420p -r 60 \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$mi:measured_TP=$mtp:measured_LRA=$mlra:measured_thresh=$mth:offset=$off:linear=true,alimiter=limit=0.89:level=false" \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart out/deutschland-wendepunkt.mp4

npx remotion still src/index.ts Deutschland out/cover.jpg --frame=330 "${BROWSER_ARGS[@]}" || true
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of compact out/deutschland-wendepunkt.mp4
echo "Fertig: out/deutschland-wendepunkt.mp4"
