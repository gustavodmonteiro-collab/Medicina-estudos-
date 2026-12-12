import json, re, sys
S = sys.argv[1]
d = json.load(open(f'{S}/enare/classified.json'))
Q28 = "Homem de 29 anos comparece a uma Unidade Básica de Saúde queixando-se de “sofrimento emocional constante” e “problemas nos relacionamentos”. Relata episódios frequentes de explosões de raiva, sensação de abandono quando os outros não respondem como ele espera e histórico de relações interpessoais intensas e instáveis, com ocorrências de lesões autoprovocadas leves (arranhões em face interna de braços) quando se sente frustrado ou rejeitado. O prontuário revela que o paciente passou por diversos serviços de saúde e abandona os acompanhamentos com frequência. Na consulta, demonstra desconfiança inicial e uma busca intensa por atenção e aprovação da médica. Não há evidências de sintomas psicóticos nem quadro compatível com transtorno de humor. Qual é o transtorno de personalidade identificado nesse caso?"  # texto revisado à mão
out = []; anul = []; img = []
FX = [('a s s o ciados', 'associados'), ('O a t e n d i m ento', 'O atendimento'), ('ﬁ', 'fi'), ('ﬂ', 'fl')]
def fx(t):
    for a, b in FX: t = t.replace(a, b)
    t = re.sub(r'[-]', '•', t)
    return re.sub(r'\s+', ' ', t).strip()
for q in d:
    if q['gabarito'] is None: anul.append(f"{q['ano']}-{q['n']}"); continue
    if q['img']: img.append(f"{q['ano']}-{q['n']}"); continue
    alts = {k: fx(v) for k, v in q['alternativas'].items()}
    if q['ano'] == 2026 and q['n'] == 28: q['enunciado'] = Q28  # linhas de largura total cortadas pela coluna
    out.append({'id': f"{'enamed' if q['ano'] >= 2025 else 'enare'}-{q['ano']}-{q['n']:03d}", 'instituicao': 'ENAMED' if q['ano'] >= 2025 else 'ENARE', 'ano': q['ano'], 'area': q['area'], 'tema': q['tema'],
                'subtema': f"Questão {q['n']}", 'enunciado': fx(q['enunciado']), 'alternativas': alts, 'gabarito': q['gabarito']})
json.dump({'fonte': 'Provas oficiais: ENARE/EBSERH 2020/21 a 2024/25 (acesso direto, caderno tipo 1) e ENAMED/INEP 2025 e 2026 (caderno 1). Gabaritos definitivos.',
           'questoes': out}, open(f'{S}/enare/enare-oficial.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'anuladas:', len(anul), 'com imagem:', len(img), img)
