"""Inspect the encoded film; measurements do not replace perceptual playback."""
from pathlib import Path
import subprocess, json, hashlib
import numpy as np
from PIL import Image,ImageDraw

root=Path(__file__).resolve().parent
file=root/'dist/zijian-1080p60.mp4'
plan=json.loads((root/'plan.json').read_text())
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(file)]))
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-an','-vf','scale=320:180','-pix_fmt','rgb24','-f','rawvideo','-'])
frames=np.frombuffer(raw,dtype=np.uint8).reshape(-1,180,320,3)
assert len(frames)==1200, f'Frame count {len(frames)}'
spatial=np.std(frames.mean(axis=-1),axis=(1,2))
hold=frames[1056:].astype(np.float32)
hold_change=np.sqrt(np.mean(np.diff(hold,axis=0)**2,axis=(1,2,3)))
assert spatial.min()>8, f'Unexpected empty/flat frame: {spatial.min()}'
assert hold_change.max()<1.5, f'Unexpected final-hold motion: {hold_change.max()}'
times=[0,1.2,3.5,5.5,6.7,7.9,9.5,10.6,11.45,12.2,12.85,13.3,13.75,14.1,14.4,14.65,14.95,15.3,15.9,16.9,17.6,19.983333]
sheet=Image.new('RGB',(1280,204*6),'#353535');d=ImageDraw.Draw(sheet)
for i,t in enumerate(times):
 x=i%4*320;y=i//4*204;sheet.paste(Image.fromarray(frames[round(t*60)]),(x,y));d.text((x+8,y+183),f'{t:.3f}s encoded',fill='white')
sheet.save(root/'dist/encoded-contact.jpg',quality=82)
cuts=[round(s['start']*60) for s in plan['shots'][1:]]
cut_sheet=Image.new('RGB',(1280,204*10),'#353535');d=ImageDraw.Draw(cut_sheet)
for i,n in enumerate(cuts):
 for j,k in enumerate((n-1,n)):
  idx=i*2+j;x=idx%4*320;y=idx//4*204;cut_sheet.paste(Image.fromarray(frames[k]),(x,y));d.text((x+8,y+183),f'f{k} / {k/60:.4f}s',fill='white')
cut_sheet.save(root/'dist/cuts-contact.jpg',quality=80)
report={
 'title':'字间','duration':20,'width':1920,'height':1080,'fps':60,'decoded_frames':len(frames),
 'bytes':file.stat().st_size,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),
 'minimum_spatial_std':float(spatial.min()),'maximum_final_hold_frame_rms':float(hold_change.max()),
 'final_readable_hold_seconds':2.4,'cut_frames':cuts,
 'video_stream':{k:meta['streams'][0].get(k) for k in ['codec_name','pix_fmt','color_range','color_space','avg_frame_rate']},
 'audio_stream':{k:meta['streams'][1].get(k) for k in ['codec_name','sample_rate','channels','duration']},
 'checks':{'full_decode':'passed','frame_count':'passed','unexpected_flat_frames':'none','final_hold':'passed','static_frames':'contact sheets produced for visual inspection','full_speed_perceptual_playback':'not performed','listening':'not performed'},
 'renderer':json.loads((root/'dist/backend.json').read_text())
}
(root/'dist/inspection.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(report,ensure_ascii=False,indent=2))
