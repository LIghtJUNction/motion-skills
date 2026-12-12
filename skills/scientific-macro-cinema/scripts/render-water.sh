#!/usr/bin/env bash
# Render from the installed technique, with no build products left in it.
set -euo pipefail
usage() {
    echo "Usage: bash render-water.sh silver|shoal|amber|all OUTPUT.mp4 [--proof] [--sound]" >&2
    exit 2
}
(( $# >= 2 )) || usage
case $1 in
    silver|shoal|amber) shots=("$1");;
    all) shots=(silver shoal amber);;
    *) usage;;
esac
[[ $2 == *.mp4 ]] || usage
out=$2
shift 2
width=1920 height=1080 frames=180 samples=4 sound=0
for option in "$@"; do
    case $option in
        --proof) width=640 height=360 frames=30 samples=1;;
        --sound) sound=1;;
        *) usage;;
    esac
done
if [[ -e $out || -L $out ]]; then
    echo "Choose an unused output path" >&2
    exit 1
fi

here=$(cd -- "$(dirname -- "$0")" && pwd)
tmp=$(mktemp -d -- "$(dirname -- "$out")/.water.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4} OMP_WAIT_POLICY=PASSIVE
"${CXX:-g++}" -O3 -std=c++17 -fopenmp -fno-math-errno "$here/water.cpp" -lfftw3f -o "$tmp/water"
"$tmp/water" --check

# Keep integer shot lengths and one clock for sound, shutter and encode.
fps=30
total=$((frames * ${#shots[@]}))
audio=(-an)
if (( sound )); then
    python3 "$here/water_ambience.py" "$((total / fps))" "$tmp/ambience.wav"
    audio=(-i "$tmp/ambience.wav" -c:a aac -b:a 256k)
fi

# Serialize shots. Use a bounded encoder queue on memory-constrained hosts.
for shot in "${shots[@]}"; do
    "$tmp/water" "$shot" "$width" "$height" "$fps" 0 "$frames" "$samples" || exit 1
done | ffmpeg -hide_banner -nostdin -loglevel error -stats \
    -f image2pipe -framerate "$fps" -vcodec ppm -i - "${audio[@]}" \
    -filter_threads 1 -vf 'scale=out_color_matrix=bt709,format=yuv420p' \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -c:v libx264 -threads 2 -preset fast -tune zerolatency -crf 15 \
    -movflags +faststart "$tmp/clip.mp4"
count=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$tmp/clip.mp4")
[[ $count == "$total" ]] || { echo "Incomplete render ($count of $total frames)" >&2; exit 1; }
ln -- "$tmp/clip.mp4" "$out"
