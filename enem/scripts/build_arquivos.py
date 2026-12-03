#!/usr/bin/env python3
"""Gera data/arquivos.json: o índice de todos os arquivos usados para montar a plataforma
(aba Arquivos). Lê os PDFs e CSVs baixados do INEP na pasta de trabalho, os PDFs enviados
pela usuária e os arquivos do próprio repositório.

Uso: python3 scripts/build_arquivos.py <pasta_inep> <pasta_uploads>
  <pasta_inep>    contém pdf/ (provas e gabaritos), itens/ (ITENS_PROVA_<ano>.csv) e part<ano>.csv
  <pasta_uploads> contém os PDFs das apostas enviados na conversa
"""
import glob, json, os, re, sys
import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INEP_DL = "https://download.inep.gov.br/enem/provas_e_gabaritos/"
INEP_PAGE = "https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos"
MICRO = "https://download.inep.gov.br/microdados/microdados_enem_{}.zip"
MICRO_PAGE = "https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/enem"

def pages(p):
    try:
        with fitz.open(p) as d: return d.page_count
    except Exception: return None

def main(inep, up):
    grupos = []
    # 1-2. provas e gabaritos
    provas, gabs = [], []
    for p in sorted(glob.glob(os.path.join(inep, "pdf", "*.pdf"))):
        n = os.path.basename(p)
        m = re.match(r"(\d{4})_(PV|GB)_.*?D(\d)", n)
        if not m: continue
        y, kind, d = m.group(1), m.group(2), m.group(3)
        item = {"nome": n, "url": INEP_DL + n, "kb": round(os.path.getsize(p)/1024), "pag": pages(p), "ano": int(y)}
        if kind == "PV":
            item["desc"] = f"ENEM {y} · {d}º dia · Caderno Azul ({'Linguagens e Humanas' if d=='1' else 'Natureza e Matemática'})"
            item["uso"] = "Imagens e texto das 90 questões do dia, recortadas questão por questão."
            provas.append(item)
        else:
            item["desc"] = f"ENEM {y} · {d}º dia · Gabarito oficial (todos os cadernos)"
            item["uso"] = "Gabarito do Caderno Azul, questões anuladas e as duas versões de língua estrangeira."
            gabs.append(item)
    grupos.append({"id": "provas", "t": "Provas oficiais do INEP", "fonte": "INEP · provas e gabaritos", "link": INEP_PAGE,
                   "sobre": "Cadernos azuis de cada ano. São a fonte das imagens e do texto de todas as questões reais da plataforma.", "itens": provas})
    grupos.append({"id": "gabaritos", "t": "Gabaritos oficiais do INEP", "fonte": "INEP · provas e gabaritos", "link": INEP_PAGE,
                   "sobre": "Gabarito oficial de cada dia. A correção das questões reais vem só daqui.", "itens": gabs})
    # 3. microdados
    micro = []
    for p in sorted(glob.glob(os.path.join(inep, "itens", "ITENS_PROVA_*.csv"))):
        y = re.search(r"(\d{4})", os.path.basename(p)).group(1)
        micro.append({"nome": f"microdados_enem_{y}.zip → ITENS_PROVA_{y}.csv", "url": MICRO.format(y), "kb": round(os.path.getsize(p)/1024), "ano": int(y),
                      "desc": f"Microdados do ENEM {y} · parâmetros dos itens",
                      "uso": "Parâmetros TRI oficiais de cada questão (discriminação, dificuldade, acerto ao acaso) e habilidade da Matriz. Só este arquivo foi lido de dentro do zip."})
    for p in sorted(glob.glob(os.path.join(inep, "part*.csv"))):
        y = re.search(r"(\d{4})", os.path.basename(p)).group(1)
        micro.append({"nome": f"microdados_enem_{y}.zip → MICRODADOS_ENEM_{y}.csv (amostra)", "url": MICRO.format(y), "kb": round(os.path.getsize(p)/1024), "ano": int(y),
                      "desc": f"Microdados do ENEM {y} · respostas e notas de candidatos (amostra)",
                      "uso": "Calibração da escala de notas: a nota calculada pela plataforma foi comparada com a nota oficial desses candidatos (diferença menor que 0,1 ponto)."})
    grupos.append({"id": "microdados", "t": "Microdados do INEP", "fonte": "INEP · dados abertos", "link": MICRO_PAGE,
                   "sobre": "Base pública do INEP com os parâmetros de cada item e as respostas dos candidatos. É o que permite calcular a nota TRI como o INEP calcula.", "itens": micro})
    # 4. material enviado
    env = []
    for p in sorted(glob.glob(os.path.join(up, "*.pdf"))):
        n = re.sub(r"^[0-9a-f]{8}-", "", os.path.basename(p))
        area = "Ciências da Natureza" if "Natureza" in n else "Ciências Humanas"
        env.append({"nome": n, "kb": round(os.path.getsize(p)/1024), "pag": pages(p),
                    "desc": f"Apostas ENEM 2026 por objetos de conhecimento · {area} · Curso Edcley Teixeira",
                    "uso": "Questões inéditas, gabaritos e comentários da aba Apostas 2026 (texto, figuras e página original)."})
    grupos.append({"id": "enviados", "t": "Material enviado por você", "fonte": "Enviado na conversa",
                   "sobre": "PDFs do curso que você mandou. Por serem material do curso, ficam só dentro da plataforma (não vão para o GitHub público).", "itens": env})
    # 5. conteúdo escrito
    cont = []
    for p in sorted(glob.glob(os.path.join(ROOT, "content", "explicacoes", "*.json"))):
        d = json.load(open(p, encoding="utf-8")); n = os.path.basename(p)
        y, a = n[:-5].split("-")
        nome = {"LC": "Linguagens", "CH": "Humanas", "CN": "Natureza", "MT": "Matemática"}.get(a, a)
        cont.append({"nome": "content/explicacoes/" + n, "kb": round(os.path.getsize(p)/1024), "desc": f"Explicações ENEM {y} · {nome} · {len(d)} questões",
                     "uso": "Resposta direta, resolução completa, alternativa por alternativa, dica e fórmulas usadas."})
    f = json.load(open(os.path.join(ROOT, "content", "formulas.json"), encoding="utf-8"))
    cont.append({"nome": "content/formulas.json", "kb": round(os.path.getsize(os.path.join(ROOT, "content", "formulas.json"))/1024),
                 "desc": f"Fórmulas do ENEM · {len(f)} fórmulas", "uso": "Expressão, explicação, quando usar, pegadinhas e termos para achar as questões em que cada fórmula caiu."})
    grupos.append({"id": "conteudo", "t": "Conteúdo escrito para a plataforma", "fonte": "Escrito para o Rumo ao 800",
                   "sobre": "Explicações e fórmulas escritas questão por questão, a partir das provas e gabaritos oficiais.", "itens": cont})
    # 6. dados gerados
    desc = {"questoes.json": "Banco de questões: ano, área, matéria, gabarito e parâmetros TRI", "explicacoes.json": "Todas as explicações juntas",
            "formulas.json": "Fórmulas com a recorrência calculada", "busca.json": "Texto completo das questões, para a aba Buscar",
            "apostas.json": "Questões, comentários e questões reais relacionadas das Apostas 2026", "arquivos.json": "Este índice"}
    dados = []
    for p in sorted(glob.glob(os.path.join(ROOT, "data", "*.json"))):
        n = os.path.basename(p)
        if n.startswith("img-"):
            m = re.match(r"img-(\d{4})-d(\d)\.json", n)
            dsc = f"Imagens das questões · ENEM {m.group(1)} · {m.group(2)}º dia" if m else ("Imagens das Apostas 2026 · " + n[12:-5].replace("-fig", " · figuras"))
        else: dsc = desc.get(n, n)
        dados.append({"nome": "data/" + n, "kb": round(os.path.getsize(p)/1024), "desc": dsc})
    grupos.append({"id": "dados", "t": "Arquivos de dados da plataforma", "fonte": "Gerados pelos scripts",
                   "sobre": "O que a plataforma carrega no seu aparelho. As imagens são baixadas só quando a questão aparece.", "itens": dados})
    # 7. scripts
    sc = []
    for p in sorted(glob.glob(os.path.join(ROOT, "scripts", "*.py"))):
        doc = (open(p, encoding="utf-8").read().split('"""') + ["", ""])[1].strip().split("\n")[0].rstrip(":")
        sc.append({"nome": "scripts/" + os.path.basename(p), "kb": round(os.path.getsize(p)/1024), "desc": doc})
    grupos.append({"id": "scripts", "t": "Scripts", "fonte": "Repositório no GitHub",
                   "sobre": "Programas que baixam, recortam e montam os dados. Ficam no repositório para a plataforma poder ser refeita do zero.", "itens": sc})
    out = os.path.join(ROOT, "data", "arquivos.json")
    json.dump({"grupos": grupos}, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(sum(len(g["itens"]) for g in grupos), "arquivos em", len(grupos), "grupos")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
