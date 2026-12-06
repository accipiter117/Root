from PIL import Image
import numpy as np, json, base64, io
from scipy import ndimage
im=np.asarray(Image.open('src.png').convert('RGB')).astype(int)
r,g,b=im[...,0],im[...,1],im[...,2]
# magenta: high r and b, low g
mag=(r>170)&(b>170)&(g<120)&(abs(r-b)<70)
fg=~mag
fg=ndimage.binary_opening(fg,iterations=2)
lab,n=ndimage.label(fg)
objs=ndimage.find_objects(lab)
sizes=ndimage.sum(fg,lab,range(1,n+1))
keep=[i for i in np.argsort(-sizes)[:3]]
keep.sort(key=lambda i: objs[i].start if False else objs[i][1].start)
out={}
for name,i in zip(['point','open','fist'],keep):
    sl=objs[i]
    m=(lab[sl]==i+1)
    m=ndimage.binary_fill_holes(m)
    rgb=im[sl]
    rgba=np.dstack([rgb,(m*255)]).astype(np.uint8)
    Image.fromarray(rgba,'RGBA').save(f'{name}_full.png')
    print(name,sl,m.shape)
