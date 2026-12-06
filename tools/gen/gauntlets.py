# Renders the gauntlet cursors as shaded pixel art from simple 3D-ish parts (signed distance shapes lit
# from the top left), then writes PNGs and a preview sheet.
import math, json, base64, io, sys
from PIL import Image

def sd_capsule(px, py, ax, ay, bx, by, r):
    pax, pay = px-ax, py-ay; bax, bay = bx-ax, by-ay
    h = max(0, min(1, (pax*bax+pay*bay)/(bax*bax+bay*bay+1e-9)))
    dx, dy = pax-bax*h, pay-bay*h
    return math.hypot(dx, dy) - r
def sd_rbox(px, py, cx, cy, hw, hh, r):
    qx, qy = abs(px-cx)-hw+r, abs(py-cy)-hh+r
    return math.hypot(max(qx,0), max(qy,0)) + min(max(qx,qy),0) - r
def sd_poly(px, py, pts):
    d = 1e9; s = 1; n = len(pts)
    for i in range(n):
        ax, ay = pts[i]; bx, by = pts[(i+1)%n]
        ex, ey = bx-ax, by-ay; wx, wy = px-ax, py-ay
        h = max(0, min(1, (wx*ex+wy*ey)/(ex*ex+ey*ey)))
        d = min(d, math.hypot(wx-ex*h, wy-ey*h))
        c1 = py >= ay; c2 = py < by; c3 = ex*wy > ey*wx
        if (c1 and c2 and c3) or (not c1 and not c2 and not c3): s = -s
    return s*d

RAMPS = {
 'steel': ['#14171b','#262c33','#3b434c','#56606b','#76818c','#9aa5b0','#c3ccd4','#e8eef2','#ffffff'],
 'bronze':['#1d1208','#3a240e','#5a3914','#7d521d','#a2702b','#c4913f','#ddb25f','#f1d48f','#fff3cf'],
 'leather':['#140c06','#24160b','#382212','#4f311b','#664226','#7d5534','#946a46','#ab8058','#c4996f'],
 'cloth': ['#0e140a','#18230f','#233417','#30471f','#3e5b28','#4e7033','#628640','#7a9c52','#93b468'],
 'brass': ['#2a1b06','#4c330c','#6f4d12','#93691c','#b5872a','#cfa43f','#e3c05e','#f3db8a','#fff2c2'],
}
OUT = '#0a0a0b'
L = (-0.62, -0.72, 0.9); ln = math.sqrt(sum(c*c for c in L)); L = tuple(c/ln for c in L)

def render(parts, W, H, ramps, rot=0, pivot=None, ss=1):
    # parts: list of (name, sdf_fn, depth_scale, z, ramp_key, extra) ; returns RGBA image and owner grid
    img = Image.new('RGBA', (W, H), (0,0,0,0))
    own = [[None]*W for _ in range(H)]; val = [[0.0]*W for _ in range(H)]
    ca, sa = math.cos(rot), math.sin(rot)
    px0, py0 = pivot or (W/2, H/2)
    for y in range(H):
        for x in range(W):
            # rotate sample point back into the upright design space
            u, v = x+0.5-px0, y+0.5-py0
            sx, sy = ca*u + sa*v + px0, -sa*u + ca*v + py0
            best = None
            for (name, f, depth, z, rk, opts) in parts:
                d = f(sx, sy)
                if d < 0:
                    if best is None or z > best[3]: best = (name, f, depth, z, rk, opts, d)
            if not best: continue
            name, f, depth, z, rk, opts, d = best
            e = 0.35
            hgt = lambda a, b: min(1.0, max(0.0, -f(a, b)/depth))
            h0 = hgt(sx, sy)
            gx = (hgt(sx+e, sy)-hgt(sx-e, sy))/(2*e); gy = (hgt(sx, sy+e)-hgt(sx, sy-e))/(2*e)
            # dome profile: steeper at the edge
            k = 2.2*(1-h0)+0.6
            nx, ny, nz = -gx*k, -gy*k, 1.0
            # the normal is in design space; rotate it to screen space
            nx, ny = ca*nx - sa*ny, sa*nx + ca*ny
            nl = math.sqrt(nx*nx+ny*ny+nz*nz); nx, ny, nz = nx/nl, ny/nl, nz/nl
            dif = max(0, nx*L[0]+ny*L[1]+nz*L[2])
            hx, hy, hz = L[0], L[1], L[2]+1; hl = math.sqrt(hx*hx+hy*hy+hz*hz)
            spec = max(0, (nx*hx+ny*hy+nz*hz)/hl) ** opts.get('shine', 28)
            i = 0.16 + 0.62*dif + opts.get('spec', 0.9)*spec + opts.get('lift', 0)
            own[y][x] = (name, z, rk); val[y][x] = i
    # quantise, seams and outline
    for y in range(H):
        for x in range(W):
            o = own[y][x]
            if not o: continue
            ramp = ramps[o[2]]
            i = max(0, min(0.999, val[y][x]))
            idx = 1 + int(i*(len(ramp)-1))
            idx = min(len(ramp)-1, idx)
            # a seam where a part in front overlaps this one, and the shadow it casts below and right
            for dx, dy, cut in ((-1,0,1),(0,-1,1),(1,0,1),(0,1,1)):
                nx_, ny_ = x+dx, y+dy
                if 0 <= nx_ < W and 0 <= ny_ < H and own[ny_][nx_] and own[ny_][nx_][0] != o[0] and own[ny_][nx_][1] > o[1]:
                    idx = min(idx, cut); break
            col = ramp[idx]
            img.putpixel((x, y), tuple(int(col[k:k+2], 16) for k in (1,3,5)) + (255,))
    # one-pixel dark outline round the whole shape
    out = img.copy()
    for y in range(H):
        for x in range(W):
            if img.getpixel((x, y))[3]: continue
            if any(0 <= x+dx < W and 0 <= y+dy < H and img.getpixel((x+dx, y+dy))[3] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                out.putpixel((x, y), (10,10,11,255))
    return out

def gauntlet(kind, metal, cuffk):
    P = []
    add = lambda name, f, depth, z, rk, **o: P.append((name, f, depth, z, rk, o))
    if kind == 'point':
        # index finger: three lames, tip at the top
        add('f1', lambda x,y: sd_capsule(x,y,12.5,3.4,12.5,6.9,2.55), 2.6, 6, metal)
        add('f2', lambda x,y: sd_rbox(x,y,12.5,10.3,2.75,2.3,1.4), 2.8, 5, metal)
        add('f3', lambda x,y: sd_rbox(x,y,12.6,14.3,2.9,2.2,1.4), 2.9, 4, metal)
        # curled fingers: three knuckle plates stepping down to the right
        add('k1', lambda x,y: sd_rbox(x,y,17.2,15.4,2.1,2.4,1.5), 2.4, 4, metal)
        add('k2', lambda x,y: sd_rbox(x,y,21.0,16.6,2.0,2.3,1.5), 2.3, 4, metal)
        add('k3', lambda x,y: sd_rbox(x,y,24.3,18.1,1.8,2.1,1.4), 2.2, 4, metal)
        # back of the hand: a domed plate
        add('back', lambda x,y: sd_poly(x,y,[(9.6,16.0),(25.8,18.6),(24.6,24.6),(10.4,25.2)]), 5.0, 2, metal)
        # thumb across the palm side, on the left
        add('th', lambda x,y: sd_capsule(x,y,10.2,23.4,6.4,18.6,2.35), 2.5, 3, metal)
        # cuff: a flared plate with a rim
        add('cuff', lambda x,y: sd_poly(x,y,[(10.2,24.6),(24.8,24.0),(27.2,31.2),(8.4,31.6)]), 4.5, 1, metal, lift=-0.06)
        add('rim', lambda x,y: sd_poly(x,y,[(10.0,24.2),(25.0,23.6),(25.5,26.0),(9.6,26.6)]), 1.6, 1.5, cuffk, spec=0.5)
        W, H, rot, piv, tip = 32, 34, math.radians(-14), (16, 20), (12.5, 1.1)
    elif kind == 'open':
        # open hand, palm towards you, fingers spread
        for i, (bx, by, tx, ty, r) in enumerate([(9.2,15.5,6.2,5.6,2.2),(13.4,14.5,12.6,2.8,2.35),(17.8,14.6,18.6,3.4,2.3),(21.8,16.0,24.4,7.6,2.05)]):
            add('fa%d'%i, (lambda bx,by,tx,ty,r: lambda x,y: sd_capsule(x,y,tx,ty,bx+(tx-bx)*0.48,by+(ty-by)*0.48,r))(bx,by,tx,ty,r), 2.4, 6, metal)
            add('fb%d'%i, (lambda bx,by,tx,ty,r: lambda x,y: sd_capsule(x,y,bx+(tx-bx)*0.5,by+(ty-by)*0.5,bx,by,r+0.25))(bx,by,tx,ty,r), 2.6, 5, metal)
        add('palm', lambda x,y: sd_rbox(x,y,15.6,19.4,7.6,5.2,3.0), 5.5, 3, metal)
        add('th', lambda x,y: sd_capsule(x,y,9.8,21.6,4.6,15.6,2.45), 2.6, 4, metal)
        add('cuff', lambda x,y: sd_poly(x,y,[(9.0,23.4),(22.4,23.4),(24.6,30.6),(6.8,30.6)]), 4.5, 1, metal, lift=-0.06)
        add('rim', lambda x,y: sd_poly(x,y,[(8.8,23.0),(22.6,23.0),(23.1,25.4),(8.3,25.4)]), 1.6, 1.5, cuffk, spec=0.5)
        W, H, rot, piv, tip = 32, 33, math.radians(-6), (16, 18), (15.6, 18.0)
    else:  # fist
        for i, cx in enumerate([10.8, 14.6, 18.4, 22.0]):
            add('kn%d'%i, (lambda cx: lambda x,y: sd_rbox(x,y,cx,9.4,1.95,2.6,1.6))(cx), 2.4, 5, metal)
        add('back', lambda x,y: sd_rbox(x,y,16.6,14.4,7.6,4.0,2.4), 4.6, 3, metal)
        add('th', lambda x,y: sd_capsule(x,y,10.2,15.6,18.2,13.4,2.2), 2.5, 6, metal)
        add('cuff', lambda x,y: sd_poly(x,y,[(9.6,17.8),(23.6,17.8),(25.8,25.2),(7.6,25.2)]), 4.5, 1, metal, lift=-0.06)
        add('rim', lambda x,y: sd_poly(x,y,[(9.4,17.4),(23.8,17.4),(24.3,19.8),(9.0,19.8)]), 1.6, 1.5, cuffk, spec=0.5)
        W, H, rot, piv, tip = 32, 28, math.radians(-8), (16, 15), (16.0, 10.0)
    img = render(P, W, H, RAMPS, rot, piv)
    # rivets on the rim
    rivets = {'point': [(13,25),(18,25),(23,24)], 'open': [(11,24),(15,24),(20,24)], 'fist': [(12,18),(16,18),(21,18)]}[kind]
    ca, sa = math.cos(rot), math.sin(rot)
    for (rx, ry) in rivets:
        u, v = rx-piv[0], ry-piv[1]; X = int(round(ca*u - sa*v + piv[0])); Y = int(round(sa*u + ca*v + piv[1]))
        r = RAMPS['brass']
        for (dx, dy, c) in ((0,0,r[7]),(1,0,r[4]),(0,1,r[3]),(1,1,r[2])):
            if 0 <= X+dx < W and 0 <= Y+dy < H and img.getpixel((X+dx, Y+dy))[3]:
                img.putpixel((X+dx, Y+dy), tuple(int(c[k:k+2],16) for k in (1,3,5))+(255,))
    u, v = tip[0]-piv[0], tip[1]-piv[1]
    hot = (int(round(ca*u - sa*v + piv[0])), int(round(sa*u + ca*v + piv[1])))
    return img, hot

def shadow(img):
    W, H = img.size; out = Image.new('RGBA', (W+1, H+1), (0,0,0,0))
    for y in range(H):
        for x in range(W):
            if img.getpixel((x,y))[3]: out.putpixel((x+1,y+1),(0,0,0,90))
    out.alpha_composite(img, (0,0)); return out

themes = {'witcher': ('steel','leather'), 'root': ('bronze','cloth')}
res = {}
sheet = Image.new('RGBA', (6*150, 170), (0,0,0,0))
bg = Image.new('RGBA', sheet.size, (0,0,0,255))
for i in range(sheet.size[0]):
    for j in range(sheet.size[1]):
        bg.putpixel((i,j), (44,58,42,255) if i < 450 else (216,210,192,255))
n = 0
for t, (metal, cuffk) in [('root', themes['root']), ('witcher', themes['witcher'])]:
    for kind in ('point','open','fist'):
        img, hot = gauntlet(kind, metal, cuffk)
        img = shadow(img)
        buf = io.BytesIO(); img.save(buf, 'PNG'); b1 = base64.b64encode(buf.getvalue()).decode()
        big = img.resize((img.size[0]*2, img.size[1]*2), Image.NEAREST)
        buf = io.BytesIO(); big.save(buf, 'PNG'); b2 = base64.b64encode(buf.getvalue()).decode()
        res[t+'_'+kind] = {'x1': b1, 'x2': b2, 'hot': hot, 'w': img.size[0], 'h': img.size[1]}
        z = img.resize((img.size[0]*4, img.size[1]*4), Image.NEAREST)
        bg.alpha_composite(z, (n*150+8, 20)); n += 1
bg.save('./sheet.png')
json.dump(res, open('./out.json','w'))
print({k: (v['w'], v['h'], v['hot']) for k, v in res.items()})
