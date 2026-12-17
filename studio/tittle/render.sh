#!/usr/bin/env bash
set -eu -o pipefail
if [[ $# != 2 ]]; then
    echo 'Usage: bash render.sh NEW_OUTPUT_DIRECTORY GENERALUSER_GS_SF2' >&2
    exit 2
fi
src=$(cd "$(dirname "$0")" && pwd)
bank=$(realpath "$2")
flags=$(pkg-config --cflags --libs cairo)
read -r -a cairo_flags <<< "$flags"
test -f "$bank"
python3 -c 'import scipy, numpy, video_shell'
mkdir "$1"
cd "$1"
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-5}"
python3 "$src/music.py" "$bank"

# Lossless component takes with handles for the cut. No audio or edit until video-shell.
HEIGHT=960
take(){
    local scene=$1 start=$2 end=$3 output=$4
    "./$scene" "$HEIGHT" "$start" "$end" |
        ffmpeg -nostdin -loglevel error -n -f rawvideo -pix_fmt rgb24 -r 24 \
          -s "$((2*HEIGHT))x$HEIGHT" -i pipe:0 -an -c:v libx264rgb -crf 0 \
          -preset ultrafast -threads 4 -pix_fmt rgb24 "$output.mkv"
}
build(){
    g++ -std=c++17 -O3 -fopenmp "$src/$1.cpp" -o "$1" "${cairo_flags[@]}"
}
build press
take press 0 66 type
take press 55 141 paper
take press 128 221 dusk
take press 206 305 eye
build filament
take filament 290 482 fiber
python3 -m video_shell --size 1920x960 --fps 24 --ram-mib 512 --temp-dir "$PWD" \
    --crf 22 --history 0 "$src/edit.vsh"
if [[ -f "$src/../../skills/video-gif-preview/scripts/video-gif-preview.py" ]]; then
    python3 "$src/../../skills/video-gif-preview/scripts/video-gif-preview.py" convert Motion-Skills.mp4 \
        --output Motion-Skills.gif --start 0 --duration 20 --width 576 --fps 12 --palette global \
        --colors 88 --dither none --loop infinite --background fff3db --max-bytes 10000000
fi
