from PIL import Image
import numpy as np, sys
from scipy import ndimage
H=int(sys.argv[1]) if len(sys.argv)>1 else 32
def shrink(name,h,pre=''):
    im=Image.open(f'{pre}{name}_full.png')
    W,Hs=im.size
    # scale by common factor based on tallest (open ~ 540)
    k=h/550.0
    w2,h2=max(1,round(W*k)),max(1,round(Hs*k))
    a=np.asarray(im).astype(float)
    # premultiply for box filter
    al=a[...,3:]/255
    pm=np.dstack([a[...,:3]*al,a[...,3:]])
    s=np.asarray(Image.fromarray(pm.astype(np.uint8),'RGBA').resize((w2,h2),Image.BOX)).astype(float)
    al2=s[...,3:]/255
    rgb=np.where(al2>0.01,s[...,:3]/np.maximum(al2,1e-3),0)
    A=(al2[...,0]>0.45)
    rgb=np.clip(rgb,0,255)
    # darken edge pixels into a crisp outline
    inner=ndimage.binary_erosion(A)
    edge=A&~inner
    rgb[edge]=np.minimum(rgb[edge],40)*0.6+np.array([12,10,12])
    # pad 1px for shadow
    out=np.zeros((h2+2,w2+2,4),np.uint8)
    out[1:-1,1:-1,:3]=rgb.astype(np.uint8); out[1:-1,1:-1,3]=A*255
    # drop shadow down-right
    sh=np.zeros(out.shape[:2],bool); sh[2:,2:]=out[:-2,:-2,3]>0
    sh&=out[...,3]==0
    out[sh]=[0,0,0,90]
    return Image.fromarray(out,'RGBA')
for n in ['point','open','fist']:
    for h,t in [(H,'a'),(2*H,'b')]:
        im=shrink(n,h); im.save(f'w_{n}_{t}.png'); print(n,t,im.size)
from PIL import ImageFilter
for pre,t0 in [('','w'),('r','r')]:
    for n in ['point','open','fist']:
        b=shrink(n,64,pre); b.save(f'{t0}_{n}_b.png')
        a=shrink(n,32,pre)
        rgb=a.convert('RGB').filter(ImageFilter.UnsharpMask(1,80,0)); a2=Image.merge('RGBA',(*rgb.split(),a.split()[3])); a2.save(f'{t0}_{n}_a.png')
        print(t0,n,a2.size,b.size)
