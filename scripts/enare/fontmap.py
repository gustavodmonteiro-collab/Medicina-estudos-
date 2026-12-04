# Extrai as fontes embutidas e monta mapa glyphID -> caractere usando a tabela cmap
import sys, io, json, pypdf
from fontTools.ttLib import TTFont
r = pypdf.PdfReader(sys.argv[1])
maps = {}
seen = set()
for p in r.pages:
    res = p.get('/Resources') or {}
    fonts = res.get('/Font') or {}
    for k, ref in fonts.items():
        f = ref.get_object()
        name = str(f.get('/BaseFont'))
        if name in seen: continue
        seen.add(name)
        desc = None
        if f.get('/DescendantFonts'):
            d = f['/DescendantFonts'][0].get_object(); desc = d.get('/FontDescriptor')
        else:
            desc = f.get('/FontDescriptor')
        if not desc: continue
        desc = desc.get_object()
        ff = desc.get('/FontFile2')
        if not ff: continue
        data = ff.get_object().get_data()
        try:
            tt = TTFont(io.BytesIO(data))
        except Exception as e:
            print(name, 'erro', e); continue
        cmap = tt.getBestCmap() or {}
        order = tt.getGlyphOrder()
        inv = {}
        for uni, gname in cmap.items():
            gid = order.index(gname)
            inv.setdefault(gid, chr(uni))
        print(name, f.get('/Encoding'), 'glyphs', len(order), 'cmap', len(cmap), 'hasToUnicode', bool(f.get('/ToUnicode')))
        maps[name] = inv
json.dump({k: {str(g): c for g, c in v.items()} for k, v in maps.items()}, open(sys.argv[2], 'w'), ensure_ascii=False)
