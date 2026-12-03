"""Recorta uma folha 2x2 do Gemini: tira divisórias, a legenda embaixo e o fundo branco.
uso: python3 slice_sheet.py folha.jpg N   (N = número da folha, 1 a 16)"""
import sys,json
import numpy as np
from PIL import Image
order=[k for k,*_ in json.load(open('ch_list.json'))]
path,n=sys.argv[1],int(sys.argv[2]);ids=order[(n-1)*4:n*4]
im=Image.open(path).convert('RGB');W,H=im.size
for q,cid in enumerate(ids):
    x0,y0=(q%2)*W//2,(q//2)*H//2;m=int(W*0.012)
    c=im.crop((x0+m,y0+m,x0+W//2-m,y0+H//2-m));a=np.asarray(c).astype(int)
    ink=(a.min(axis=2)<215)            # pixels não-brancos
    rows=ink.sum(axis=1)>2;h=len(rows)
    # de baixo para cima: pula a legenda (bloco de texto) e o vão até o personagem
    cut=h;r=h-1
    while r>0 and not rows[r]: r-=1
    top_txt=r
    while r>3 and (rows[r] or rows[r-1] or rows[r-2] or rows[r-3]): r-=1   # bloco da legenda (tolera falhas de 3 linhas)
    gap=0;rr=r
    while rr>0 and not rows[rr]: rr-=1;gap+=1
    if top_txt>h*0.72 and (top_txt-r)<h*0.12 and gap>=6: cut=r+1  # só corta se parecer legenda
    a=a[:cut];ink=ink[:cut]
    ys,xs=np.where(ink)
    if not len(ys): print(cid,'vazio');continue
    pad=6;y1,y2=max(0,ys.min()-pad),min(a.shape[0],ys.max()+pad);x1,x2=max(0,xs.min()-pad),min(a.shape[1],xs.max()+pad)
    a=a[y1:y2,x1:x2]
    # fundo branco → transparente (borda suave)
    wmin=a.min(axis=2);alpha=np.clip((250-wmin)*255/40,0,255)
    # só remove o branco ligado à borda: preenchimento a partir das bordas
    from collections import deque
    bg=np.zeros(wmin.shape,bool);dq=deque()
    for y in range(wmin.shape[0]):
        for x in (0,wmin.shape[1]-1): dq.append((y,x))
    for x in range(wmin.shape[1]):
        for y in (0,wmin.shape[0]-1): dq.append((y,x))
    while dq:
        y,x=dq.popleft()
        if bg[y,x] or wmin[y,x]<232: continue
        bg[y,x]=True
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<wmin.shape[0] and 0<=nx<wmin.shape[1] and not bg[ny,nx]: dq.append((ny,nx))
    A=np.where(bg,alpha,255).astype(np.uint8)
    out=Image.fromarray(np.dstack([a.astype(np.uint8),A]),'RGBA')
    bb=Image.fromarray((A>60).astype(np.uint8)*255).getbbox()
    if bb: out=out.crop(bb)
    s=260/max(out.size);out=out.resize((round(out.width*s),round(out.height*s)),Image.LANCZOS)
    out.save(f'img/ch/ch_{cid}.png',optimize=True);print(cid,out.size)
