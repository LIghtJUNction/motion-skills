#!/usr/bin/env bash
set -euo pipefail
g++ -std=c++20 -fopenmp -Ofast -march=native -funroll-loops machine.cpp -o machine
./machine 1920 0 480 1 | ffmpeg -v error -f rawvideo -pixel_format rgb24 -s 1920x1080 -r 30 -i - -an -filter_threads 1 -sws_flags bicubic+accurate_rnd -vf 'scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -preset veryfast -crf 14 -threads 1 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -y machine.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,pix_fmt,nb_frames,duration -of json machine.mp4
