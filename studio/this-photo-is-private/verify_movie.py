"""Measure the delivered file without claiming listening or taste approval."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parent

def pcm(path):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a:0',
        '-ac','1','-ar','16000','-f','f32le','-'])
    return np.frombuffer(raw,dtype='<f4').astype(np.float64)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--movie',type=Path,default=ROOT/'this-photo-is-private.mp4')
    ap.add_argument('--reference',type=Path,default=ROOT/'audio/mix.wav')
    args=ap.parse_args()
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
        '-show_streams','-show_format','-of','json',str(args.movie)]))
    video=next(s for s in probe['streams'] if s['codec_type']=='video')
    sound=next(s for s in probe['streams'] if s['codec_type']=='audio')
    md5=subprocess.check_output(['ffmpeg','-v','error','-i',str(args.movie),
        '-map','0:v:0','-f','framemd5','-'],text=True)
    hashes=[line.rsplit(',',1)[-1].strip() for line in md5.splitlines() if not line.startswith('#') and line.strip()]
    ref,decoded=pcm(args.reference),pcm(args.movie)
    n=min(len(ref),len(decoded));ref=ref[:n];decoded=decoded[:n]
    length=1<<(2*n-1).bit_length()
    corr=np.fft.irfft(np.fft.rfft(decoded,length)*np.conj(np.fft.rfft(ref,length)),length)
    lags=np.arange(-1600,1601)
    lag=int(lags[np.argmax(corr[lags%length])])
    similarity=float(np.dot(ref,decoded)/np.sqrt(np.dot(ref,ref)*np.dot(decoded,decoded)))
    lm=subprocess.run(['ffmpeg','-hide_banner','-i',str(args.movie),'-af',
        'loudnorm=I=-16:TP=-1:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
    text=lm.stderr
    loudness=json.loads(text[text.rfind('{'):text.rfind('}')+1])
    checks={
        '960x1280':(video['width'],video['height'])==(960,1280),
        '24fps':video['r_frame_rate']=='24/1',
        '360_decoded_frames':len(hashes)==360,
        '15_second_video':abs(float(video['duration'])-15)<.001,
        '15_second_audio':abs(float(sound['duration'])-15)<.025,
        'all_frames_distinct':len(set(hashes))==360,
        'decoded_audio_offset_under_1ms':abs(lag)/16000<.001,
        'audio_correlation_over_0_98':similarity>.98,
        'true_peak_below_minus_1_dbtp':float(loudness['input_tp'])<-1,
    }
    report={
        'status':'technical_checks_passed' if all(checks.values()) else 'needs_review',
        'movie_sha256':hashlib.file_digest(args.movie.open('rb'),'sha256').hexdigest(),
        'bytes':args.movie.stat().st_size,
        'checks':checks,
        'video':{k:video.get(k) for k in ['codec_name','width','height','r_frame_rate','duration','nb_read_frames','pix_fmt','start_time']},
        'audio':{k:sound.get(k) for k in ['codec_name','sample_rate','channels','duration','start_time']},
        'decoded_audio_lag_samples_at_16k':lag,
        'decoded_audio_correlation':similarity,
        'integrated_lufs':float(loudness['input_i']),
        'true_peak_dbtp':float(loudness['input_tp']),
        'listening_review':'not_performed',
        'real_time_audiovisual_playback':'not_performed',
        'user_acceptance':'pending',
        'scope':'Container, complete decode, frame uniqueness, audio alignment and signal measurements. Perceptual quality is a separate judgment.',
    }
    out=ROOT/'verification.json'
    out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if not all(checks.values()):
        raise SystemExit(1)

if __name__=='__main__':main()
