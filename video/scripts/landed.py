# Usage: python -I video/scripts/landed.py <recording folders...>  (run inside video/public/shots/game)
# Finds when the block landed in each recording: the first big change on the scene card
# (right column) after the click. Writes marks.landed into frames.json.
import json, sys
from PIL import Image, ImageChops, ImageStat
for d in sys.argv[1:]:
    p=f"{d}/frames.json"; j=json.load(open(p)); f=j['frames']
    prev=None; best=None
    for i,t in enumerate(f):
        im=Image.open(f"{d}/{i:04d}.jpg"); im=im.crop((int(im.size[0]*0.645),int(im.size[1]*0.09),int(im.size[0]*0.925),im.size[1])).resize((100,180)).convert("L")
        if prev is not None and t>800:
            diff=ImageStat.Stat(ImageChops.difference(im,prev)).mean[0]
            if diff>4 and best is None: best=(i,t,diff)
        prev=im
    j['marks']={'sent': j['marks'].get('sent',0), 'landed': best[1] if best else None}
    json.dump(j,open(p,'w'))
    print(d,best)
