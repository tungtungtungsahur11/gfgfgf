#!/usr/bin/env bash
# Holt die lokale deutsche Stimme "Thorsten" (CC0) nach buero/.stimmen. Einmal pro Umgebung.
set -euo pipefail
cd "$(dirname "$0")"
Z=.stimmen; M=$Z/thorsten
[ -f $M/fertig ] && { echo "Stimme ist schon eingerichtet."; exit 0; }
mkdir -p $M
curl -fsSL --retry 3 -o $Z/thorsten.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-de_DE-thorsten-high.tar.bz2
echo "dd4ed1b0d42c30a1a4862fc2b243e8044d52b8889c9ff3d1e99e92028888bc4a  $Z/thorsten.tar.bz2" | sha256sum -c -
tar xjf $Z/thorsten.tar.bz2 -C $M --strip-components=1
rm $Z/thorsten.tar.bz2
python3 -m venv $Z/venv
$Z/venv/bin/pip -q install --disable-pip-version-check piper-tts==1.9.2
touch $M/fertig
echo "Stimme eingerichtet."
