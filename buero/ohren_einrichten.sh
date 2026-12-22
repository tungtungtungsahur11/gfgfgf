#!/usr/bin/env bash
# Holt die lokale Spracherkennung (NVIDIA Parakeet v3, CC-BY-4.0). Einmal pro Umgebung.
set -euo pipefail
cd "$(dirname "$0")"
bash stimme_einrichten.sh
Z=.stimmen; O=$Z/ohren
[ -f $O/fertig ] && { echo "Spracherkennung ist schon eingerichtet."; exit 0; }
mkdir -p $O
B=https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models
[ -f $Z/ohren.tar.bz2 ] || curl -fsSL --retry 3 -o $Z/ohren.tar.bz2 $B/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.tar.bz2
[ -f $O/vad.onnx ] || curl -fsSL --retry 3 -o $O/vad.onnx $B/silero_vad.onnx
sha256sum -c - <<S
a2bc508667e1016024d4a335627c1f3d866a0b9e70a2279fed299b18e756e3d1  $Z/ohren.tar.bz2
9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6  $O/vad.onnx
S
tar xjf $Z/ohren.tar.bz2 -C $O --strip-components=1
rm $Z/ohren.tar.bz2
$Z/venv/bin/pip -q install --disable-pip-version-check sherpa-onnx==2.0.4 numpy
touch $O/fertig
echo "Spracherkennung eingerichtet."
