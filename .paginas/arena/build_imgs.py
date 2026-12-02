"""Recorta figuras dos slides e gera atlas_img.js com áreas tocáveis (em % da imagem)."""
import json, os
from PIL import Image, ImageDraw, ImageFont

B = "/tmp/claude-0/-home-user-Medicina-estudos-/8acad789-108f-5127-95d0-efc1b4287c74/scratchpad/slides/big/"
OUT = "/tmp/claude-0/-home-user-Medicina-estudos-/8acad789-108f-5127-95d0-efc1b4287c74/scratchpad/arena/img/"
os.makedirs(OUT, exist_ok=True)

def save(im, name, maxw=1000):
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.convert("RGB").save(OUT + name, quality=82, optimize=True)
    return im.size

def crop(img, box):  # box em % da imagem
    W, H = img.size
    return img.crop((round(box[0] * W / 100), round(box[1] * H / 100), round(box[2] * W / 100), round(box[3] * H / 100)))

def remap(r, box):  # rect em % da imagem original -> % do recorte
    x0, y0, x1, y1 = box
    return [round((r[0] - x0) / (x1 - x0) * 100, 1), round((r[1] - y0) / (y1 - y0) * 100, 1),
            round((r[2] - x0) / (x1 - x0) * 100, 1), round((r[3] - y0) / (y1 - y0) * 100, 1)]

E = {}

# ---------- simetria ----------
im = Image.open(B + "c_sim.png"); size = save(im, "sim.jpg")
E["sim"] = dict(img="sim.jpg", size=size, masks=[],
    tags=[[2, 2, "Icosaédrica"], [56, 2, "Helicoidal"], [2, 88, "ex.: adenovírus"], [56, 88, "ex.: vírus da raiva"]],
    rects={"ico": [[0, 0, 51, 100]], "hel": [[54, 0, 100, 100]]})

# ---------- envelopado (slide Introdução) x não envelopado (slide Hepatite A) ----------
a = Image.open(B + "c_env.png"); b = Image.open(B + "c_hav.png")
h = 460
a2 = a.resize((round(a.width * h / a.height), h)); b2 = b.resize((round(b.width * h / b.height), h))
gap = 40
comp = Image.new("RGB", (a2.width + gap + b2.width, h), "white")
comp.paste(a2, (0, 0)); comp.paste(b2, (a2.width + gap, 0))
W = comp.width; fa = a2.width / W * 100; fb0 = (a2.width + gap) / W * 100; fb = b2.width / W * 100
def LA(r): return [round(r[0] * fa / 100, 1), r[1], round(r[2] * fa / 100, 1), r[3]]
def LB(r): return [round(fb0 + r[0] * fb / 100, 1), r[1], round(fb0 + r[2] * fb / 100, 1), r[3]]
size = save(comp, "estr.jpg")
E["estr"] = dict(img="estr.jpg", size=size, masks=[LB([0, 0, 22, 100]), LB([25, 0, 80, 12]), LB([84, 28, 100, 42])],
    tags=[[1, 1, "Envelopado (slide: Envelope viral)"], [round(fb0, 1), 1, "Não envelopado (slide: Hepatite A)"]],
    rects={"env": [LA([71, 32, 81, 45]), LA([71, 60, 81, 75])], "gp": [LA([60, 2, 73, 12]), LA([80, 46, 97, 58]), LA([62, 88, 75, 99])],
           "cap": [LA([6, 28, 28, 72])], "gen": [LA([30, 36, 63, 72])], "nu": [LB([24, 8, 100, 100])]})

# ---------- influenza (slide Proteínas virais) ----------
im = Image.open(B + "c_flu.png"); size = save(im, "flu.jpg")
E["flu"] = dict(img="flu.jpg", size=size,
    masks=[[13, 2, 39, 10], [0, 14, 31, 23], [83, 56, 100, 64], [77, 66, 99, 75], [1, 82, 37, 92], [69, 80, 100, 94]],
    tags=[],
    rects={"ha": [[19, 23, 31, 33], [24, 37, 35, 46], [52, 74, 59, 86], [53, 9, 62, 19]],
           "na": [[64, 67, 74, 79], [63, 7, 72, 16], [29, 6, 37, 15]],
           "seg": [[50, 30, 72, 62]], "cap": [[38, 63, 52, 73]], "env": [[27, 47, 38, 66]]})

# ---------- HIV (slide Classificação e morfologia) ----------
im = Image.open(B + "c_hiv.png"); box = [3, 9, 100, 100]; c = crop(im, box); size = save(c, "hiv.jpg")
R = lambda rs: [remap(r, box) for r in rs]
E["hiv"] = dict(img="hiv.jpg", size=size, masks=[],
    tags=[[72, 37, "gp120"], [55, 44, "gp41"], [50, 16, "envelope"], [1, 28, "matriz p17"], [9, 61, "capsídeo p24"], [22, 34, "RNA + TR, IN, PR"]],
    rects={"gp120": R([[70, 43, 83, 57], [73, 24, 83, 34], [55, 68, 67, 79]]), "gp41": R([[64, 47, 71, 55]]),
           "env": R([[47, 17, 64, 40]]), "mat": R([[3, 36, 9, 64], [14, 66, 50, 72]]),
           "cap": R([[10, 30, 19, 58]]), "core": R([[20, 38, 46, 62]])})

# ---------- ciclo do HIV (slide Ciclo de replicação) ----------
im = Image.open(B + "c_cyc.png"); size = save(im, "hivciclo.jpg")
E["hivc"] = dict(img="hivciclo.jpg", size=size,
    masks=[[16, 11, 28, 16], [31, 19, 52, 25], [36, 36, 42, 41], [44, 37, 57, 42], [8, 47, 15, 52], [33, 53, 38, 58], [14, 62, 23, 67],
           [30, 69, 43, 77], [36, 80, 46, 85], [11, 83, 23, 92], [44, 92, 61, 99], [53, 71, 66, 76], [57, 55, 67, 60], [73, 55, 91, 62],
           [71, 75, 86, 79], [71, 18, 81, 26]],
    tags=[],
    rects={"gp": [[2, 14, 22, 45]], "lig": [[25, 40, 42, 56]], "rt": [[17, 62, 36, 82]], "int": [[30, 83, 70, 99]],
           "prot": [[58, 58, 69, 71]], "bud": [[58, 28, 80, 55]], "novo": [[80, 8, 99, 43]]})

# ---------- CD4 x carga viral (slide Fisiopatogenia) ----------
im = Image.open(B + "c_cd4.png"); size = save(im, "cd4.jpg")
E["cd4"] = dict(img="cd4.jpg", size=size,
    masks=[[10, 0, 21, 10], [28, 0, 52, 13], [40, 22, 61, 30], [69, 11, 83, 26], [61, 35, 78, 46], [80, 3, 90, 10]],
    tags=[],
    rects={"aguda": [[18, 12, 30, 22]], "assint": [[28, 23, 72, 32]], "oport": [[73, 9, 86, 22]],
           "cd4": [[14, 12, 20, 48], [31, 40, 48, 56], [50, 52, 80, 84]], "rna": [[29, 60, 70, 69], [77, 22, 86, 55]]})

# ---------- hepatite B (slide Partícula de Dane) ----------
im = Image.open(B + "c_hbv.png"); box = [0, 10, 75, 100]; c = crop(im, box); size = save(c, "hbv.jpg")
R = lambda rs: [remap(r, box) for r in rs]
E["hbv"] = dict(img="hbv.jpg", size=size,
    masks=R([[0, 39, 16, 48], [11, 53, 17, 59], [0, 64, 17, 74], [53, 32, 64, 42], [57, 49, 67, 59], [53, 65, 72, 75], [43, 88, 63, 99], [28, 94, 43, 100], [27, 11, 47, 18]]),
    tags=[],
    rects={"hbs": R([[28, 20, 46, 29], [28, 80, 46, 90], [47, 40, 54, 60], [19, 40, 26, 60]]),
           "hbc": R([[27.5, 40, 30.5, 66], [42, 40, 45, 66], [30, 36.5, 42, 41.5], [30, 66, 42, 71]]),
           "dna": R([[31, 43, 41, 53]]), "pol": R([[33, 55, 38.5, 62]])})

# ---------- as hepatites (figuras dos slides de cada uma) ----------
cells = [("A", "c_hav.png"), ("B", "c_hbv.png"), ("C", "c_hcv.png"), ("D", "c_hdv.png")]
cw, ch = 300, 300
grid = Image.new("RGB", (cw * 3, ch * 2), "white")
d = ImageDraw.Draw(grid)
for i, (k, f) in enumerate(cells):
    im = Image.open(B + f)
    if k == "B":
        im = crop(im, [17, 18, 55, 92])
    im.thumbnail((cw - 30, ch - 30))
    x = (i % 3) * cw + (cw - im.width) // 2; y = (i // 3) * ch + (ch - im.height) // 2
    grid.paste(im, (x, y))
# célula E: sem figura nos slides
ex, ey = 1 * cw, 1 * ch
d.rounded_rectangle([ex + 30, ey + 30, ex + cw - 30, ey + ch - 30], radius=24, outline=(160, 170, 160), width=3)
try:
    f1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 96)
    f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
except Exception:
    f1 = f2 = ImageFont.load_default()
d.text((ex + cw // 2, ey + ch // 2 - 20), "?", fill=(140, 150, 140), font=f1, anchor="mm")
d.text((ex + cw // 2, ey + ch // 2 + 70), "sem figura nos slides", fill=(120, 120, 120), font=f2, anchor="mm")
size = save(grid, "hep.jpg")
def cell(i):
    x = (i % 3) * 100 / 3; y = (i // 3) * 50
    return [round(x + 1, 1), round(y + 1, 1), round(x + 100 / 3 - 1, 1), round(y + 49, 1)]
E["hep"] = dict(img="hep.jpg", size=size, masks=[[1, 1, 32, 12], [66, 1, 79, 10], [58, 5, 66, 28], [52, 33, 66, 40]],
    tags=[[cell(0)[0] + 1, cell(0)[1] + 1, "A"], [cell(1)[0] + 1, cell(1)[1] + 1, "B"], [cell(2)[0] + 1, cell(2)[1] + 1, "C"],
          [cell(3)[0] + 1, cell(3)[1] + 1, "D"], [cell(4)[0] + 1, cell(4)[1] + 1, "E"]],
    rects={"A": [cell(0)], "B": [cell(1)], "C": [cell(2)], "D": [cell(3)], "E": [cell(4)]})

# ---------- ciclo da malária (figura do resumo) ----------
im = Image.open(B + "c_mal.png"); size = save(im, "malaria.jpg", 1100)
E["mal"] = dict(img="malaria.jpg", size=size,
    masks=[[52, 10, 72, 20.5], [82, 18, 99.5, 27.5], [16, 20, 38, 27.5], [10, 29.5, 35, 38], [43.5, 27, 61, 36], [62, 39, 84.5, 47.5],
           [6.5, 42, 30, 49], [8.5, 52, 34, 59], [10.5, 61.5, 34, 70.5], [48.5, 65, 71, 75.5], [76, 72, 98, 82.5], [33, 83, 50, 92.5], [52, 87, 76.5, 96.5],
           [50.5, 21, 59, 27], [25, 71, 31, 77], [50, 59, 57, 65]],
    tags=[],
    rects={"spz": [[67, 2, 78, 10]], "hep": [[77, 3, 88, 16.5]], "fig": [[61, 20, 83, 37]], "esq": [[86, 29, 99, 41]],
           "mzl": [[82, 43, 96, 57]], "hem": [[58, 51, 71, 64]], "tro": [[88, 65, 99, 72.5]], "ros": [[79, 86, 97, 99]],
           "pic1": [[38, 13, 50, 26]], "pic3": [[29.5, 70, 41, 82]], "mosq": [[33, 41, 54, 57]]})

open("/tmp/claude-0/-home-user-Medicina-estudos-/8acad789-108f-5127-95d0-efc1b4287c74/scratchpad/arena/img_meta.json", "w").write(json.dumps(E, ensure_ascii=False))
for k, v in E.items():
    print(k, v["img"], v["size"], os.path.getsize(OUT + v["img"]) // 1024, "KB")
