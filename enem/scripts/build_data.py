#!/usr/bin/env python3
"""Gera enem/data/questoes.json a partir do banco público de questões do ENEM
(github.com/yunger7/enem-api, pasta public/<ano>/questions/*/details.json).

Uso: python3 build_data.py <caminho/para/enem-api/public> <saida.json>

Cada questão é "codificada" num formato compacto:
  id   identificador único  (ex.: "2019-136" ou "2019-1-ingles")
  y    ano da prova
  n    número da questão no caderno
  a    área: L (Linguagens), H (Humanas), N (Natureza), M (Matemática)
  s    matéria (Física, Química, Biologia, História, Geometria, ...)
  lg   idioma da língua estrangeira (ingles/espanhol) ou ausente
  c    texto-base (markdown, com imagens)
  i    comando da questão
  o    lista de alternativas [texto, imagem|null]
  r    índice da alternativa correta (0=A ... 4=E)
"""
import glob, json, os, re, sys, unicodedata

AREA = {"linguagens": "L", "ciencias-humanas": "H", "ciencias-natureza": "N", "matematica": "M"}

def norm(t):
    t = unicodedata.normalize("NFD", t.lower())
    return "".join(ch for ch in t if unicodedata.category(ch) != "Mn")

# Palavras-chave por matéria (pesos simples). Classificação automática:
# boa o bastante para filtrar treinos; pode ser refinada manualmente depois.
KW = {
    "N": {
        "Física": ["velocidade", "aceleracao", "forca", "energia cinetica", "potencial", "corrente eletrica",
                    "resistor", "tensao", "voltagem", "circuito", "onda", "frequencia", "lente", "espelho",
                    "refracao", "reflexao", "calor", "temperatura", "termica", "pressao", "empuxo", "atrito",
                    "massa", "gravidade", "newton", "joule", "watt", "luz", "som", "campo magnetico", "ima",
                    "eletrico", "potencia", "radiacao", "movimento", "trajetoria", "km/h", "m/s", "kwh",
                    "dilatacao", "lampada", "motor", "fusivel", "inercia", "colisao", "optica"],
        "Química": ["reacao", "molecula", "atomo", "ions", "ionic", "acido", "ph", "oxidacao", "reducao",
                     "eletrolise", "pilha", "composto", "ligacao", "organico", "carbono", "solucao",
                     "concentracao", "mol", "g/mol", "elemento quimico", "estequiometr", "combustao",
                     "isomer", "polimero", "funcao organica", "hidrocarboneto", "equilibrio quimico",
                     "titulacao", "sais", "precipit", "catalis", "entalpia", "radioativ", "ester", "alcool",
                     "cloro", "sodio", "oxigenio", "hidrogenio", "nitrogenio", "enxofre", "metal",
                     "formula estrutural", "quimic"],
        "Biologia": ["celula", "gene", "dna", "rna", "proteina", "enzima", "especie", "evolucao", "ecossistema",
                     "cadeia alimentar", "bacteria", "virus", "fungo", "planta", "animal", "organismo",
                     "doenca", "vacina", "sangue", "hormonio", "fotossintese", "respiracao celular",
                     "mitocondria", "cromossomo", "heranca", "alelo", "biodiversidade", "populacao de",
                     "predador", "parasita", "mosquito", "imunolog", "anticorpo", "tecido", "orgao",
                     "seres vivos", "selecao natural", "bioma", "nutriente", "glicose", "insulina",
                     "reproducao", "embriao", "microrganismo", "infeccao", "biolog", "genetic"],
    },
    "H": {
        "História": ["seculo", "imperio", "colonial", "colonia", "escravid", "republica", "revolucao",
                     "guerra", "ditadura", "regime militar", "vargas", "monarquia", "idade media", "feudal",
                     "medieval", "renascimento", "iluminismo", "independencia", "abolicao", "getulio",
                     "antiguidade", "grecia antiga", "roma", "cruzada", "reforma protestante",
                     "absolutismo", "nazismo", "fascismo", "guerra fria", "historiador", "historic",
                     "periodo", "jesuita", "bandeirante", "cabanagem", "canudos", "dom pedro"],
        "Geografia": ["clima", "relevo", "urbaniz", "cidade", "territorio", "regiao", "agricultura",
                      "agronegocio", "industria", "globalizacao", "migracao", "populacao", "demograf",
                      "bacia hidrografica", "rio", "solo", "erosao", "vegetacao", "bioma", "cartograf",
                      "mapa", "escala", "latitude", "longitude", "fuso", "placas tectonicas", "espaco geografico",
                      "paisagem", "metropole", "desmatamento", "ambiental", "energia", "matriz energetica",
                      "geograf", "precipitacao", "chuva", "massa de ar", "transporte", "fronteira"],
        "Filosofia": ["filosof", "platao", "aristoteles", "socrates", "kant", "descartes", "hobbes",
                      "locke", "rousseau", "maquiavel", "nietzsche", "hume", "etica", "moral", "razao",
                      "metafisica", "conhecimento", "verdade", "virtude", "sartre", "spinoza", "agostinho",
                      "tomas de aquino", "epicuro", "estoic", "existencia", "liberdade"],
        "Sociologia": ["sociedade", "social", "durkheim", "weber", "marx", "cultura", "trabalho",
                       "capitalismo", "desigualdade", "cidadania", "direitos", "movimentos sociais",
                       "identidade", "genero", "racismo", "preconceito", "classe", "consumo", "midia",
                       "bauman", "bourdieu", "sociolog", "politica", "democracia", "estado", "etnia",
                       "indigena", "quilombola"],
    },
    "M": {
        "Geometria": ["area", "areas", "volume", "perimetro", "triangulo", "retangulo", "quadrado", "circulo",
                      "circunferencia", "raio", "diametro", "cilindro", "cone", "esfera", "piramide",
                      "prisma", "cubo", "angulo", "poligono", "hexagono", "trapezio", "paralelepipedo",
                      "pitagoras", "seno", "cosseno", "tangente", "trigonometr", "plano cartesiano",
                      "vista superior", "projecao", "semelhanca", "m2", "m³", "m²", "cm²", "cm³", "aresta",
                      "vertice", "face", "solido", "geometr", "reta", "coordenadas"],
        "Estatística e Probabilidade": ["media", "mediana", "moda", "desvio padrao", "variancia", "probabilidade",
                                        "grafico", "tabela", "frequencia", "estatistic", "pesquisa",
                                        "amostra", "sorteio", "chance", "aleatori", "dados", "percentual"],
        "Análise Combinatória": ["combinac", "permutac", "arranjo", "anagrama", "maneiras distintas",
                                 "modos diferentes", "quantas formas", "possibilidades", "fatorial"],
        "Funções e Álgebra": ["funcao", "equacao", "grafico da funcao", "exponencial", "logaritm",
                              "polinomio", "parabola", "quadratica", "afim", "linear", "progressao",
                              "aritmetica", "geometrica", "pa ", "pg ", "sistema", "inequacao", "matriz",
                              "crescimento", "f(x)", "variavel"],
        "Aritmética e Proporção": ["razao", "proporcao", "porcentagem", "%", "juros", "desconto", "regra de tres",
                                   "escala", "fracao", "decimal", "divisao", "multiplo", "divisor", "mmc", "mdc",
                                   "unidade de medida", "litro", "conversao", "preco", "custo", "lucro",
                                   "salario", "valor", "notacao cientifica", "potencia de 10"],
    },
    "L": {
        "Literatura": ["poema", "poeta", "verso", "estrofe", "romance", "narrador", "personagem",
                       "modernismo", "romantismo", "realismo", "barroco", "arcadismo", "simbolismo",
                       "parnasian", "literar", "conto", "cronica", "machado de assis", "drummond",
                       "clarice", "guimaraes rosa", "lirico", "soneto", "eu lirico", "obra"],
        "Artes": ["arte", "artista", "pintura", "escultura", "obra de arte", "museu", "musica",
                  "danca", "teatro", "cinema", "fotografia", "instalacao", "vanguarda", "performance",
                  "grafite", "exposicao", "tela", "estetic"],
        "Educação Física": ["esporte", "atividade fisica", "exercicio", "corpo", "futebol", "atleta",
                            "jogo", "ginastica", "capoeira", "lutas", "sedentar", "saude", "olimpiad"],
        "Gramática e Linguística": ["variacao linguistica", "norma-padrao", "norma padrao", "linguistic",
                                    "gramatic", "pronome", "verbo", "conjuncao", "coesao", "regionalismo",
                                    "dialeto", "oralidade", "funcao da linguagem", "metalinguagem",
                                    "conativa", "referencial", "fatica", "emotiva", "neologismo", "sintax",
                                    "concordancia", "pontuacao", "palavra", "expressao", "termo"],
        "Interpretação e Gêneros Textuais": [],
    },
}
DEFAULT = {"N": "Biologia", "H": "Geografia", "M": "Aritmética e Proporção", "L": "Interpretação e Gêneros Textuais"}


_RX = {}


def _rx(w):
    if w not in _RX:
        pre = r"\b" if w[0].isalnum() else ""
        _RX[w] = re.compile(pre + re.escape(w))
    return _RX[w]


def classify(area, lang, text):
    if area == "L" and lang:
        return "Inglês" if lang == "ingles" else "Espanhol"
    t = norm(text)
    best, score = None, 0
    for subj, words in KW[area].items():
        s = sum(len(_rx(w).findall(t)) for w in words)
        if s > score:
            best, score = subj, s
    if area == "L" and score < 2:
        return DEFAULT["L"]
    return best or DEFAULT[area]


def clean(s):
    s = (s or "").replace("\r", "")
    s = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", s)  # caracteres de controle soltos no PDF
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def main(src, out):
    qs = []
    for f in sorted(glob.glob(os.path.join(src, "*", "questions", "*", "details.json"))):
        q = json.load(open(f, encoding="utf-8"))
        area = AREA[q["discipline"]]
        lang = q.get("language")
        alts = [[clean(a.get("text")), a.get("file")] for a in q["alternatives"]]
        r = "ABCDE".index(q["correctAlternative"])
        ctx, intro = clean(q.get("context")), clean(q.get("alternativesIntroduction"))
        full = " ".join([ctx, intro] + [a[0] for a in alts])
        item = {
            "id": f'{q["year"]}-{q["index"]}' + (f"-{lang}" if lang else ""),
            "y": q["year"], "n": q["index"], "a": area,
            "s": classify(area, lang, full),
            "c": ctx, "i": intro, "o": alts, "r": r,
        }
        if lang:
            item["lg"] = lang
        qs.append(item)
    qs.sort(key=lambda x: (x["y"], x["n"], x.get("lg", "")))
    with open(out, "w", encoding="utf-8") as fh:
        json.dump({"fonte": "ENEM/INEP via github.com/yunger7/enem-api", "total": len(qs), "questoes": qs},
                  fh, ensure_ascii=False, separators=(",", ":"))
    from collections import Counter
    print(len(qs), "questões")
    for k, v in sorted(Counter((x["a"], x["s"]) for x in qs).items()):
        print(" ", k, v)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
