#!/usr/bin/env python3
"""Reproduce the measured Mandarin mouth timeline with MFA installed."""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parent

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--manifest',type=Path,default=ROOT.parent/'audio/dialogue-manifest.json')
    parser.add_argument('--audio-dir',type=Path,default=ROOT.parent/'audio')
    parser.add_argument('--mfa',default=shutil.which('mfa') or str(ROOT/'runtime/mfa/bin/mfa'))
    args=parser.parse_args()
    executable=Path(args.mfa).resolve()
    if not executable.is_file():
        raise SystemExit('Install Montreal Forced Aligner 3.3.8 from conda-forge or pass --mfa /path/to/mfa.')
    dictionary=ROOT/'models/mandarin_china_mfa.dict'
    acoustic=ROOT/'models/mandarin_mfa.zip'
    if not dictionary.is_file() or not acoustic.is_file():
        raise SystemExit('Missing official MFA models. Run python3 download_models.py first.')
    subprocess.run([sys.executable,str(ROOT/'prepare_corpus.py'),'--manifest',str(args.manifest),
                    '--audio-dir',str(args.audio_dir),'--dictionary',str(dictionary),
                    '--pronunciations',str(ROOT/'pronunciation-overrides.json'),
                    '--output-dir',str(ROOT/'work')],check=True)
    env=dict(os.environ)
    env['PATH']=str(executable.parent)+os.pathsep+env.get('PATH','')
    env['MFA_ROOT_DIR']=str(ROOT/'runtime/mfa-data')
    for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):env[key]='2'
    command=[str(executable),'align',str(ROOT/'work/corpus'),str(ROOT/'work/pronunciation.dict'),
             str(acoustic),str(ROOT/'aligned'),'--num_jobs','2','--no_tokenization',
             '--clean','--overwrite','--output_format','long_textgrid']
    subprocess.run(command,check=True,env=env)
    subprocess.run([sys.executable,str(ROOT/'make_visemes.py'),'--alignment-dir',str(ROOT/'aligned'),
                    '--manifest',str(args.manifest),'--corpus-record',str(ROOT/'work/corpus-record.json'),
                    '--output',str(ROOT/'visemes.json')],check=True)

if __name__=='__main__':main()
