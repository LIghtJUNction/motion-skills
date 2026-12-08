"""Bake the licensed Space Grotesk wordmark into portable vector commands."""
import json, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import RecordingPen, DecomposingRecordingPen
from fontTools.pens.qu2cuPen import Qu2CuPen
root=Path(__file__).resolve().parent
font=instantiateVariableFont(TTFont(Path(sys.argv[1]) if len(sys.argv)>1 else root/'SpaceGrotesk.ttf'),{'wght':600},inplace=False)
glyphs=font.getGlyphSet();cmap=font.getBestCmap();x=0;commands=[]
for ch in 'motion skills':
 name=cmap[ord(ch)];decomposed=DecomposingRecordingPen(glyphs);glyphs[name].draw(decomposed);pen=RecordingPen();decomposed.replay(Qu2CuPen(pen,max_err=.5,all_cubic=True))
 for op,pts in pen.value:
  if op in ('closePath','endPath'):commands.append(['Z']);continue
  mapped={'moveTo':'M','lineTo':'L','curveTo':'C'}[op]
  commands.append([mapped,*[round(v,4) for px,py in pts for v in (px+x,py)]])
 x+=font['hmtx'].metrics[name][0]
data={'text':'motion skills','advance':x,'unitsPerEm':font['head'].unitsPerEm,'source':'Space Grotesk, Florian Karsten; weight 600; SIL Open Font License 1.1. See SpaceGrotesk-OFL.txt.','commands':commands}
(root/'wordmark.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print(len(commands),'vector commands',x,'units advance')
