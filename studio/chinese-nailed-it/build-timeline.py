from pathlib import Path
import json
root=Path(__file__).resolve().parent
manifest=json.loads((root/'audio/dialogue-manifest.json').read_text())
timing=json.loads((root/'timing.json').read_text())
starts=[line['start'] for line in timing['lines']]
phrases={
'01':[(0,.70,'中文？'),(.83,2.090771,'我已经拿捏了。')],
'02':[(0,.75,'好呀。'),(.94,2.122271,'那跟我读。')],
'03':[(0,.96,'四是四，'),(1.00,2.043396,'十是十。')],
'04':[(0,.76,'四是四，'),(.82,1.89,'十是十。'),(2.05,2.792438,'就这？')],
'05':[(0,1.14,'十四是十四，'),(1.14,2.57,'四十是四十。'),(2.57,4.03,'四十四只石狮子，'),(4.03,5.691,'吃了四十四颗涩柿子。')],
'06':[(0,1.02,'十四……'),(1.02,1.91,'四十……'),(1.91,3.037,'狮子吃柿子？')],
'07':[(0,1.704,'等一下，我舌头打结了！')],
'08':[(0,1.775,'那你先当个表情包吧。')],
'09':[(0,.788,'这个我会！')],
'10':[(0,.526188,'啊？')],
'11':[(0,.715125,'满分。')]
}
lines=[]
subtitles=[]
for line,start in zip(manifest['lines'],starts):
 x=dict(line);x['start']=start;x['end']=round(start+x['duration'],6)
 lines.append(x)
 for a,b,txt in phrases[x['id']]:subtitles.append(dict(start=start+a,end=start+min(b,x['duration'])+.08,text=txt,speaker=x['speaker']))
plan={
 'title':'中文？拿捏！','duration':timing['duration'],'fps':timing['fps'],'width':timing['video_size'][0],'height':timing['video_size'][1],
 'audio':{'events':timing['events'],'music_silence':timing['music_silence']},
 'palette':{'ink':'#583f4c','paper':'#fff6e9','purple':'#b8a2d8','pink':'#f3a7b4','mint':'#8ebead','orange':'#e69d63'},
 'characters':{'A':{'name':'糯糯','identity':'original cream rabbit, lavender overalls, pink inner ears','role':'confident learner','voice':'zh-CN-XiaoyiNeural'},'B':{'name':'橘子','identity':'original orange fox, cream muzzle, mint scarf','role':'gentle mischievous teacher','voice':'zh-CN-XiaoxiaoNeural'}},
 'lines':lines,'captions':subtitles,
 'events':[
 {'id':'confidence','time':1.88815,'action':'Bunny thumb-up gesture; 拿捏 brush lettering lands'},
 {'id':'easy-four','time':5.65,'action':'A four tile enters with the first 四'},
 {'id':'easy-ten','time':6.704,'action':'A ten tile enters on 十'},
 {'id':'challenge','time':11.45,'action':'Fox leans forward and starts the fast challenge'},
 {'id':'lion','time':14.773,'action':'Illustrated lion enters at provider word 石狮子'},
 {'id':'persimmon','time':16.584,'action':'Persimmons join the orbit at provider word 柿子'},
 {'id':'mental-knot','time':21.33,'action':'Bunny reacts to a playful ribbon knot'},
 {'id':'reaction-pause','time':23.1,'action':'Hold a silent deadpan reaction'},
 {'id':'meme','time':27.85,'action':'Bunny performs a huge 啊 expression'},
 {'id':'perfect-score','time':29.25,'action':'Fox awards the 可爱满分 stamp'}],
 'review':{'word_times':'provider word boundaries corrected for actual PCM trim','mouth':'amplitude-driven cartoon mouth, not phoneme alignment','creative_review':'pending rendered review','listening':'not_performed'},
 'source_reference':'A privately supplied dialogue reference was inspected. Its video, avatar artwork and audio are not redistributed.'}
(root/'timeline.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
def timecode(t,sep=','):
 n=round(t*1000);h=n//3600000;m=n//60000%60;s=n//1000%60;ms=n%1000
 return f'{h:02}:{m:02}:{s:02}{sep}{ms:03}'
(root/'captions.srt').write_text('\n\n'.join(f'{i+1}\n{timecode(c["start"])} --> {timecode(c["end"])}\n{c["text"]}' for i,c in enumerate(subtitles))+'\n')
print(json.dumps({'duration':plan['duration'],'utterances':len(lines),'caption_segments':len(subtitles),'source_speech_duration':sum(x['duration'] for x in lines)},ensure_ascii=False))
