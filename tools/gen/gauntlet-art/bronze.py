from PIL import Image
import numpy as np, colorsys
for n in ['point','open','fist']:
    a=np.asarray(Image.open(f'{n}_full.png')).astype(float)
    rgb=a[...,:3]/255; r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    mx=rgb.max(-1); mn=rgb.min(-1); sat=(mx-mn)/np.maximum(mx,1e-3); L=rgb.mean(-1)
    steel=sat<0.22
    gold=(sat>=0.22)&(r>0.55)&(b<r*0.8)&(L>0.42)
    leather=(sat>=0.22)&~gold
    out=rgb.copy()
    # bronze ramp
    lo=np.array([0.16,0.08,0.03]); mid=np.array([0.70,0.43,0.18]); hi=np.array([1.0,0.90,0.62])
    t=L[...,None]
    br=np.where(t<0.5, lo+(mid-lo)*(t/0.5), mid+(hi-mid)*((t-0.5)/0.5))
    out[steel]=br[steel]
    # leather to green cloth
    gl=np.array([0.12,0.30,0.16]); 
    out[leather]=(gl*(0.5+L[...,None]*1.6))[leather]
    out[gold]=np.clip(rgb[gold]*np.array([1.05,1.02,0.85]),0,1)
    o=np.dstack([np.clip(out,0,1)*255,a[...,3:]]).astype(np.uint8)
    Image.fromarray(o,'RGBA').save(f'r{n}_full.png')
