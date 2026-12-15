from PIL import Image
import numpy as np, scipy.ndimage as nd
names={'se':[f'shield_{n}' for n in (5,4,3,2,1)]+[f'empower_{n}' for n in (5,4,3,2,1)],
 'wp':[f'sword_{n}' for n in (5,4,3,2,1)]+[f'bow_{n}' for n in (5,4,3,2,1)]+[f'hammer_{n}' for n in (5,4,3,2,1)]+['steal'],
 'wf':[f'water_{n}' for n in (5,4,3,2,1)]+[f'fire_{n}' for n in (5,4,3,2,1)]}
out='/home/claude/dntladiandice/art/dice/sgex/'
for f,ns in names.items():
    im=Image.open(f+'.png').convert('RGB'); a=np.asarray(im).astype(int)
    m=(np.abs(a-a[3,3]).sum(2)>60); lab,n=nd.label(m)
    boxes=[(o[1].start,o[0].start,o[1].stop,o[0].stop) for o in nd.find_objects(lab) if (o[0].stop-o[0].start)>150 and (o[1].stop-o[1].start)>150]
    boxes.sort(key=lambda b:(round(b[1]/100),b[0]))
    assert len(boxes)==len(ns),(f,len(boxes))
    for b,nm in zip(boxes,ns):
        s=max(b[2]-b[0],b[3]-b[1]); c=im.crop((b[0],b[3]-s,b[0]+s,b[3])) if (b[3]-b[1])<s else im.crop((b[0],b[1],b[0]+s,b[1]+s))
        c.save(f'raw/{nm}.png')
        c.resize((96,96),Image.LANCZOS).quantize(16,method=Image.MEDIANCUT).save(out+nm+'.png',optimize=True)
print('ok')
