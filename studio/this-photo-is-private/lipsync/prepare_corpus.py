#!/usr/bin/env python3
"""Prepare actual takes for MFA without language-tokenizer ambiguity.

Provider word text supplies the token sequence, never timing constraints. Tokens
are mapped to ASCII IDs and to Mandarin IPA pronunciations from the official
dictionary. This keeps segmentation fixed without an extra Chinese tokenizer.
"""
import argparse
import json
import re
import shutil
from pathlib import Path

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--manifest',type=Path,required=True)
    p.add_argument('--audio-dir',type=Path,required=True)
    p.add_argument('--dictionary',type=Path,required=True)
    p.add_argument('--output-dir',type=Path,required=True)
    p.add_argument('--pronunciations',type=Path)
    args=p.parse_args()
    manifest=json.loads(args.manifest.read_text())
    overrides=json.loads(args.pronunciations.read_text()) if args.pronunciations else {}
    dictionary={}
    for row in args.dictionary.read_text().splitlines():
        columns=row.split()
        if len(columns)<2:continue
        word=columns.pop(0);numbers=[]
        while columns:
            try:numbers.append(float(columns[0]));columns.pop(0)
            except ValueError:break
        if not columns:continue
        probability=numbers[0] if numbers else 1
        dictionary.setdefault(word,[]).append((probability,' '.join(columns)))
    records=[];lexicon={};counter=0
    args.output_dir.mkdir(parents=True,exist_ok=True)
    for line in manifest['lines']:
        text_words=[re.sub(r'[^\w\u3400-\u9fff]','',x['text']) for x in line['word_boundaries']]
        words=[]
        for word in text_words:
            if not word:continue
            if word in overrides or word in dictionary:words.append(word)
            elif all(c in overrides or c in dictionary for c in word):words.extend(word)
            else:raise ValueError(f'Pronunciation needed for {word!r}; provide an explicit context-appropriate entry.')
        tokens=[]
        for word in words:
            if word not in lexicon:
                # alphabet-only token IDs prevent numeric normalization
                n=counter;letters=''
                while True:
                    letters=chr(97+n%26)+letters;n=n//26-1
                    if n<0:break
                token='word'+letters;counter+=1
                if word in overrides:
                    phones=overrides[word]['phones'];source=overrides[word]['source']
                else:
                    phones=max(dictionary[word],key=lambda x:x[0])[1];source='official Mandarin dictionary, highest probability pronunciation'
                lexicon[word]={'token':token,'phones':phones,'source':source}
            tokens.append(lexicon[word]['token'])
        folder=args.output_dir/'corpus'/str(line.get('speaker','speaker'))
        folder.mkdir(parents=True,exist_ok=True)
        source=args.audio_dir/line['file'];dest=folder/(line['id']+'.wav')
        shutil.copyfile(source,dest)
        (folder/(line['id']+'.lab')).write_text(' '.join(tokens)+'\n')
        records.append({'id':line['id'],'text':line['text'],'words':words,'tokens':tokens,'audio_source':str(source),'timing_source':'not supplied to aligner; actual WAV and transcript only'})
    (args.output_dir/'pronunciation.dict').write_text('\n'.join(f"{v['token']}\t{v['phones']}" for v in lexicon.values())+'\n')
    (args.output_dir/'corpus-record.json').write_text(json.dumps({'lines':records,'lexicon':lexicon},ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'corpus':str(args.output_dir/'corpus'),'clips':len(records),'words':len(lexicon)}))

if __name__=='__main__':main()
