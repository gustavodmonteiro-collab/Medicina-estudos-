import sys, re, json, unicodedata
S = sys.argv[1]
def norm(s): return unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()
T = {
 'cm': [
  ('Cardiologia', r'cardi|infarto|iam\b|coronar|angina|arritmi|fibrilacao atrial|flutter|taquicardia supra|bradicard|hipertens(ao|iva) arterial|\bhas\b|insuficiencia cardiaca|ecocardio|valv|estenose aortica|pericard|endocardite|eletrocardiogram|dislipidem|estatina|sacubitril|carvedilol|marca-?passo'),
  ('Infectologia', r'hiv|aids|antirretrovira|tarv|tubercul|sifilis|dengue|chikungunya|zika|malaria|leishmani|hanseni|sepse|choque septico|meningit|hepatite [bc]|antibiot|febre|infecc|parasit|esquistoss|leptospir|covid|influenza|herpes|toxoplasm|chagas'),
  ('Endocrinologia', r'diabet|insulin|glic|tireo|hipotireo|hipertireo|graves|hashimoto|cushing|addison|adrenal|suprarrenal|hipofis|prolactin|osteopor|paratireo|calcio|cetoacidose|obesidade|siadh|hiponatrem'),
  ('Pneumologia', r'dpoc|asma|pneumon|pulmon|espirometr|derrame pleural|tromboembolismo pulmonar|\btep\b|tabagis|bronqu|sarcoid|fibrose|dispneia|tosse|hipoxem|silicose|pneumoconi'),
  ('Nefrologia', r'renal|rim\b|rins|creatinin|nefr|glomerul|dialise|hipercalem|hipocalem|acido-?bas|acidose|alcalose|proteinuria|hematuria|potassio|sodio'),
  ('Gastroenterologia e Hepatologia', r'cirrose|hepat|figado|ascite|varizes|hemorragia digestiva|hematemese|melena|pancreat|doenca inflamatoria intestinal|crohn|retocolite|diarreia cronica|dispepsia|refluxo|helicobacter|esofag|celiac|ictericia|colangite|encefalopatia hepatica|bilirrub'),
  ('Hematologia', r'anemia|leucemia|linfoma|mieloma|plaquet|trombocit|hemofil|coagul|anticoag|trombose venosa|tvp\b|ferro|ferritina|falciform|talassem|hemoli|vitamina b12|hemograma|neutropen|policitemia'),
  ('Reumatologia', r'lupus|artrite|artrose|gota|reumat|espondil|vasculite|esclerodermia|sjogren|fibromialgia|polimialgia|dermatomiosite|fan\b|anti-?dna'),
  ('Neurologia', r'avc|acidente vascular|cefaleia|enxaqueca|epileps|convuls|crise convulsiva|parkinson|demencia|alzheimer|esclerose multipla|miastenia|guillain|neuropatia|delirium|ataxia|vertigem|coma\b'),
  ('Psiquiatria', r'depress|ansiedade|panico|esquizofren|bipolar|psicot|suicid|transtorno|alcool|abstinencia|delirium tremens|dependencia quimica|crack|cocaina|caps\b|atencao psicossocial|antidepressiv|benzodiazep|litio|autis|tdah|borderline|insonia'),
  ('Emergência e Terapia Intensiva', r'parada cardiorrespiratoria|pcr\b|reanimacao|choque\b|anafila|intoxicac|envenenamento|uti\b|ventilacao mecanica|intubacao|emergencia|afogamento|picada'),
  ('Dermatologia', r'dermat|pele|cutane|melanoma|carcinoma basocelular|psoriase|urticaria|acne|eczema|micose|pitiriase|escabiose'),
 ],
 'cir': [
  ('Trauma', r'trauma|acidente|atropel|colisao|queda|ferimento|arma de fogo|arma branca|atls|via aerea|glasgow|hemotorax|pneumotorax|tamponamento|fratura|choque hemorragic|politrauma|fast\b|lesao (esplenica|hepatica)|tce\b|cranioencefal|hematoma (epi|sub)dural'),
  ('Abdome Agudo', r'apendic|abdome agudo|obstrucao intestinal|suboclusao|volvo|diverticul|isquemia mesenter|perfura|peritonit|colecistite|pancreatite aguda|brida'),
  ('Cirurgia do Aparelho Digestivo', r'esofag|estomag|gastr|bariatric|obesidade|duoden|via biliar|coledoc|colelit|colecist|figado|hepat|pancrea|hipertensao porta|cancer gastrico|adenocarcinoma|polipose|gist\b|acalasia|barrett|hemorragia digestiva'),
  ('Pré e Pós-operatório', r'pre-?operatori|pos-?operatori|perioperatori|anestes|cicatriza|fio|sutura|antibioticoprofilaxia|profilaxia antibiotic|classificacao de cirurgia|contaminad|infeccao de sitio|hipertermia maligna|jejum|risco cirurgico|asa\b|deiscencia|febre pos|siadh|nutricao|tromboprofilaxia|peridural'),
  ('Hérnias e Parede Abdominal', r'hernia|hernioplastia|parede abdominal|eventracao|inguinal|umbilical'),
  ('Urologia', r'urolog|prostat|renal|rim\b|litiase urinaria|calculo renal|uretr|bexiga|testic|escroto|torcao|fimose|hidronefrose|cateter vesical|hematuria|pielonefrite|colica nefretica'),
  ('Cirurgia Vascular', r'aneurisma|vascular|arterial periferica|isquemia aguda de membro|claudica|varizes de membro|trombose venosa|tvp\b|carotida|pe diabetico|amputa|insuficiencia venosa|embolia'),
  ('Coloproctologia', r'colon|colorret|reto\b|retal|anal\b|hemorroid|fissura|fistula|abscesso perianal|cancer de reto|polipo|lynch|retossigmoid'),
  ('Cabeça e Pescoço', r'tireo|paratireo|pescoco|cervical|parotid|nodulo de tireoide|laring|traqueostomia'),
  ('Queimaduras', r'queimad|lund|parkland|superficie corporal queimada'),
  ('Oncologia Cirúrgica', r'melanoma|sarcoma|cancer de pele|mama|metastase|estadiamento|tnm'),
 ],
 'go': [
  ('Pré-natal', r'pre-?natal|gestante|primigesta|vacina.*gestac|ultrassonografia obstetric|idade gestacional|anemia na gestac|exames da gestac|hiperemese|isoimuniz|rh negativ|gemel|crescimento fetal|vitalidade fetal|cardiotocograf|doppler|sistema cardiovascular fetal|corionicidade'),
  ('Síndromes Hipertensivas da Gestação', r'pre-?eclampsia|eclampsia|hellp|hipertensao gestac|sulfato de magnesio|hipertensao cronica.*gest'),
  ('Sangramentos da Gestação', r'abortamento|aborto|ectopica|mola|doenca trofoblastica|placenta previa|descolamento|dpp\b|vasa previa|sangramento.*(gestac|gravid|semanas)|rotura uterina|hemorragia pos-?parto|atonia'),
  ('Trabalho de Parto e Parto', r'trabalho de parto|partograma|parto\b|cesarea|cesariana|forcipe|dequitacao|puerper|amamenta|apresentacao pelvica|distocia|inducao|amniotomia|prematur|rotura (prematura )?de membranas|tocoli|corticoide antenatal|leopold|bishop'),
  ('Infecções Genitais e ISTs', r'vaginose|candid|tricomon|corrimento|cervicite|clamidia|gonorr|doenca inflamatoria pelvica|\bdip\b|sifilis|hpv|herpes genital|ulcera genital|condiloma|ist\b|infeccoes sexualmente|vulvovag'),
  ('Oncologia Ginecológica e Rastreamento', r'colo uterino|colo do utero|papanicolau|citologia|colposcop|nic\b|cancer de (endometrio|ovario|vulva|colo)|endometrio|ovario.*(tumor|massa|cancer)|tumor de ovario|lesao intraepitelial|rastreamento|hiperplasia endometrial|carcinoma'),
  ('Ginecologia Endócrina', r'amenorreia|ovarios policisticos|sop\b|hiperandrogen|hirsut|puberdade|menarca|prolactina|infertilidade|ciclo menstrual|sangramento uterino anormal|miom|endometriose|adenomiose|dismenorreia|tanner|hiperplasia adrenal'),
  ('Planejamento Familiar', r'contracep|anticoncep|diu\b|dispositivo intrauterino|laqueadura|vasectomia|implante|pilula|planejamento familiar|preservativo|levonorgestrel|anticoncepcao de emergencia'),
  ('Diabetes Gestacional', r'diabetes (mellitus )?gestacional|totg|glicemia de jejum.*gest|macrossomia'),
  ('Climatério', r'climater|menopaus|fogach|terapia hormonal|osteopor'),
  ('Mastologia', r'mama|mamografia|mamari|birads|bi-rads|nodulo mamario|mastite|mastalgia|fibroadenoma|derrame papilar|brca'),
  ('Uroginecologia e Prolapso', r'incontinencia urinaria|prolapso|bexiga hiperativa|infeccao urinaria'),
 ],
 'ped': [
  ('Neonatologia', r'recem-?nascid|neonat|\brn\b|apgar|ictericia neonatal|prematur|sala de parto|reanimacao neonatal|teste do pezinho|triagem neonatal|sepse neonatal|taquipneia transitoria|membrana hialina|enterocolite|sifilis congenita|toxoplasmose congenita|dias de vida|semanas de idade gestacional'),
  ('Imunizações', r'vacin|imuniza|calendario vacinal|bcg|pentavalente|triplice viral|rotavirus|soro antirrabico|imunoglobulina'),
  ('Infecções Respiratórias', r'bronquiolite|pneumonia|laringite|crupe|epiglotite|otite|faringite|amigdalite|sinusite|coqueluche|asma|sibil|estridor|tosse|resfriado|influenza|virus sincicial'),
  ('Crescimento e Desenvolvimento', r'crescimento|desenvolvimento|marcos|estatura|baixa estatura|puberdade|tanner|curva|percentil|escore z|puericultura|velocidade de crescimento|autis'),
  ('Aleitamento e Nutrição', r'aleitamento|amamenta|leite materno|introducao alimentar|alimentacao complementar|desnutri|obesidade|sindrome metabolica|vitamina|raquitismo|anemia ferropriva|ferro|kwashiorkor|marasmo|formula infantil'),
  ('Doenças Exantemáticas', r'exantem|sarampo|rubeola|varicela|escarlatina|eritema infeccioso|roseola|kawasaki|mao-?pe-?boca|impetigo|mononucleose'),
  ('Diarreia e Desidratação', r'diarreia|desidrata|soro de reidratacao|reidratacao|gastroenterite|vomitos'),
  ('Emergências Pediátricas', r'intoxica|corpo estranho|afogamento|queimad|maus-?tratos|violencia|abuso|trauma|anafila|choque|parada cardio|\bpcr\b|picad'),
  ('Neurologia Pediátrica', r'convuls|crise febril|epileps|cefaleia|meningit|hidrocefal|paralisia cerebral|tdah|deficit de atencao|autis'),
  ('Gastroenterologia Pediátrica', r'constipa|parasitos|verminose|helmint|schistosom|intolerancia a lactose|alergia a proteina|aplv|refluxo|doenca celiaca|hepatite|colestase|dor abdominal'),
  ('Endocrinologia Pediátrica', r'diabet|hiperplasia (congenita|adrenal)|suprarrenal|hipotireo|tireo|obesidade|sindrome metabolica|puberdade precoce|baixa estatura|catarata'),
  ('Adolescência', r'adolescen|hebiatr|sigilo|transtorno alimentar|anorexia|bulimia|uso de drogas|sexualidade|contracep'),
  ('Infectologia Pediátrica', r'\bist\b|infeccoes sexualmente|uretrite|sifilis|hiv|tuberculose|dengue|febre sem sinais|osteomielite|artrite septica|escabiose|endocardite|fibrose cistica'),
  ('Cirurgia Pediátrica', r'fimose|hernia|criptorquid|estenose hipertrofica|invaginacao|apendicite|abaulamento'),
  ('Nefrologia Pediátrica', r'infeccao urinaria|itu\b|sindrome nefrotica|sindrome nefritica|glomerulonefrite|hematuria|refluxo vesicoureteral|wilms|nefroblastoma|tubular'),
  ('Cardiologia Pediátrica', r'cardiopatia|sopro|tetralogia|comunicacao interventricular|cia\b|civ\b|persistencia do canal|eisenmenger|febre reumatica|cianose'),
  ('Onco-hematologia Pediátrica', r'leucemia|linfoma|neuroblastoma|tumor|neoplasia|cancer|anemia falciforme|hemofilia|purpura|plaquetopenia|quimioterap'),
 ],
 'prev': [
  ('Epidemiologia e Bioestatística', r'incidencia|prevalencia|letalidade|mortalidade|coeficiente|taxa de|indicador|transicao (epidemiologica|demografica)|piramide etaria|endemia|epidemia|pandemia|surto|media|mediana|desvio padrao|intervalo de confianca|valor de p|bioestat|curva epidemica|anos potenciais|daly'),
  ('Estudos Epidemiológicos', r'estudo|coorte|caso-?controle|ensaio clinico|transversal|ecologico|randomiz|vies|confundi|risco relativo|odds ratio|razao de chances|nnt|metanalise|revisao sistematica|nivel de evidencia|piramide das evidencias|cego'),
  ('Testes Diagnósticos', r'sensibilidade|especificidade|valor preditivo|acuracia|curva roc|falso-?positivo|falso-?negativo|teste rapido|teste de triagem|razao de verossimilhanca|rastreamento|prevencao quaternaria|sobrediagnostico'),
  ('SUS: Princípios e Legislação', r'\bsus\b|8\.?080|8\.?142|lei organica|principios|diretrizes|universalidade|integralidade|equidade|controle social|conselho de saude|conferencia|financiamento|pacto|regionaliza|hierarquiza|politica nacional|ministerio da saude|previne brasil|portaria|constituicao'),
  ('Atenção Primária e ESF', r'atencao primaria|aps\b|estrategia saude da familia|esf\b|equipe de saude da familia|agente comunitari|acs\b|ubs\b|unidade basica|medico de familia|territorio|adscri|longitudinalidade|coordenacao do cuidado|matriciamento|nasf|e-?multi|visita domiciliar|genograma|ecomapa|abordagem familiar|metodo clinico centrado|acolhimento'),
  ('Vigilância em Saúde', r'vigilancia|notifica|surto|investigacao epidemiologica|doenca de notificacao|sinan|declaracao de obito|sim\b|sinasc|bloqueio|controle de vetor|zoonose|dengue|chikungunya|arbovirose|tuberculose|hanseniase|calendario vacinal|vacina'),
  ('Saúde do Trabalhador', r'trabalhador|ocupacion|trabalho|cat\b|acidente de trabalho|ler|dort|pneumoconiose|perda auditiva|agrotox|renast|cerest|nexo causal'),
  ('Ética Médica', r'etica|codigo de etica|sigilo|segredo|consentimento|autonomia|beneficencia|bioetic|ma noticia|cuidados paliativos|atestado|prontuario|responsabilidade|negligencia|imprudencia|impericia|terminalidade|ortotanasia|eutanasia|internacao (involuntaria|compulsoria)|direitos'),
  ('Populações Vulneráveis e Determinantes Sociais', r'situacao de rua|privad[ao]s? de liberdade|prisional|indigena|quilombola|ribeirinh|lgbt|travesti|transexual|violencia|racismo|determinantes sociais|vulnerab|desastre|inundac|equidade'),
 ],
}
AREA_KW = {
 'ped': r'lactente|crianca|recem-?nascid|neonat|pediatr|puericultura',
 'go': r'gestante|gestac|gravid|nulipara|primigesta|multipara|\bg\d+p\d|parto|puerper|menstrua|ginecolog|uter|ovari|vagin|vulv|mama\b|mamas\b|contracep|amenorr|menopaus|climater|pre-?natal|colo do utero|dismenorr',
 'cir': r'cirurg|trauma|atropel|acidente (auto|moto)|colisao|ferimento|arma de fogo|hernia|colecistectomia|apendic|laparotom|laparoscop|pos-?operatori|abdome agudo|obstrucao intestinal|queimad|fratura|hematoma|choque hemorrag|anestes|prancha rigida',
 'prev': r'equipe de saude da familia|agente comunitari|indicador|ministerio da saude|vigilancia|notifica|coordenacao|gestor|municipio|populacao|sensibilidade|especificidade|estudo\b|incidencia|prevalencia|declaracao de obito|codigo de etica|sigilo|territorio|reuniao de equipe|politica nacional|\bsus\b|matriciamento|situacao de rua',
 'psi': r'depress|ansiedade|esquizofren|bipolar|psicot|suicid|transtorno|centro de atencao psicossocial|caps\b|uso de (alcool|crack|cocaina)|tristeza|ideacao|autis|borderline|panico|delirios|alucina',
}
BLOCKS = {2020: ['cir','cm','ped','go','prev'], 2021: ['cir','cm','ped','go','prev'], 2022: ['cir','cm','ped','go','prev'],
          2023: ['cm','cir','ped','go','prev'], 2024: ['cm','cir','ped','go','prev']}
def bnd(rx):
    parts, depth, cur = [], 0, ''
    for ch in rx:
        if ch == '(': depth += 1
        if ch == ')': depth -= 1
        if ch == '|' and depth == 0: parts.append(cur); cur = ''
        else: cur += ch
    parts.append(cur)
    return '|'.join(p if p.startswith('\\b') else r'\b' + p for p in parts)
for a in T: T[a] = [(n, bnd(r)) for n, r in T[a]]
AREA_KW = {a: bnd(r) for a, r in AREA_KW.items()}
def topic(area, txt):
    best, bs = None, 0
    for nome, rx in T[area]:
        sc = len(re.findall(rx, txt))
        if sc > bs: best, bs = nome, sc
    return best
FALLBACK = {'cm': 'Emergência e Terapia Intensiva', 'cir': 'Pré e Pós-operatório', 'go': 'Pré-natal', 'ped': 'Crescimento e Desenvolvimento', 'prev': 'Atenção Primária e ESF'}
def area_enamed(enun, full):
    e = norm(enun)
    m = re.search(r'(\d+)\s*(anos|meses|dias)\b', e[:120])
    first = e[:120]
    kid = m and (m.group(2) != 'anos' or int(m.group(1)) < 12) and not re.search(r'\bha\s*\d+\s*(meses|dias)', first[:m.end()+1])
    teen = m and m.group(2) == 'anos' and 12 <= int(m.group(1)) <= 17
    sc = {a: len(re.findall(rx, e)) * 2 + len(re.findall(rx, full)) for a, rx in AREA_KW.items()}
    if sc['psi'] >= 3 and sc['psi'] >= max(sc.values()) - 1: return 'cm', 'Psiquiatria'
    if re.search(r'gestante|gestac|puerper|semanas de gestacao', e) and not re.search(r'recem-?nascid', e): return 'go', None
    if kid or re.match(r'\s*(lactente|crianca|menin[oa]|recem-?nascid|escolar|pre-?escolar|neonato|bebe|pais de|mae de)', e): return 'ped', None
    if teen and sc['go'] < 2: return 'ped', None
    sc['ped'] = 0
    sc.pop('psi')
    a = max(sc, key=sc.get)
    return (a if sc[a] > 0 else 'cm'), None
OV = {
 (2025,3):('cir','Trauma'), (2025,6):('prev','Atenção Primária e ESF'), (2025,15):('cir','Coloproctologia'), (2025,22):('cm','Neurologia'),
 (2025,23):('ped','Adolescência'), (2025,24):('cir','Abdome Agudo'), (2025,26):('cm','Infectologia'), (2025,29):('cm','Neurologia'),
 (2025,38):('cm','Gastroenterologia e Hepatologia'), (2025,46):('cm','Reumatologia'), (2025,48):('cm','Infectologia'),
 (2025,52):('ped','Crescimento e Desenvolvimento'), (2025,59):('ped','Doenças Exantemáticas'), (2025,66):('ped','Endocrinologia Pediátrica'),
 (2025,68):('go','Oncologia Ginecológica e Rastreamento'), (2025,72):('cm','Infectologia'), (2025,83):('go','Oncologia Ginecológica e Rastreamento'),
 (2025,90):('cm','Infectologia'), (2025,93):('cm','Emergência e Terapia Intensiva'), (2025,97):('ped','Endocrinologia Pediátrica'),
 (2025,57):('ped','Neurologia Pediátrica'),
 (2026,1):('cm','Pneumologia'), (2026,8):('cm','Cardiologia'), (2026,41):('cm','Emergência e Terapia Intensiva'), (2026,43):('prev','Saúde do Trabalhador'),
 (2026,46):('cm','Cardiologia'), (2026,55):('cm','Endocrinologia'), (2026,62):('prev','SUS: Princípios e Legislação'), (2026,65):('cm','Dermatologia'),
 (2026,68):('cm','Reumatologia'), (2026,72):('ped','Infectologia Pediátrica'), (2026,76):('ped','Neurologia Pediátrica'),
 (2026,91):('ped','Neurologia Pediátrica'), (2026,88):('cm','Infectologia'), (2026,90):('cm','Infectologia'), (2026,14):('ped','Adolescência'),
}
out = []; stats = {}
raw = json.load(open(f'{S}/enare/raw.json'))
for y, qs in raw.items():
    y = int(y)
    for q in qs:
        full = norm(q['enunciado'] + ' ' + ' '.join(q['alternativas'].values()))
        if y in BLOCKS: area, tema = BLOCKS[y][(q['n'] - 1) // 20], None
        else: area, tema = area_enamed(q['enunciado'], full)
        tema = tema or topic(area, norm(q['enunciado'])) or topic(area, full) or FALLBACK[area]
        area, tema = OV.get((y, q['n']), (area, tema))
        q.update(ano=y, area=area, tema=tema)
        out.append(q)
json.dump(out, open(f'{S}/enare/classified.json', 'w'), ensure_ascii=False)
from collections import Counter
print(Counter((q['area']) for q in out if q['ano'] >= 2025))
c = Counter((q['area'], q['tema']) for q in out)
for k, v in sorted(c.items()): print(v, k)
