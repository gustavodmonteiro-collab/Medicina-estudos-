#!/bin/bash
# uso: bash do_sheet.sh <arquivo> <n>
set -e
n=$2; f=sheets/folha$(printf %02d $n).jpg; cp "$1" $f
python3 slice_sheet.py $f $n
python3 - $n <<'PY'
import os,re,sys,json
from PIL import Image
n=int(sys.argv[1]);order=[k for k,*_ in json.load(open('ch_list.json'))];ids4=order[(n-1)*4:n*4]
ims=[Image.open(f'img/ch/ch_{k}.png') for k in ids4]
m=Image.new('RGBA',(sum(i.width for i in ims)+40,max(i.height for i in ims)),(40,40,60,255));x=0
for i in ims:m.paste(i,(x,0),i);x+=i.width+10
m.save('ch_check.png')
t=open('tpl.html').read()
ids=sorted(f[3:-4] for f in os.listdir('img/ch') if f.endswith('.png'))
t=re.sub(r'const CHIMG=\[.*?\];','const CHIMG='+str(ids).replace("'",'"')+';',t,count=1)
open('tpl.html','w').write(t);open('index.html','w').write(t.replace('{{DATA}}',open('data.js').read()))
print('folha',n,ids4,'| total com imagem:',len(ids))
PY
