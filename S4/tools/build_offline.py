"""Gera S4-offline.html: a plataforma inteira num arquivo só, que abre sem internet.
Uso: python3 tools/build_offline.py  (rode de dentro da pasta S4)"""
import os,base64,json,re,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda p:open(os.path.join(R,p),encoding='utf-8').read()
def uri(p,mime):return f'data:{mime};base64,'+base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
safe=lambda s:s.replace('</','<\\/')
h=rd('index.html')
css=rd('css/app.css')
css=re.sub(r'@font-face\{[^}]*(figtree|bricolage)[^}]*\}','',css,flags=re.I)
css=re.sub(r'url\(\.\./fonts/([\w.-]+\.woff2)\)',lambda m:f'url({uri("fonts/"+m.group(1),"font/woff2")})',css)
ob=rd('js/obras.js')
ob=re.sub(r"'obras/([\w-]+\.webp)'",lambda m:"'"+uri('obras/'+m.group(1),'image/webp')+"'",ob)
app=rd('js/app.js')
a="fetch('conteudo/aulas.json').then(r=>r.ok?r.json():{}).catch(()=>({})),"
b="fetch('conteudo/treinos.json').then(r=>r.ok?r.json():[]).catch(()=>[])"
assert a in app and b in app
app=app.replace(a,"Promise.resolve(window.S4OFF.aulas),").replace(b,"Promise.resolve(window.S4OFF.treinos)")
data='window.S4OFF={offline:true,aulas:'+rd('conteudo/aulas.json')+',treinos:'+rd('conteudo/treinos.json')+'};'
# scripts na ordem do index.html (assim um script novo entra sozinho)
srcs=re.findall(r'<script src="([^"]+)" defer></script>',h)
js=[data]+[ob if f=='js/obras.js' else app if f=='js/app.js' else rd(f) for f in srcs]
# a foto da tela (js/foto.js) carrega a biblioteca sob demanda; no arquivo off-line ela já vai junto
if 'js/foto.js' in srcs and os.path.exists('js/lib/html2canvas-pro.min.js'):js.insert(1+srcs.index('js/foto.js'),rd('js/lib/html2canvas-pro.min.js'))
h=re.sub(r'<link rel="(manifest|preload|apple-touch-icon)"[^>]*>\n?','',h)
h=h.replace('<link rel="icon" href="icons/icon.svg" type="image/svg+xml">','<link rel="icon" href="'+uri('icons/icon.svg','image/svg+xml')+'" type="image/svg+xml">')
h=h.replace('<link rel="stylesheet" href="css/app.css">','<style>'+css.replace('</','<\\/')+'</style>')
blob='<script>'+'\n;\n'.join(safe(x) for x in js)+'</script>\n'
h=re.sub(r'(<script src="[^"]+" defer></script>\s*)+',lambda m:blob,h,count=1)
assert '<script src=' not in h and 'href="css/' not in h
open(os.path.join(R,'S4-offline.html'),'w',encoding='utf-8').write(h)
print('S4-offline.html',round(len(h.encode())/1048576,2),'MB')
