# Naglfar, the Wild Hunt's ghost ship, and its portal: an original design for the Woodland Witcher campaign.
# Template 'ghostship', parts library, two models. Every animation frame is posed exactly (one key per frame).
import sys, math; sys.path.insert(0,'/home/claude/scripts/vx')
from vxlib import *

# ---------------------------------------------------------------- skeleton
BONES=[("carry",None,[0,0,0]),("ship","carry",[0,0,6]),("fore","ship",[0,0,6]),("aft","ship",[0,0,6]),
 ("mF","fore",[18,0,10]),("sF","mF",[18,0,33.5]),("mM","aft",[-4,0,8]),("sM","mM",[-4,0,42]),("sM2","mM",[-4,0,28.5]),
 ("mZ","aft",[-27,0,15]),("sZ","mZ",[-27,0,30]),("ramp","aft",[-10,-9.3,3.2]),("figR","aft",[-10,-8.5,4]),("fxLight","aft",[-10,-9.5,3]),
 ("mist","carry",[0,0,0]),("mist2","carry",[0,0,0]),("ice","carry",[0,0,0]),("wakeA","carry",[-46,0,0]),("wakeB","carry",[-46,0,0]),("fxSpray","fore",[42,0,1]),
 ("fxShards","carry",[0,0,22]),("fxSplint","carry",[0,0,8]),("still",None,[0,0,0]),
 ("fxPortal",None,[-48,0,22]),("fxSwirl","fxPortal",[-48,0,22]),("gate",None,[-200,0,0]),("gate2",None,[200,0,0])]
FXB=['fxLight','figR','fxShards','fxSplint','fxPortal','wakeA','wakeB','fxSpray']

def L(n): return n  # readability
# ---------------------------------------------------------------- hull
LEN=40.0
def W(x):
  t=x/LEN
  if abs(t)>=1: return 1.0
  return max(1.0, 9.6*(1-t*t)**(0.55 if t<0 else 0.8))
def HI(x):
  t=x/LEN
  if x<-26: return 15.0
  if x<-22: return 9.5+5.5*(-22-x)/4
  if t>0.5: return 9.5+9.0*((t-0.5)/0.5)**2
  return 9.5
def LO(x): return -2.0+3.0*abs(x/LEN)**3

def hull_shapes():
  out=[]; x=-LEN
  while x<LEN+0.01:
    w=W(x); hi=HI(x); lo=LO(x); dk=hi-1.7 if x>-26 else hi-1.2
    out+=[box('a',[x,-w,lo],[x+0.5,w,dk])]
    if abs(x)<LEN-1.5:
      out+=[box('a',[x,w-0.8,dk],[x+0.5,w,hi]),box('a',[x,-w,dk],[x+0.5,-w+0.8,hi]),box('~',[x,-w+0.8,dk-0.4],[x+0.5,w-0.8,dk])]
      out+=[box('R',[x,w-0.8,hi],[x+0.5,w,hi+0.35]),box('R',[x,-w,hi],[x+0.5,-w+0.8,hi+0.35])]   # frost rime along the rails
    x+=0.5
  # overlapping plates, like black nails or scales, row on row down each side
  for row,z in enumerate((0.8,2.9,5.0,7.1)):
    xs=-37.0+(1.5 if row%2 else 0)
    while xs<37:
      w=W(xs)
      if z<HI(xs)-0.6:
        for s in (1,-1):
          c='b' if (int(xs/3)+row)%3==0 else 'a'
          out+=[ell(c,xs,s*(w+0.25),z,1.9,0.55,1.35),ell('~',xs-0.3,s*(w+0.45),z-0.95,1.7,0.35,0.25)]
      xs+=3.0
  x=-36.0
  while x<37:
    w=W(x); z=HI(x)-2.3
    if not (-18<x<-2):
      for s in (1,-1): out+=[box('X',[x-0.8,s*(w+0.05)-0.35,z-0.4],[x+0.8,s*(w+0.05)+0.35,z+0.4]),box('x',[x-0.4,s*(w+0.1)-0.3,z-0.2],[x+0.4,s*(w+0.1)+0.3,z+0.2])]
    x+=3.0
  x=-37.0
  while x<38:
    w=W(x)
    for s in (1,-1): out+=[box('X',[x,s*(w+0.1)-0.3,1.9],[x+0.5,s*(w+0.1)+0.3,2.3])]
    x+=0.5
  return out

def spikes():
  out=[]
  x=-36.0
  while x<36:
    w=W(x); hi=HI(x)
    for s in (1,-1):
      tip=[x-2.2,s*(w+4.6),hi+5.0] if (int(x)//4)%2==0 else [x-1.4,s*(w+3.0),hi+3.2]
      out+=[rod('+',[x,s*(w-0.3),hi-0.5],tip,0.55),ell('T',*tip,0.38,0.38,0.38)]
      if abs(x)<30 and (int(x)//4)%2==1:   # short claws jutting from the lower hull
        out+=[rod('a',[x,s*(w+0.2),3.6],[x+1.2,s*(w+2.4),2.4],0.4),ell('R',x+1.2,s*(w+2.4),2.4,0.25,0.25,0.25)]
    x+=4.0
  # claw-like ribs from the bows, hooking forward
  for x0,sz in ((22,1.0),(28,0.9),(33,0.8)):
    w=W(x0)
    for s in (1,-1):
      a=[x0,s*(w-0.2),9*sz]; b=[x0+2.5,s*(w+3.4*sz),6.0*sz]; c=[x0+6.5,s*(w+2.6*sz),2.2*sz]; d=[x0+8.0,s*(w+1.2*sz),1.0]
      out+=[rod('b',a,b,0.7),rod('b',b,c,0.6),rod('a',c,d,0.45),ell('T',*d,0.3,0.3,0.3)]
  return out

def prow():
  pts=[[37,0,10],[41,0,17],[44,0,25],[45.5,0,31],[44.5,0,36],[41.5,0,38.5],[38.5,0,37.5],[37.2,0,34.6]]
  rs=[1.7,1.55,1.35,1.15,1.0,0.85,0.7,0.5]
  out=[]
  for i in range(len(pts)-1): out+=[rod('a',pts[i],pts[i+1],rs[i])]
  for i in range(1,6):   # spines down the back of the prow
    p=pts[i]; out+=[rod('+',[p[0]-0.6,0,p[2]],[p[0]-3.0,0,p[2]+1.6],0.35),ell('T',p[0]-3.0,0,p[2]+1.6,0.28,0.28,0.28)]
  out+=[ell('R',p[0],0,p[2]+rs[i]*0.8,rs[i]*0.7,rs[i]*0.6,0.35) for i,p in enumerate(pts[1:6],1)]
  out+=[ell('T',37.2,0,34.2,0.45,0.45,0.45)]
  out+=[rod('a',[30,0,13.5],[37,0,10],1.2)]
  # a pale eye of glass in the prow
  out+=[ell('x',43.6,0.9,27,0.5,0.5,0.7),ell('x',43.6,-0.9,27,0.5,0.5,0.7),ell('W',43.9,0,27,0.3,0.6,0.35)]
  return out

def stern():
  out=[box('a',[-38.5,-6.5,15],[-29,6.5,16.5]),box('R',[-38.5,-6.5,16.5],[-29,6.5,16.8])]
  pts=[[-39,0,12],[-42,0,18],[-43.5,0,24],[-42,0,28],[-39.5,0,28.5]]
  for i in range(len(pts)-1): out+=[rod('a',pts[i],pts[i+1],1.3-0.2*i)]
  out+=[ell('T',-39.5,0,28.6,0.4,0.4,0.4)]
  for y in (-5,-2.5,0,2.5,5): out+=[rod('+',[-36,y,16.5],[-37,y*1.25,19.5],0.3),ell('T',-37,y*1.25,19.5,0.25,0.25,0.25)]
  # glowing stern windows
  for y in (-3,0,3): out+=[box('x',[-40.2,y-0.8,10],[-39.6,y+0.8,12.5]),box('W',[-40.3,y-0.3,10.6],[-39.7,y+0.3,11.8])]
  return out

def runes():
  out=[]
  for k,x in enumerate(range(-30,34,4)):
    if -18<x<-2: continue   # the gangway
    w=W(x)+0.8
    for s in (1,-1):
      z=4.4 if k%2 else 6.2
      out+=[rod('x',[x,s*w,z-1.4],[x,s*w,z+1.4],0.38),rod('W',[x,s*w,z+0.7],[x+1.1,s*w,z+1.6],0.32),rod('x',[x,s*w,z-0.5],[x-1.1,s*w,z-1.3],0.32)]
  return out

def glow_inside():
  out=[]
  for x0,x1 in ((3,8),(-22,-18)):
    out+=[box('x',[x0,-2.5,7.5],[x1,2.5,8.1]),box('W',[x0+1,-1.0,7.6],[x1-1,1.0,8.15])]
    out+=[box('+',[x,-2.6,8.0],[x+0.5,2.6,8.4]) for x in range(x0,x1+1,2)]
  # the side door the gangway closes over: cold light behind it
  w=W(-10)
  out+=[box('x',[-15.6,-w-0.15,3.4],[-4.4,-w+0.6,8.4]),box('W',[-14.2,-w-0.2,4.2],[-5.8,-w+0.4,7.6])]
  return out

def lantern(x,y,z,hang=2.0):
  return [rod('+',[x,y,z+hang],[x,y,z+1.1],0.2),ell('+',x,y,z+1.0,0.75,0.75,0.3),ell('x',x,y,z,0.95,0.95,1.1),ell('W',x,y,z,0.55,0.55,0.7)]

LANT={'l1':('aft',[-41.5,0,25.5]),'l2':('fore',[40.5,0,35.2]),'l3':('aft',[-20,9.9,12.2]),'l4':('aft',[-20,-9.9,12.2]),'l5':('fore',[14,10.2,12.2]),'l6':('fore',[14,-10.2,12.2])}
def lanterns(bone):
  out=[]
  for n,(b,p) in LANT.items():
    if b!=bone: continue
    if n in ('l1','l2'): out+=lantern(*p,hang=2.2)
    else: out+=[rod('+',[p[0],p[1]*0.93,10],[p[0],p[1],14.6],0.3),rod('+',[p[0],p[1],14.6],[p[0]+1.2,p[1],14.6],0.2)]+lantern(p[0]+1.2,p[1],12.2,hang=2.2)
  return out

def figure(x,y,z,face=1,red=True):
  out=[rod('+',[x,y-0.45,z],[x,y-0.45,z+2.1],0.42),rod('+',[x,y+0.45,z],[x,y+0.45,z+2.1],0.42),
       ell('=',x,y,z+3.3,0.95,1.05,1.35),ell('a',x-0.6,y,z+2.6,0.6,1.1,1.6),ell('?',x,y,z+3.9,0.7,1.15,0.35),
       ell('+',x,y,z+5.0,0.75,0.7,0.8),rod('?',[x,y,z+5.6],[x-0.5,y,z+6.8],0.22),rod('?',[x,y+0.5,z+5.3],[x-0.6,y+1.1,z+6.2],0.18),rod('?',[x,y-0.5,z+5.3],[x-0.6,y-1.1,z+6.2],0.18)]
  if red: out+=[box('3',[x+0.55*face,y-0.45,z+4.95],[x+0.85*face,y+0.45,z+5.15])]
  return out

def crew():
  F=figure(34,0,12.9)+figure(8,3.2,7.9)+figure(-1,-3.6,7.9)+figure(12,-2.5,7.9)
  A=figure(-34,0,16.5)+figure(-16,3.4,7.9)
  A+=[rod('+',[-31.5,0,16.5],[-31.5,0,18.5],0.35),ell('a',-31.5,0,19.2,0.3,1.8,1.8),ell('+',-31.5,0,19.2,0.35,0.6,0.6)]   # a helm wheel
  return F,A

def mast(mx,z0,z1,yards):
  out=[rod('a',[mx,0,z0],[mx,0,z1],0.85),ell('+',mx,0,z1,0.9,0.9,0.6),rod('+',[mx,0,z1],[mx,0,z1+3.2],0.3),ell('T',mx,0,z1+3.3,0.3,0.3,0.3)]
  for z,h in yards:
    out+=[rod('+',[mx+0.6,-h,z],[mx+0.6,h,z],0.5),rod('T',[mx+0.6,-h,z+0.45],[mx+0.6,h,z+0.45],0.22)]
    out+=[rod('+',[mx+0.6,s*h,z],[mx+0.3,s*(h+1.6),z+1.4],0.25) for s in (1,-1)]
  return out

def hsh(a,b): return ((a*73856093) ^ (b*19349663)) % 97
def sail(mx,h,zt,zb,seed):
  out=[]; H=zt-zb; y=-h
  while y<=h+0.01:
    if hsh(int(y*2)+seed,3)%5==0 and abs(y)<h-1: y+=1.0; continue   # a rent right down the sail
    rag=(hsh(int(y*2)+seed,7)%7)*0.9+(2.6 if abs(y)>h-1.5 else 0)
    zend=zb+rag; z=zt-0.3
    c='6' if ((int((y+h)//2.5)+seed)%3) else '7'
    while z-1.5>zend-0.75:
      if hsh(int(y*2)+seed,int(z*3))%7==0: z-=1.5; continue   # a tear
      belly=1.2+1.9*math.sin(math.pi*min(1,(zt-z)/H))*(1-(y/(h+0.5))**2)
      out.append(box(c,[mx+belly,y-0.5,z-1.5],[mx+belly+0.55,y+0.5,z]))
      z-=1.5
    belly=1.2+1.9*math.sin(math.pi*min(1,(zt-z)/H))*(1-(y/(h+0.5))**2)
    out.append(box('Q',[mx+belly,y-0.45,z-0.6],[mx+belly+0.6,y+0.45,z]))   # frost on the torn hem
    y+=1.0
  return out

def mist_shapes(phase):
  out=[]; k=0
  for x in range(-42,44,6):
    w=W(min(39,max(-39,x)))+1.6
    for s in (1,-1):
      k+=1
      if k%2!=phase: continue
      c='$' if k%3 else '%'
      out+=[ell(c,x+(k%3)-1,s*w,1.2,4.6,3.4,2.3),ell('&',x+1.5,s*(w+1.2),2.6,2.4,1.9,1.4)]
  if phase==0: out+=[ell('%',43,0,1.5,4.0,4.0,2.2),ell('&',44,1,3.0,2.2,2,1.3),ell('$',-43,0,1.4,4.0,5.0,2.2)]
  else: out+=[ell('$',43,-4,1.0,3.5,3.0,1.8),ell('%',-43,4,1.6,3.8,3.0,2.0),ell('&',-44,-3,3.2,2,1.8,1.2)]
  # thin wisps higher up
  for x,y,z in ((-28,7,6.5),(-6,-12,5.5),(20,11,5.8),(34,-9,6.2)) if phase==0 else ((-18,-12,6),(6,12,6.2),(28,-11,5.2),(-38,9,5.4)):
    out+=[ell('*',x,y,z,2.6,1.4,0.7)]
  return out

def ice_shapes():
  out=[ell('l',0,0,0.1,47,17,0.3),ell('m',0,0,0.2,40,14,0.3)]
  for a in range(0,360,30):
    t=math.radians(a); r0=10; r1=15+(a%60)/10
    out+=[rod('j',[r0*2.3*math.cos(t),r0*1.1*math.sin(t),0.32],[r1*2.6*math.cos(t),r1*1.05*math.sin(t),0.32],0.2)]
  for x,y in ((-28,12),(24,-12),(36,9),(-38,-8),(5,14),(-12,-14)): out+=[ell('n',x,y,0.6,2.2,1.4,0.5),ell('m',x+1,y+0.5,0.9,1,0.7,0.6)]
  return out

def wake_shapes():
  X=-46
  out=[ell('l',X-4,0,0.3,8,9,0.35),ell('m',X-3,0,0.5,5,6,0.4)]
  for k,(dx,dy) in enumerate(((-1,6),(-3,-6),(-6,3),(-7,-3),(-2,0),(-9,7),(-10,-7))):
    out+=[rod('n',[X+dx,dy,0.5],[X+dx-1.5,dy*1.3,2.2],0.6),ell('W',X+dx-1.5,dy*1.3,2.3,0.45,0.45,0.45)]
  return out
def spray_shapes():
  out=[]
  for s_ in (1,-1):
    for k in range(7):
      t=k/6; out+=[ell('W' if k%2 else 'x',42-5*t,s_*(2+7*t),1+3.5*math.sin(math.pi*t)+0.5,0.6,0.6,0.6)]
    out+=[rod('n',[42,s_*1.5,0.5],[38,s_*7,1.2],0.6),ell('m',38,s_*8,0.5,2.2,1.5,0.5)]
  out+=[ell('W',44,0,1.5,1.5,1.5,1.2),ell('x',43,0,0.5,2.5,3,0.6)]
  return out

def shard_shapes():
  out=[]
  for x,y,z in ((-20,15,3),(-8,-16,6),(4,16,0),(16,-15,4),(26,13,-1),(-28,-15,1),(10,-17,8),(-14,16,-2),(0,-15,10),(20,15,6),(32,-10,2),(-36,10,4)):
    z+=20
    out+=[rod('n',[x,y,z],[x+1.0,y+0.5,z-3.6],1.0),rod('m',[x+1.0,y+0.5,z-3.6],[x+1.5,y,z-5.4],0.6),ell('W',x,y,z,0.6,0.6,0.6)]
  return out

def splinter_shapes():
  out=[]
  pts=((-18,5,1),(-10,-6,3),(-2,7,0),(6,-5,2),(14,6,1),(22,-3,3),(-24,-2,2),(2,0,4),(-6,3,5),(10,2,4),(30,5,0),(-30,-6,0))
  for i,(x,y,z) in enumerate(pts):
    a=i*47%180
    dx=2.4*math.cos(math.radians(a)); dy=1.2*math.sin(math.radians(a))
    if i%2: out+=[rod('a',[x-dx,y-dy,z-0.6],[x+dx,y+dy,z+0.8],0.45),ell('~',x+dx,y+dy,z+0.8,0.4,0.4,0.4)]
    else: out+=[rod('m',[x-dx*0.6,y,z],[x+dx*0.6,y+dy,z+1.6],0.55),ell('n',x+dx*0.6,y+dy,z+1.6,0.4,0.4,0.4)]
  return out

def portal_shapes(cx,cz,ry,rz,depth,detail=1.0):
  """A portal facing +x at (cx, cz): a frosted rim, a funnel of light bands running back to a white core, and three swirl arms."""
  disc=[]; n=max(3,int(depth/1.0))
  for i in range(n):
    k=1-0.78*i/n; k2=1-0.78*(i+1)/n; x=cx-i*depth/n
    c='f' if i<n*0.3 else ('g' if i<n*0.6 else ('h' if i<n*0.85 else 'i'))
    disc+=[ell(c,x,0,cz,0.55,ry*k,rz*k,clip={"x":[x-0.3,x+0.3]}),cut(ell(c,x,0,cz,0.6,ry*k2,rz*k2,clip={"x":[x-0.3,x+0.3]}))]
  disc+=[ell('W',cx-depth,0,cz,0.6,ry*0.22,rz*0.22)]
  m=int(48*detail)
  for j in range(m):   # the rim: a frosted ring with jagged ice
    t=2*math.pi*j/m; y=ry*math.cos(t); z=cz+rz*math.sin(t)
    disc+=[ell('i' if j%3 else 'W',cx,y,z,0.7,0.9*detail+0.3,0.9*detail+0.3)]
    if j%4==0:
      L=(2.2+(j%3)*0.9)*detail; disc+=[rod('W' if j%8 else 'i',[cx,y,z],[cx-0.5,y*(1+L/ry),cz+(z-cz)*(1+L/rz)],0.35*detail+0.15)]
  sw=[]
  for arm in range(3):
    for t in range(16):
      r=(0.12+t*0.055)*min(ry,rz); a=arm*2*math.pi/3+t*0.42
      sw.append(ell('W' if t<5 else ('i' if t<11 else 'h'),cx+0.5,r*math.cos(a)*ry/min(ry,rz)*0.92,cz+r*math.sin(a)*rz/min(ry,rz)*0.92,0.45,0.55*detail+0.25,0.55*detail+0.25))
  sw.append(ell('W',cx+0.6,0,cz,0.5,ry*0.12,rz*0.12))
  return disc,sw

# ---------------------------------------------------------------- parts
def split(shapes):
  F=[];A=[]
  for s in shapes:
    k=[key for key in ('box','ell','rod','at') if key in s] or [None]
    if k[0] is None: x=s['cut'][[key for key in ('box','ell','rod') if key in s['cut']][0]][0]
    elif k[0]=='box': x=(s['box'][0]+s['box'][3])/2
    elif k[0]=='rod': x=(s['rod'][0]+s['rod'][3])/2
    else: x=s[k[0]][0]
    (F if x>=0 else A).append(s)
  return F,A
hF,hA=split(hull_shapes()+spikes()+runes()+glow_inside())
hF+=prow(); hA+=stern()
cF,cA=crew()
w10=W(-10)
ramp=[box('a',[-15.8,-w10-1.05,3.2],[-4.2,-w10-0.45,9.0])]+[ell('b' if i%2 else 'a',x,-w10-1.15,z,1.6,0.35,1.1) for i,(x,z) in enumerate(((-14.3,4.3),(-11.3,4.3),(-8.3,4.3),(-5.6,4.3),(-12.8,6.4),(-9.8,6.4),(-6.8,6.4),(-14.4,8.2),(-11.3,8.2),(-8.3,8.2),(-5.6,8.2)))]+[
     rod('+',[-15.8,-w10-1.2,9.0],[-4.2,-w10-1.2,9.0],0.3),box('R',[-15.8,-w10-1.1,9.0],[-4.2,-w10-0.45,9.3])]+[rod('x',[x,-w10-1.25,4.2],[x,-w10-1.25,8.0],0.3) for x in (-13,-10,-7)]
light=[ell('X',-10,-w10-6,0.25,8,7,0.25),ell('x',-10,-w10-4.5,0.35,5.5,4.2,0.25),ell('W',-10,-w10-2.6,0.45,2.0,2.0,0.25),ell('w',-10,-w10-2.4,4.8,3.4,2.2,3.0),ell('w',-10,-w10-4.5,2.4,3.0,2.4,2.0)]
figs=figure(-13.2,-w10+0.6,3.4,red=True)+figure(-10,-w10+0.9,3.4,red=True)+figure(-6.8,-w10+0.6,3.4,red=True)
PD,PS=portal_shapes(-48,22,20,24,14,detail=1.6)
P={
 "hull":{"naglfar":part("Naglfar's hull","A long, low hull of black overlapping plates like nails or scales, frost along the rails, spikes along the gunwales, short claws on the lower hull, three pairs of claw ribs hooking forward from the bows, a tall hooked prow with spines down its back and a pale glass eye, a high stern castle with a curved sternpost and glowing windows, pale runes in a row down each side, glowing hatches and a side door of cold light.",
    [piece('fore',hF),piece('aft',hA)])},
 "rig":{"naglfar":part("Masts and torn sails","Three black masts with steel yards rimed with frost, and ragged dark sails torn into strips, holed, frosted along their hems.",
    [piece('mF',mast(18,10,37,[(33.5,8)])),piece('sF',sail(18,7.5,33.5,20,3)),
     piece('mM',mast(-4,8,45,[(42,9),(28.5,10.5)])),piece('sM',sail(-4,8.5,42,30.5,7)),piece('sM2',sail(-4,10,28.5,15,11)),
     piece('mZ',mast(-27,15,33,[(30,6)])),piece('sZ',sail(-27,5,30,21,5))])},
 "crew":{"naglfar":part("Riders of the Hunt","Six small armoured riders of the Hunt in spiked helms with a faint red glint at the visor: one at the prow, one at the helm wheel, four on deck.",[piece('fore',cF),piece('aft',cA)])},
 "lights":{"naglfar":part("Lanterns","Lanterns of cold white light: one hung from the prow's hook, one from the sternpost, four on posts along the rails.",[piece('fore',lanterns('fore')),piece('aft',lanterns('aft'))])},
 "gangway":{"naglfar":part("Gangway","A plated gangway in the starboard side, frost along its top, two runes on its face; it drops to the ground to unload riders, cold light spilling out, three riders coming down it.",
    [piece('ramp',ramp),piece('fxLight',light),piece('figR',figs)])},
 "mist":{"naglfar":part("Freezing mist and ice","A bank of freezing mist rolling round the hull and hiding the keel, a crust of ice spreading from it, a wake of broken ice behind, ice shards and black splinters for when it is hit or breaks up.",
    [piece('mist',mist_shapes(0)),piece('mist2',mist_shapes(1)),piece('ice',ice_shapes()),piece('wakeA',[{**s} for s in wake_shapes()]),piece('wakeB',wake_shapes()),
     piece('fxSpray',spray_shapes()),piece('fxShards',shard_shapes()),piece('fxSplint',splinter_shapes())])},
 "portal":{"naglfar":part("Portal","A great portal of the Hunt behind the ship: a frosted ring of jagged ice, a funnel of blue and white light running back to a white core, three swirling arms.",[piece('fxPortal',PD),piece('fxSwirl',PS)])},
}
TD,TS=portal_shapes(0,7,6.6,6.2,4,detail=0.62)
TD+=[ell('l',0.5,0,0.1,4.5,7,0.3),ell('m',0.5,0,0.25,3,4.8,0.3)]+[rod('j',[0,0,0.4],[4.5*math.cos(math.radians(a)),7*math.sin(math.radians(a)),0.4],0.2) for a in range(0,360,40)]
P["portal"]["token"]=part("Portal token","The Hunt's portal on its own at token size: a frosted ring, a funnel of blue and white light to a white core, three swirling arms, frost on the ground.",[piece('fxPortal',TD),piece('fxSwirl',TS)])
save('parts/ghostship.json',{"format":"sprite-forge-voxel-parts/1","template":"ghostship","title":"Ghost ships",
  "text":"The Wild Hunt's ship and its portal. Colours by role: leather the black hull, metal the steel, cloth A the sails, cloth B the mist, coat the ice, accent the cold glow, snow the frost, skin the red glint in the riders' visors.",
  "licence":"Original art by the owner of Atlas, MIT","slots":["hull","rig","crew","lights","gangway","mist","portal"],"parts":P})

# ---------------------------------------------------------------- animation: one key per frame
def S0(): return [0,0,0,0,0,0,0,0,0]
def base():
  b={k:S0() for k in FXB}
  b['fxSwirl']=[0,0,0,0,0,0,1,1,1]
  return b
def kf(bones,fx=None):
  return {"root":[0,0,0],"bones":bones},(fx or [])
def full(): return [0,0,0,0,0,0,1,1,1]
def sc(v,s): v=list(v)+[0]*(6-len(v)); return v[:6]+[s,s,s]

ANCH_POS={'l1':[-41.5,0,25.5],'l2':[40.5,0,35.2],'l3':[-18.8,9.9,12.2],'l4':[-18.8,-9.9,12.2],'l5':[15.2,10.2,12.2],'l6':[15.2,-10.2,12.2],
  'sn1':[-4,0,43],'sn2':[44,0,36],'sn3':[-41,0,24],'sn4':[18,0,34]}
def lights(i,alive=lambda n:True,skip=()):
  out=[]
  for j,n in enumerate(['l1','l2','l3','l4','l5','l6']):
    if n in skip or not alive(n): continue
    if (i+j)%4!=3: out.append(f"frost@{n}:{(i+j)%3}")
  return out
def snows(i,alive=lambda n:True):
  return [f"snow@{n}:{(i+4*j)%12}" for j,n in enumerate(['sn1','sn2','sn3','sn4']) if alive(n)]

def idle_pose(i,n=12,amp=1.0,full_sails=0.0):
  a=2*math.pi*i/n
  b=base()
  b['ship']=[1.2*math.sin(a)*amp,0.8*math.sin(a+1.1)*amp,0,0,0,0.7*math.sin(a)*amp]
  for j,(bn,g) in enumerate((('sF',4),('sM',5),('sM2',4),('sZ',3.5))):
    sx=1+0.14*math.sin(a+j)+full_sails
    b[bn]=[1.8*math.sin(a+j*0.9),g*math.sin(a+0.7*j)-full_sails*9,0,0,0,0,sx,1,1]
  b['mist']=[0,0,2.5*math.sin(a),1.2*math.cos(a),0.5*math.sin(a),0.25*math.sin(2*a)]
  b['mist2']=[0,0,-2.0*math.sin(a+0.8),-1.0*math.cos(a+0.8),-0.5*math.sin(a),0.2*math.cos(2*a)]
  b['fxSwirl']=full()
  return b

TL={}
def timeline(name,frames,loop,keys_fx,extra=None):
  keys=[k for k,_ in keys_fx]; fx={str(i):f for i,(_,f) in enumerate(keys_fx) if f}
  t={"name":name,"frames":frames,"keys":keys,"eased":False,"fx":fx}
  if not loop: t["loop"]=False
  return t

# idle
TL['idle']=timeline("Idle: bobs slowly, sails stirring, lanterns flickering, mist rolling, snow blowing off",12,True,
  [kf(idle_pose(i),lights(i)+snows(i)) for i in range(12)])
# walk (sailing)
W8=[]
for i in range(8):
  b=idle_pose(i,8,amp=1.3,full_sails=0.45); a=2*math.pi*i/8
  b['ship'][1]+=-1.6; b['ship'][5]+=0.3*math.sin(2*a)
  for k,bn in enumerate(('wakeA','wakeB')):
    p=((i/8)+0.5*k)%1
    b[bn]=[0,0,0,-20*p,(1 if k else -1)*2*p,0,1.15-0.65*p,1.0+0.5*p,1.0-0.5*p]
  b['fxSpray']=[0,0,0,0,0,0,0.8+0.35*math.sin(a),0.8+0.35*math.sin(a)+0.15,0.8+0.4*math.sin(a+1)]
  b['mist']=[0,0,2*math.sin(a),-1.8,0.6*math.sin(a),0.2*math.sin(2*a)]
  W8.append(kf(b,lights(i)+snows(i*1.5 if False else int(i*1.5))+[f"splash:{i%3}",f"wave:{i%4}"]))
TL['walk']=timeline("Sailing: the prow cutting the mist, a wake of broken ice and spray, sails full",8,True,W8)

# arrive (14)
def ease_out(f): return 1-(1-f)**2
def ease_in(f): return f*f
AR=[]
opn=[(0.05,0.3),(0.35,0.7),(0.8,1.0),(1,1)]
for i in range(14):
  b=idle_pose(i%12,12,amp=0.6,full_sails=0.35)
  if i<=2: cx=-100
  elif i<=10: cx=-100*(1-ease_out((i-2)/8))
  else: cx=0
  b['carry']=[0,0,0,cx,0,0]
  b['gate']=[0,0,0,152,0,0]
  if i<4: sy,sz=opn[i]
  elif i<=10: sy,sz=1,1
  elif i==11: sy,sz=0.55,0.85
  elif i==12: sy,sz=0.12,0.45
  else: sy,sz=0,0
  b['fxPortal']=[0,0,0,0,0,0,1,sy,sz]
  b['fxSwirl']=[i*35,0,0,0,0,0,1,1,1]
  icek=0.3 if i<=3 else min(1,0.3+0.7*(i-3)/9)
  b['ice']=[0,0,0,0,0,0,icek,icek,1]
  alive=lambda n,cx=cx: ANCH_POS[n][0]+cx>-47
  fx=lights(i,alive)+snows(i,alive)
  if 0<i<12: fx+=[f"frost@pt1:{i%3}",f"frost@pt2:{(i+1)%3}",f"frost@pt3:{(i+2)%3}",f"snow@pt:{i%12}"]
  if i==12: fx+=["frost@pt1:0","frost@pt2:1","frost@pt3:2","frost@pt4:0","frost@pt5:1"]
  AR.append(kf(b,fx))
TL['arrive']=timeline("Arrive: a portal tears open, the prow pushes through and the ship sails out, the portal snapping shut behind it",14,False,AR)

# depart (12)
DP=[]
for i in range(12):
  b=idle_pose(i,12,amp=0.6,full_sails=0.4)
  if i<=1: cx=0
  elif i<=9: cx=100*ease_in((i-1)/8)
  else: cx=100
  b['carry']=[0,0,0,cx,0,0]
  b['gate2']=[0,0,0,-150,0,0]
  if i<4: sy,sz=opn[i]
  elif i<=8: sy,sz=1,1
  elif i==9: sy,sz=0.55,0.85
  elif i==10: sy,sz=0.12,0.45
  else: sy,sz=0,0
  b['fxPortal']=[0,0,180,98,0,0,1,sy,sz]
  b['fxSwirl']=[-i*35,0,0,0,0,0,1,1,1]
  alive=lambda n,cx=cx: ANCH_POS[n][0]+cx<49
  fx=lights(i,alive)+snows(i,alive)
  if 0<i<10: fx+=[f"frost@pd1:{i%3}",f"frost@pd2:{(i+1)%3}",f"frost@pd3:{(i+2)%3}"]
  if i>=8: fx+=[f"snow@st0:{(i*2)%12}",f"snow@st1:{(i*2+5)%12}",f"snow@st2:{(i*2+9)%12}"]
  DP.append(kf(b,fx))
TL['depart']=timeline("Depart: a portal opens ahead, the ship sails into it and it closes, leaving drifting snow",12,False,DP)

# deploy (10)
DPL=[]
rampa=[0,40,85,110,110,110,110,80,35,0]
lit=[0,0.4,0.85,1,1,1,1,0.9,0.4,0]
figs_s=[0,0,0,0.6,1,1,1,0,0,0]; figs_d=[0,0,0,0,0.33,0.66,1,1,1,1]
for i in range(10):
  b=idle_pose(i%12,12,amp=0.4)
  b['ramp']=[rampa[i],0,0]
  b['fxLight']=sc([0,0,0],lit[i])
  b['figR']=[0,0,0,0,-6.5*figs_d[i],-3.4*figs_d[i]]+[figs_s[i]*1.25]*3
  part_m=lit[i]   # the mist parts and sinks on that side while the gangway is down
  for mb in ('mist','mist2'): b[mb]=b[mb][:5]+[b[mb][5]-3.0*part_m]+[1,1,1-0.35*part_m]
  fx=lights(i)+snows(i)
  if 2<=i<=7: fx+=[f"frost@door:{i%3}"]
  DPL.append(kf(b,fx))
TL['deploy']=timeline("Deploy: the gangway drops, cold light spills out and three riders come down; then it closes",10,False,DPL)

# hurt (4)
HT=[]
for i,(roll,sh,dz,ss) in enumerate(((0,0,0,0),(4.5,1,0,1),(-2.5,1,-5,1),(0.5,0.7,-10,0.8))):
  b=idle_pose(0,12,amp=0.3); b['ship']=[roll,-1.0*(i==1),0,0,0,0]
  b['fxShards']=[0,0,0,0,0,dz,ss,ss,ss] if sh else S0()
  HT.append(kf(b,(["hit"] if i==1 else [])+lights(i)))
TL['hurt']=timeline("Hurt: a white flash and a shudder, ice shards falling",4,False,HT)

# death (12, hold last)
DT=[]
for i in range(12):
  b=idle_pose(i,12,amp=0.4)
  f=max(0,(i-1)/10)
  sink=-46*ease_in(max(0,(i-3)/8)) if i>3 else 0
  b['fore']=[-4*f,-4-26*f,0,6*f,0,sink]
  b['aft']=[3*f,4+22*f,0,-6*f,0,sink*0.9]
  b['mM']=[22*f,0,0]; b['mF']=[-26*f,8*f,0]; b['mZ']=[14*f,-6*f,0]
  spl=0 if i==0 else (0.5 if i==1 else min(1.35,0.5+0.17*i))
  b['fxSplint']=[0,0,6*f*(i%2*2-1)*0.2,0,0,4*math.sin(math.pi*min(1,f*1.6))+2.5*f,spl,spl,spl]
  b['fxShards']=[0,0,0,0,0,-4-3*i,1,1,1] if 1<=i<=5 else S0()
  k=max(0.75,1-0.03*i); b['mist']=b['mist'][:6]+[1+0.02*i,1+0.02*i,k]
  fx=(["hit"] if i==0 else [])+(lights(i) if i<2 else [])+snows(i,lambda n: i<4)
  if 2<=i<=6: fx+=[f"frost@pt0:{i%3}"]
  DT.append(kf(b,fx))
TL['death']=timeline("Death: she breaks apart into ice and black splinters and sinks into the mist, leaving a few floating shards",12,False,DT)

ANCH={"ripple":{"bone":"carry","at":[0,0,0]},"dust":{"bone":"carry","at":[0,0,0]},"splash":{"bone":"fore","at":[43,0,0.5]},
  **{n:{"bone":b,"at":p} for n,(b,p) in {'l1':('aft',ANCH_POS['l1']),'l2':('fore',ANCH_POS['l2']),'l3':('aft',ANCH_POS['l3']),'l4':('aft',ANCH_POS['l4']),'l5':('fore',ANCH_POS['l5']),'l6':('fore',ANCH_POS['l6'])}.items()},
  "sn1":{"bone":"sM","at":ANCH_POS['sn1']},"sn2":{"bone":"fore","at":ANCH_POS['sn2']},"sn3":{"bone":"aft","at":ANCH_POS['sn3']},"sn4":{"bone":"sF","at":ANCH_POS['sn4']},
  "pt":{"bone":"fxPortal","at":[-46,0,30]},"pt1":{"bone":"fxPortal","at":[-47,-14,36]},"pt2":{"bone":"fxPortal","at":[-47,15,14]},"pt3":{"bone":"fxPortal","at":[-47,-18,12]},
  "pt4":{"bone":"fxPortal","at":[-47,8,40]},"pt5":{"bone":"fxPortal","at":[-47,0,22]},
  "pd1":{"bone":"fxPortal","at":[-47,-14,36]},"pd2":{"bone":"fxPortal","at":[-47,15,14]},"pd3":{"bone":"fxPortal","at":[-47,-18,12]},
  "st0":{"bone":"still","at":[30,0,6]},"st1":{"bone":"still","at":[45,-4,10]},"st2":{"bone":"still","at":[55,4,4]},
  "door":{"bone":"aft","at":[-10,-12,5]},"pt0":{"bone":"carry","at":[0,0,8]},
  "frost":{"bone":"fore","at":[40.5,0,35.2]},"snow":{"bone":"sM","at":[-4,0,43]}}

T={"format":"sprite-forge-voxel-template/1","id":"ghostship","title":"Ghost ship (the Wild Hunt's Naglfar)",
 "text":"A great ship that sails on water and glides over land in its own freezing mist: a hull in two halves (fore and aft, so it can break apart), three masts with sail bones that billow, a gangway, a mist bank and a crust of ice round it, and a portal it comes out of and goes back into. Bones whose names begin with fx (the portal, shards, splinters, the light from the door) are scaled to nothing until an animation calls them; the gate and gate2 bones hide the ship behind or beyond the portal's plane.",
 "frame":{"w":160,"h":116,"ox":80,"oy":76},"scale":1,"directions":8,"style":"rendered","shadow":{"rx":30,"ry":10},"water":False,
 "anchors":ANCH,"speeds":{"idle":150,"walk":110,"arrive":90,"depart":90,"deploy":120,"hurt":90,"death":120},
 "skeleton":{"bones":[{"id":i,**({"parent":p} if p else {}),"joint":j} for i,p,j in BONES]},
 "timelines":TL}
save('templates/ghostship.json',T)
COL={"leather":['#08090c','#13171d','#222931','#36404c','#52606f'],"metal":['#2c323a','#46505b','#6a7581','#929daa','#c2cad3'],
 "clothA":['#15181d','#21252c','#2f343d','#424954','#5b6370'],"clothB":['#3a4859','#53647a','#71849b','#95a7ba','#bccad8'],
 "accent":['#2f6f9a','#4b95c2','#79bde0','#aee0f4','#e8f8ff'],"coat":['#2f5671','#457394','#6595b4','#92bcd4','#c4e0ee'],
 "snow":['#7f8fa6','#a9b8cb','#d3dde8','#eaf0f6','#fbfdff'],"skin":['#3a0c10','#5a1418','#7a1e22','#9e2a2c','#bf3a36']}
model('witcher-hunt-naglfar','Naglfar','ghostship','witcher-hunt',
  "Naglfar, the Wild Hunt's flagship: a huge, long, low warship of black overlapping plates bristling with spikes and claw ribs, a tall hooked prow, three masts with torn dark sails rimed with frost, pale runes and cold lanterns, a few armoured riders on deck, riding a bank of freezing mist with snow blowing off it and ice spreading round it. It sails the sea lanes and glides over land alike, and comes and goes through a portal.",
  {"hull":"naglfar","rig":"naglfar","crew":"naglfar","lights":"naglfar","gangway":"naglfar","mist":"naglfar","portal":"naglfar"},
  colours=COL,size="standard",style="rendered",
  spots={"deck":[-10,-15.5,0],"glow":[ANCH_POS[n] for n in ('l1','l2','l3','l4','l5','l6')]})
# the portal on its own: its own timelines (idle swirl, open, close), at token size
PT={}
def ptk(sy,sz,rot,fx=None):
  b={k:S0() for k in FXB}; b['fxPortal']=[0,0,0,0,0,0,1,sy,sz]; b['fxSwirl']=[rot,0,0,0,0,0,1,1,1]; return kf(b,fx)
PT['idle']=timeline("Idle: the portal swirls",8,True,[ptk(1,1,i*15,[f"frost@q1:{i%3}",f"frost@q2:{(i+1)%3}"]) for i in range(8)])
OP=[(0.04,0.25),(0.15,0.55),(0.4,0.85),(0.75,1.05),(1.08,1.08),(1.02,1.02),(1,1),(1,1),(1,1),(1,1)]
PT['open']=timeline("Open: the portal tears open from a slit and settles",10,False,[ptk(sy,sz,i*15,[f"frost@q1:{i%3}",f"frost@q2:{(i+1)%3}"]+(["frost@q3:0","frost@q4:1"] if i in (3,4) else [])) for i,(sy,sz) in enumerate(OP)])
CL=[(1,1),(1.06,1.06),(0.8,1.0),(0.45,0.85),(0.18,0.6),(0.05,0.35),(0,0),(0,0)]
PT['close']=timeline("Close: the portal swells, then snaps shut to a slit and is gone",8,False,[ptk(sy,sz,i*20,([f"frost@q1:{i%3}",f"frost@q2:{(i+1)%3}"] if i<5 else [])+(["frost@q3:0","frost@q4:2","frost@q5:1"] if i==5 else [])+(["frost@q5:0"] if i==6 else [])) for i,(sy,sz) in enumerate(CL)])
model('witcher-hunt-naglfar-portal','Portal of the Hunt','ghostship','witcher-hunt',"The Wild Hunt's portal on its own, at token size: a frosted ring of jagged ice, a funnel of blue and white light running back to a white core, three swirling arms, frost on the ground beneath it.",
  {"portal":"token"},colours=COL,size="standard",style="rendered",joints={"fxPortal":[0,0,7],"fxSwirl":[0,0,7]},
  frame={"w":40,"h":36,"ox":20,"oy":28},shadow=False,face=1,timelines=PT,anims=["idle","open","close"],
  anchors={"q1":{"bone":"fxPortal","at":[0.5,-4,11]},"q2":{"bone":"fxPortal","at":[0.5,5,4]},"q3":{"bone":"fxPortal","at":[0.5,-6.5,7]},"q4":{"bone":"fxPortal","at":[0.5,6,10]},"q5":{"bone":"fxPortal","at":[0.5,0,7]}},
  spots={"glow":[0,0,7]})
print('ok')
