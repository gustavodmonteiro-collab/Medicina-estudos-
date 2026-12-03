import sys,numpy as np
from PIL import Image
from collections import deque
for cid in sys.argv[1:]:
    p=f'img/ch/ch_{cid}.png';a=np.asarray(Image.open(p)).copy();w=(a[:,:,:3].min(axis=2)>238)&(a[:,:,3]>0)
    H,W=w.shape;seen=np.zeros_like(w);n=0
    for y in range(H):
        for x in range(W):
            if w[y,x] and not seen[y,x]:
                comp=[];dq=deque([(y,x)]);seen[y,x]=1
                while dq:
                    cy,cx=dq.popleft();comp.append((cy,cx))
                    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                        ny,nx=cy+dy,cx+dx
                        if 0<=ny<H and 0<=nx<W and w[ny,nx] and not seen[ny,nx]:seen[ny,nx]=1;dq.append((ny,nx))
                if len(comp)>250:
                    n+=1
                    for cy,cx in comp:a[cy,cx,3]=0
    Image.fromarray(a).save(p);print(cid,'buracos brancos removidos:',n)
