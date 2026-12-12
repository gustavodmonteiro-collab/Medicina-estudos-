import json, re, sys
S = sys.argv[1]
d = json.load(open(f'{S}/enare/classified.json'))
Q28 = "Homem de 29 anos comparece a uma Unidade Básica de Saúde queixando-se de “sofrimento emocional constante” e “problemas nos relacionamentos”. Relata episódios frequentes de explosões de raiva, sensação de abandono quando os outros não respondem como ele espera e histórico de relações interpessoais intensas e instáveis, com ocorrências de lesões autoprovocadas leves (arranhões em face interna de braços) quando se sente frustrado ou rejeitado. O prontuário revela que o paciente passou por diversos serviços de saúde e abandona os acompanhamentos com frequência. Na consulta, demonstra desconfiança inicial e uma busca intensa por atenção e aprovação da médica. Não há evidências de sintomas psicóticos nem quadro compatível com transtorno de humor. Qual é o transtorno de personalidade identificado nesse caso?"  # texto revisado à mão
# Questões com figura: o texto de páginas em largura total precisou de revisão manual.
FIX_ENUN = {
    (2026, 29): 'Mulher de 67 anos procura unidade de emergência com queixa de fadiga, fraqueza e palpitação, com início há 3 dias. Encontra-se hemodinamicamente estável. Seu eletrocardiograma é apresentado na imagem a seguir. Qual é a conduta imediata para esse caso?',
    (2026, 37): 'Escolar de 5 anos, pesando 20 kg, apresenta queimaduras de 2º e 3º graus que atingem os membros inferiores (ambos integralmente), o tórax e o abdome anteriores. Abaixo o diagrama de Lund-Browder para cálculo da superfície corporal queimada. Tabela de referência para áreas variáveis (A, B e C), aos 5 anos: A 6,5%; B 4,0%; C 2,75%. No caso apresentado, qual a forma correta de administração de Ringer lactato?',
}
FIX_ALT = {(2026, 29): {'D': 'Implantar marca-passo temporário.'}, (2026, 37): {'D': '1.000 mL, administrado em 15 a 20 minutos.'}}
import os
TEMAS = json.load(open(os.path.join(os.path.dirname(__file__), 'temas-revisados.json'))) if os.path.exists(os.path.join(os.path.dirname(__file__), 'temas-revisados.json')) else {}
import glob
# Revisão manual de Clínica Médica: {id: [área, tema, comentário, flash_frente, flash_verso]}
REV = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(__file__), 'cm', 'lote*.json'))): REV.update(json.load(open(f)))
for k, v in REV.items(): TEMAS[k] = v[:2]
out = []; anul = []; img = []
FX = [('a s s o ciados', 'associados'), ('O a t e n d i m ento', 'O atendimento'), ('ﬁ', 'fi'), ('ﬂ', 'fl')]
def fx(t):
    for a, b in FX: t = t.replace(a, b)
    t = re.sub(r'[-]', '•', t)
    return re.sub(r'\s+', ' ', t).strip()
for q in d:
    if q['gabarito'] is None: anul.append(f"{q['ano']}-{q['n']}"); continue
    qid = f"{'enamed' if q['ano'] >= 2025 else 'enare'}-{q['ano']}-{q['n']:03d}"
    if q['img']: img.append(qid)
    if (q['ano'], q['n']) in FIX_ENUN: q['enunciado'] = FIX_ENUN[(q['ano'], q['n'])]
    q['alternativas'].update(FIX_ALT.get((q['ano'], q['n']), {}))
    if qid in TEMAS: q['area'], q['tema'] = TEMAS[qid]
    alts = {k: fx(v) for k, v in q['alternativas'].items()}
    if q['ano'] == 2026 and q['n'] == 28: q['enunciado'] = Q28  # linhas de largura total cortadas pela coluna
    out.append({'id': qid, **({'imagem': qid} if q['img'] else {}), 'instituicao': 'ENAMED' if q['ano'] >= 2025 else 'ENARE', 'ano': q['ano'], 'area': q['area'], 'tema': q['tema'],
                'subtema': f"Questão {q['n']}", 'enunciado': fx(q['enunciado']), 'alternativas': alts, 'gabarito': q['gabarito'],
                **({'comentario': REV[qid][2], 'flash': {'frente': REV[qid][3], 'verso': REV[qid][4]}} if qid in REV else {})})
json.dump({'fonte': 'Provas oficiais: ENARE/EBSERH 2020/21 a 2024/25 (acesso direto, caderno tipo 1) e ENAMED/INEP 2025 e 2026 (caderno 1). Gabaritos definitivos.',
           'questoes': out}, open(f'{S}/enare/enare-oficial.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'anuladas:', len(anul), 'com imagem:', len(img))
# Figuras recortadas por crop.py → um JSON separado, carregado só quando a questão aparece
import base64, io
from PIL import Image
imgs = {}
for qid in img:
    im = Image.open(f'{S}/enare/img/{qid}.jpg')
    buf = io.BytesIO(); im.save(buf, 'JPEG', quality=72, optimize=True, progressive=True)
    imgs[qid] = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()
json.dump(imgs, open(f'{S}/enare/enare-imagens.json', 'w'), separators=(',', ':'))
