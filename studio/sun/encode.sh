#!/usr/bin/env bash
set -eu
python cue.py
ffmpeg -hide_banner -loglevel warning -y -filter_complex_threads 3 \
 -threads 2 -i head.mp4 -threads 2 -i machine.mp4 -threads 2 -i world.mp4 -threads 2 -i craft.mp4 -threads 2 -i silk.mp4 -threads 2 -i end.mp4 \
 -i sun.wav -i Motion-Skills-Sun.zh-CN.srt -f ffmetadata -i chapters.txt \
 -filter_complex '
[1:v]split=2[ma][last];
[last]trim=start_frame=479,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=6,setpts=N/(30*TB)[mend];
[2:v]scale=in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,split=2[wi][wo];
[wi]trim=end_frame=7,setpts=PTS-STARTPTS[ws];
[wo]trim=start_frame=7,setpts=PTS-STARTPTS[wr];
[mend][ws]blend=all_expr=lerp(A\,B\,N/8):shortest=1[seam];
[3:v]scale=in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[bird];
[0:v][ma][seam][wr][bird][4:v][5:v]concat=n=7:v=1:a=0,setsar=1,settb=1/30,setpts=N,format=yuv420p[v]' \
 -map '[v]' -map 6:a -map 7:s -map_metadata 8 -map_chapters 8 -metadata:s:s:0 language=zho -metadata:s:s:0 handler_name='中文 · 技法导览' -disposition:s:0 0 \
 -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:v libx264 -preset fast -threads 6 -crf 18 -maxrate 16M -bufsize 24M -g 90 -pix_fmt yuv420p -r 30 -c:a aac -b:a 256k -ar 48000 -c:s mov_text -movflags +faststart -progress master.log Motion-Skills-Sun.mp4
