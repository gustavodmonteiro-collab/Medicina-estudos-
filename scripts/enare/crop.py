# Recorta a figura de cada questão com imagem (JPEG) a partir dos PDFs oficiais
import sys, pdfplumber
S = sys.argv[1]
# (ano, n): (página 0-based, filtro de imagens: 'all' | 'left' | 'right')
ALVOS = {(2020,21):(4,'all'),(2021,22):(6,'all'),(2021,61):(17,'all'),(2022,21):(6,'left'),(2022,22):(6,'right'),
 (2023,16):(4,'all'),(2023,81):(20,'all'),(2023,88):(22,'all'),(2024,95):(18,'all'),(2025,5):(2,'all'),(2025,53):(13,'all'),
 (2025,96):(24,'all'),(2026,29):(8,'all'),(2026,37):(11,'all'),(2026,52):(14,'all'),(2026,53):(15,'all'),(2026,67):(18,'all'),
 (2026,75):(20,'all'),(2026,81):(21,'all'),(2026,89):(23,'all')}
pdfs = {}
for (y, n), (pg, f) in ALVOS.items():
    pdf = pdfs.setdefault(y, pdfplumber.open(f'{S}/enare/pdf/{y}-prova.pdf'))
    p = pdf.pages[pg]
    ims = [i for i in p.images if i['width'] > 60 and i['height'] >= 80]
    mid = p.width / 2
    if f == 'left': ims = [i for i in ims if i['x0'] < mid]
    if f == 'right': ims = [i for i in ims if i['x0'] >= mid - 20]
    x0 = max(0, min(i['x0'] for i in ims) - 4); x1 = min(p.width, max(i['x1'] for i in ims) + 4)
    t = max(0, min(i['top'] for i in ims) - 4); b = min(p.height, max(i['bottom'] for i in ims) + 4)
    im = p.crop((x0, t, x1, b)).to_image(resolution=170).original.convert('RGB')
    if im.width > 1000: im = im.resize((1000, round(im.height * 1000 / im.width)))
    out = f'{S}/enare/img/{"enamed" if y >= 2025 else "enare"}-{y}-{n:03d}.jpg'
    im.save(out, quality=78, optimize=True)
    print(out.split('/')[-1], im.size)
