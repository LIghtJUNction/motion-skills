#!/usr/bin/env python3
"""Render and assemble native Cycles frames with a matching resume contract.

Example:
  python3 studio/coiled-light/render.py --output dist/coiled-light --device OPTIX
"""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

HERE=Path(__file__).resolve().parent
# Blender JPEGs decode as full-range YCbCr with the BT.601 matrix. Convert
# the pixel values before declaring limited-range BT.709 in the video header.
JPEG_TO_BT709=('scale=in_range=full:out_range=limited:'
               'in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,'
               'setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')

def build_contract(plan, *, blender_version, samples=48, device='OPTIX', scene_path=HERE/'scene.py'):
    """Describe the exact picture inputs; typography and audio do not alter frames."""
    video={key:plan['video'][key] for key in ('width','height','fps','duration')}
    if video['height']!=round(video['width']*9/16):
        raise ValueError('The authored scene requires a 16:9 picture')
    picture_plan={
        'video':video,
        'shots':[{key:shot[key] for key in ('start','end')} for shot in plan['shots']],
        'events':sorted(({'id':event['id'],'at':event['at']} for event in plan['events']),key=lambda event:event['id']),
    }
    def digest(value):
        return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
    contract={
        'schema_version':1,
        'renderer':{'application':'Blender','version':str(blender_version).removeprefix('Blender ').strip(),
                    'engine':'CYCLES','device':device,'samples':samples},
        'output':{**video,'frames':round(video['duration']*video['fps']),'format':'JPEG'},
        'scene_sha256':hashlib.sha256(Path(scene_path).read_bytes()).hexdigest(),
        'picture_plan_sha256':digest(picture_plan),
    }
    contract['fingerprint']=digest(contract)
    return contract

def _jpeg_dimensions(path):
    """Check the container boundaries and SOF header; FFmpeg decodes the pixels."""
    try:
        with path.open('rb') as stream:
            if stream.read(2)!=b'\xff\xd8':
                raise ValueError('missing JPEG start marker')
            stream.seek(-2,2)
            end=stream.tell()
            if stream.read(2)!=b'\xff\xd9':
                raise ValueError('missing JPEG end marker; frame may be truncated')
            stream.seek(2)
            while stream.tell()<end:
                if stream.read(1)!=b'\xff':
                    raise ValueError('invalid JPEG header marker')
                marker=stream.read(1)
                while marker==b'\xff':
                    marker=stream.read(1)
                if not marker or marker in (b'\x00',b'\xd8',b'\xd9',b'\xda'):
                    raise ValueError('JPEG dimensions are missing')
                if marker[0] in {*range(0xd0,0xd8),0x01}:
                    continue
                length_bytes=stream.read(2)
                if len(length_bytes)!=2:
                    raise ValueError('truncated JPEG segment length')
                length=int.from_bytes(length_bytes,'big')
                if length<2 or stream.tell()+length-2>end:
                    raise ValueError('truncated JPEG header segment')
                if marker[0] in {0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf}:
                    header=stream.read(length-2)
                    if len(header)<6:
                        raise ValueError('invalid JPEG dimensions segment')
                    return int.from_bytes(header[3:5],'big'),int.from_bytes(header[1:3],'big')
                stream.seek(length-2,1)
            raise ValueError('JPEG dimensions are missing')
    except (OSError,ValueError) as error:
        raise RuntimeError(f'Invalid rendered frame {path}: {error}') from error

def validate_frames(frames, contract, *, complete=True):
    """Validate expected JPEG paths, dimensions and boundaries without a media library.

    Set complete=False before resuming a partial render. Pixel decoding is done
    by the encoding command with FFmpeg -xerror and -err_detect explode.
    """
    frames=Path(frames)
    output=contract['output']
    total=output['frames']
    expected=(output['width'],output['height'])
    for path in frames.glob('*.jpg'):
        if not re.fullmatch(r'\d{5}\.jpg',path.name) or not 1<=int(path.stem)<=total:
            raise RuntimeError(f'Unexpected rendered frame {path}; expected 00001.jpg through {total:05d}.jpg')
    present=0
    for number in range(1,total+1):
        path=frames/f'{number:05d}.jpg'
        if not path.exists():
            if complete:
                raise RuntimeError(f'Missing rendered frame {path}')
            continue
        dimensions=_jpeg_dimensions(path)
        if dimensions!=expected:
            raise RuntimeError(f'Wrong dimensions in {path}: {dimensions[0]}x{dimensions[1]}, expected {expected[0]}x{expected[1]}')
        present+=1
    return {'frames':present,'width':expected[0],'height':expected[1]}

def _raise_encoding_error(frames, total, result, picture):
    # Only investigate individual images after a real sequence decode failed.
    if re.search(r'mjpeg|image2|decod|invalid data|corrupt|error.*(?:input|packet)',result.stderr,re.IGNORECASE):
        for number in range(1,total+1):
            path=frames/f'{number:05d}.jpg'
            decoded=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-xerror',
                                    '-err_detect','explode','-i',str(path),'-frames:v','1',
                                    '-f','null','-'],capture_output=True,text=True)
            if decoded.returncode:
                raise RuntimeError(f'Cannot decode rendered frame {path}:\n{decoded.stderr[-4000:]}')
    raise RuntimeError(f'Encoding failed for {picture}:\n{result.stderr[-8000:]}')

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--output',required=True)
    p.add_argument('--device',choices=['CPU','CUDA','OPTIX'],default='OPTIX')
    p.add_argument('--samples',type=int,default=48)
    p.add_argument('--blender',default='blender')
    args=p.parse_args()
    plan=json.loads((HERE/'plan.json').read_text())
    output=Path(args.output).resolve()
    frames=output/'final-frames'
    frames.mkdir(parents=True,exist_ok=True)
    version=subprocess.run([args.blender,'--version'],check=True,capture_output=True,text=True)
    version_match=re.search(r'^Blender (\S+)',version.stdout,re.MULTILINE)
    if not version_match:
        raise RuntimeError(f'Could not read the Blender version from {args.blender}')
    contract=build_contract(plan,blender_version=version_match.group(1),samples=args.samples,device=args.device)
    contract_path=frames/'render-contract.json'
    if contract_path.exists():
        previous=json.loads(contract_path.read_text())
        if previous!=contract:
            raise RuntimeError(f'Render contract mismatch in {contract_path}; resume with the original scene and settings or use an empty output directory')
    else:
        if any(frames.glob('*.jpg')):
            raise RuntimeError(f'Existing frames in {frames} have no render contract; their scene and settings must be verified before reuse')
        temporary=contract_path.with_suffix('.json.tmp')
        temporary.write_text(json.dumps(contract,indent=2)+'\n')
        temporary.replace(contract_path)
    validate_frames(frames,contract,complete=False)
    total=contract['output']['frames']
    subprocess.run([args.blender,'-b','-t','8','-P',str(HERE/'scene.py'),'--',
                    '--output',str(frames),'--frames',f'1:{total}',
                    '--width',str(plan['video']['width']),'--samples',str(args.samples),
                    '--format','JPEG','--device',args.device,
                    '--save-blend',str(output/'coiled-light.blend')],check=True)
    if build_contract(json.loads((HERE/'plan.json').read_text()),blender_version=version_match.group(1),
                      samples=args.samples,device=args.device)!=contract:
        raise RuntimeError(f'Picture inputs changed while rendering {frames}; verify them before encoding')
    validate_frames(frames,contract)
    picture=output/'coiled-light-picture.mp4'
    encoded=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-xerror','-y',
                    '-framerate',str(plan['video']['fps']),'-start_number','1',
                    '-err_detect','explode',
                    '-i',str(frames/'%05d.jpg'),'-frames:v',str(total),
                    '-vf',JPEG_TO_BT709,
                    '-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p',
                    '-color_range','tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
                    '-movflags','+faststart',str(picture)],capture_output=True,text=True)
    if encoded.returncode:
        _raise_encoding_error(frames,total,encoded,picture)
    print(json.dumps({'picture':str(picture),'frames':total,'bytes':picture.stat().st_size}))

if __name__=='__main__':main()
