#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
export OMP_NUM_THREADS=2
export OPENBLAS_NUM_THREADS=1
test -f "${SUN_FONT:-/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf}" || { echo 'Set SUN_FONT to a NimbusSans-Bold.otf file.' >&2; exit 1; }
python sol.py render
bash machine-render.sh
python world.py
g++ craft.cpp -O3 -std=c++17 -ffast-math -fPIC -shared -o craftshade.so
python craft.py render
g++ -std=c++17 -shared -fPIC -ffast-math -march=native -O3 silk.cpp -o silk.so
python last.py render
python end.py render
python sound.py
bash encode.sh
python preview.py
