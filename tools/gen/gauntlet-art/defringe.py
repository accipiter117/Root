from PIL import Image
import numpy as np
for p in ['','r']:
  for n in ['point','open','fist']:
    a=np.asarray(Image.open(f'{p}{n}_full.png')).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    m=(r-g>35)&(b-g>35)
    L=((r+g+b)//3)
    a[m,0]=a[m,1]=a[m,2]=L[m]
    Image.fromarray(a.astype(np.uint8),'RGBA').save(f'{p}{n}_full.png')
