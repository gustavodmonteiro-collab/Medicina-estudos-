"""Gera a versão narrada de 1 minuto.

Duas fontes de voz:
  * gravação própria (recomendado): GRAVACAO_DIR=gravacao python build_narrado.py
      a pasta deve ter cena1.* ... cena7.* (m4a, mp3, wav, ogg...), cada uma com as
      falas daquela cena lidas na ordem e separadas por ~2 s de silêncio.
  * voz sintética Kokoro: KOKORO_DIR=/caminho/modelos python build_narrado.py
      (kokoro-v1.0.onnx e voices-v1.0.bin de
       github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)

  python build_narrado.py --roteiro   -> reescreve roteiro-narracao.md a partir de SCRIPT

O script corta cada fala, ajusta o tempo de cada legenda/animação à duração dela e
escreve index.html e narracao.wav. Depois: AUDIO=narracao.wav node render.js video ...
"""
import html, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TARGET = 60.0     # duração total (s)
LEAD, TAIL = 0.20, 0.25  # silêncio no início e no fim de cada cena
GAP = 0.10        # pausa após cada fala
CONT = 0.55       # duração de um "passo" sem fala nova (só revela elementos)
MAX_TEMPO = float(os.environ.get('MAX_TEMPO', 1.10))  # aceleração máxima aplicada a uma gravação humana (sem mudar o tom)
SR = 24000

# Cada cena: (título, o que aparece na tela, passos). Passo = (legenda, fala);
# fala None => continua a fala anterior. O número de passos acompanha as animações.
SCENES = [
 ('s-abertura', 'Abertura', 'Título e ilustração das pregas vocais.', [
   ("Intubação orotraqueal em 1 minuto.", "Intubação orotraqueal em um minuto."),
   (None, None)]),
 ('s-7ps', 'Sequência rápida', 'Linha do tempo com os 7 Ps aparecendo.', [
   ("Use a sequência rápida de intubação.", "Use a sequência rápida de intubação."),
   (None, None),
   ("Antes da indução: prepare, pré-oxigene e otimize.", "Antes da indução: prepare, pré-oxigene e otimize."),
   ("Depois: indução, tubo e confirmação.", "Depois: indução, tubo e confirmação.")]),
 ('s-preox', 'Pré-oxigenação', 'Gráfico de queda da saturação sendo desenhado.', [
   ("Pré-oxigene por 3 minutos.", "Pré-oxigene por três minutos."),
   (None, None),
   ("Obesos e críticos dessaturam mais rápido.", "Obesos e críticos dessaturam mais rápido."),
   ("Mantenha cateter nasal na apneia.", "Mantenha cateter nasal na apneia."),
   ("Nos críticos, use VNI.", "Nos críticos, use ventilação não invasiva.")]),
 ('s-farm', 'Fármacos', 'Tabela de doses, linha por linha.', [
   ("Indutor e bloqueador em doses plenas.", "Indutor e bloqueador em doses plenas."),
   ("Etomidato ou cetamina nos instáveis.", "Etomidato ou cetamina nos instáveis."),
   ("Succinilcolina: atenção às contraindicações.", "Succinilcolina: atenção às contraindicações."),
   ("Ou rocurônio, reversível com sugamadex.", "Ou rocurônio, reversível com sugamadex."),
   (None, None)]),
 ('s-tec', 'Laringoscopia', 'Corte da via aérea: a lâmina entra, a epiglote sobe e o tubo passa.', [
   ("Na laringoscopia direta:", "Na laringoscopia direta:"),
   ("laringoscópio na mão esquerda,", "laringoscópio na mão esquerda,"),
   ("entre pela direita até a valécula", "entre pela direita até a valécula"),
   ("tracione para cima e para frente.", "tracione para cima e para frente."),
   ("A epiglote sobe e expõe a glote.", "A epiglote sobe e expõe a glote."),
   ("Passe o tubo pelas pregas vocais", "Passe o tubo pelas pregas vocais"),
   ("e insufle o cuff (balonete).", "e insufle o balonete.")]),
 ('s-conf', 'Confirmação', 'Curvas de capnografia: traqueal × esofágica.', [
   ("Confirme com capnografia.", "Confirme com capnografia."),
   ("Sem onda: tubo errado.", "Sem onda: tubo errado."),
   ("Ausculte o tórax.", "Ausculte o tórax."),
   (None, None),
   ("Depois, raio-X.", "Depois, raio-X.")]),
 ('s-falha', 'Plano para falha', 'Planos A, B, C e D aparecendo um a um.', [
   ("Se falhar, siga o plano:", "Se falhar, siga o plano:"),
   ("A: até três tentativas.", "A: até três tentativas."),
   ("B: dispositivo supraglótico.", "B: dispositivo supraglótico."),
   ("C: máscara facial.", "C: máscara facial."),
   ("D: cricotireoidostomia.", "D: cricotireoidostomia."),
   ("Treine em simulação!", "Treine em simulação!")]),
]
SCRIPT = {sid: steps for sid, _, _, steps in SCENES}
# Para a voz sintética, grafias que ela pronuncia melhor.
TTS_FIX = {'Succinilcolina': 'Sucinilcolina', 'raio-X': 'raio xis'}


def spoken(steps):
    return [(i, say) for i, (_, say) in enumerate(steps) if say]


def trim(a, sr, pad=0.05, rel=0.02):
    """Remove o silêncio do início e do fim de uma fala."""
    loud = np.nonzero(np.abs(a) > rel * np.abs(a).max())[0]
    p = int(pad * sr)
    return a[max(0, loud[0] - p):loud[-1] + p]


def load_audio(path, tempo=1.0):
    """Decodifica qualquer formato com ffmpeg: mono, 24 kHz, filtro de graves, tempo opcional."""
    af = 'highpass=f=80'
    if abs(tempo - 1) > 1e-3:
        af += f',atempo={tempo:.4f}'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def split_speech(a, sr, min_sil=0.7):
    """Separa as falas de uma gravação pelos silêncios (>= min_sil s)."""
    win = int(0.02 * sr)
    n = len(a) // win
    rms = np.sqrt(np.mean(a[:n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    loud = db > max(np.percentile(db, 95) - 30, np.percentile(db, 10) + 10)
    segs, start, quiet = [], None, 0
    for i, v in enumerate(loud):
        if v:
            if start is None:
                start = i
            quiet = 0
        elif start is not None:
            quiet += 1
            if quiet * 0.02 >= min_sil:
                segs.append((start, i - quiet + 1)); start = None; quiet = 0
    if start is not None:
        segs.append((start, n))
    segs = [(s, e) for s, e in segs if (e - s) * 0.02 >= 0.25]  # descarta estalos
    pad = int(0.06 * sr)
    return [a[max(0, s * win - pad):min(len(a), e * win + pad)] for s, e in segs]


def clips_from_recording(folder, tempo):
    clips, problems = {}, []
    files = sorted(os.listdir(folder))
    for n, (sid, title, _, steps) in enumerate(SCENES, 1):
        f = [x for x in files if re.fullmatch(rf'cena0?{n}\.[A-Za-z0-9]+', x, flags=re.I)]
        if not f:
            problems.append(f'falta o arquivo da cena {n} ({title})'); continue
        segs = split_speech(load_audio(os.path.join(folder, f[0]), tempo), SR)
        want = spoken(steps)
        if len(segs) != len(want):
            problems.append(f'cena {n} ({title}): encontrei {len(segs)} fala(s) separada(s) por pausas, esperava {len(want)}')
            continue
        for (i, _), seg in zip(want, segs):
            clips[(sid, i)] = seg
    if problems:
        raise SystemExit('Problemas na gravação:\n  - ' + '\n  - '.join(problems))
    return clips


def clips_from_tts(k, speed, voice):
    clips = {}
    for sid, steps in SCRIPT.items():
        for i, say in spoken(steps):
            for a, b in TTS_FIX.items():
                say = say.replace(a, b)
            a, sr = k.create(say, voice=voice, speed=speed, lang='pt-br')
            clips[(sid, i)] = trim(a, sr)
    return clips


def layout(clips):
    """Duração de cada passo e início (global) de cada fala."""
    durs, starts, t = {}, {}, 0.0
    for sid, steps in SCRIPT.items():
        t += LEAD
        for i, (cap, say) in enumerate(steps):
            if say is None:
                durs[(sid, i)] = CONT
                t += CONT
                continue
            n_cont = 0
            while i + 1 + n_cont < len(steps) and steps[i + 1 + n_cont][1] is None:
                n_cont += 1
            d = max(0.6, len(clips[(sid, i)]) / SR + GAP - n_cont * CONT)
            durs[(sid, i)] = d
            starts[(sid, i)] = t
            t += d
        t += TAIL
    return durs, starts, t


def write_outputs(clips, durs, starts, total):
    import soundfile as sf
    extra = TARGET - total  # sobra vai para o fim da última cena
    audio = np.zeros(int(TARGET * SR) + 1, dtype=np.float32)
    for key, t0 in starts.items():
        a = clips[key].astype(np.float32)
        s0 = int(round(t0 * SR))
        audio[s0:s0 + len(a)] += a[:len(audio) - s0]
    audio /= max(1e-6, np.abs(audio).max()) / 0.9
    sf.write(os.path.join(HERE, 'narracao.wav'), audio, SR, subtype='PCM_16')

    src = open(os.path.join(HERE, 'versao-completa.html'), encoding='utf-8').read()
    secs = re.findall(r'  <!-- [^\n]*-->\n  <section class="scene".*?</section>\n', src, flags=re.S)
    head = src[:src.index(secs[0])]
    tail = src[src.index(secs[-1]) + len(secs[-1]):]
    keep = []
    for sec in secs:
        sid = re.search(r'id="([^"]+)"', sec).group(1)
        if sid not in SCRIPT:
            continue
        lis, last = '', ''
        for i, (cap, _) in enumerate(SCRIPT[sid]):
            cap = cap or last
            last = cap
            d = durs[(sid, i)] + (extra if sid == 's-falha' and i == len(SCRIPT[sid]) - 1 else 0)
            lis += f'      <li data-dur="{d:.3f}">{html.escape(cap, quote=False)}</li>\n'
        sec = re.sub(r'<ol class="caps">.*?</ol>', f'<ol class="caps">\n{lis}    </ol>', sec, flags=re.S)
        keep.append(sec)
    out = head + ''.join(keep) + tail
    out = out.replace('<body>', f'<body data-lead="{LEAD}" data-tail="{TAIL}">', 1)
    out = out.replace('<script>\n', '<script>\nwindow.TK=0.55;window.NR=0.6;\n', 1)
    out = out.replace('<div id="brand">Intubação Orotraqueal · guia visual</div>',
                      '<div id="brand">Intubação Orotraqueal em 1 minuto</div>')
    out = out.replace('<title>Intubação Orotraqueal — vídeo explicativo</title>',
                      '<title>Intubação Orotraqueal em 1 minuto</title>')
    out = out.replace('<small>04 · Sequência rápida de intubação</small>', '<small>Sequência rápida de intubação</small>')
    out = out.replace('<div class="card" data-c="1"><ul class="clean">\n          <li>O₂ 100%',
                      '<div class="card" data-c="0" data-d=".5"><ul class="clean">\n          <li>O₂ 100%')
    open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(out)


def write_roteiro():
    L = ['# Roteiro de narração: Intubação orotraqueal em 1 minuto', '',
         'São **29 falas curtas em 7 cenas**, cerca de 1 minuto no total.', '',
         '## Como gravar', '',
         '1. Lugar silencioso (um quarto com cortinas, roupas ou almofadas é melhor que cozinha ou banheiro).',
         '2. Celular a um palmo da boca, sempre na mesma posição. Pode usar o gravador de voz do celular.',
         '3. **Um arquivo por cena**: `cena1`, `cena2`, … `cena7` (qualquer formato: m4a, mp3, wav…).',
         '4. Dentro de cada cena, leia as falas na ordem e **faça uma pausa de 2 segundos entre uma fala e outra**'
         ' (conte mentalmente “um, dois”). É essa pausa que eu uso para separar as falas.',
         '5. Errou? Regrave **só aquela cena**, do começo. Não repita a fala no meio do arquivo.',
         '6. Fale em ritmo natural e firme, como numa aula. Não precisa cronometrar: eu ajusto as animações à sua voz.',
         '7. Leia as palavras **exatamente** como estão: as legendas na tela usam este texto.', '',
         'Tempo-alvo: cerca de 50 segundos de fala somando todas as cenas, em ritmo de aula, sem pausas longas dentro das frases.'
         ' Se passar um pouco, eu acelero até 10%'
         ' sem mudar o tom da voz; se passar muito, aviso antes de mexer.', '']
    n = 0
    for k, (sid, title, screen, steps) in enumerate(SCENES, 1):
        L += [f'## Cena {k}: {title}  →  arquivo `cena{k}`', '', f'*Na tela: {screen}*', '']
        for _, say in spoken(steps):
            n += 1
            L.append(f'**{n}.** {say}  ')
        L.append('')
    L += ['## Como me enviar', '',
          '- Anexe os 7 arquivos aqui na conversa, **ou**',
          '- envie para o GitHub, na pasta `video-intubacao/gravacao/` da branch `claude/elegant-cray-94ssq3`'
          ' (no site: *Add file → Upload files*).', '']
    open(os.path.join(HERE, 'roteiro-narracao.md'), 'w', encoding='utf-8').write('\n'.join(L))
    print('roteiro-narracao.md:', n, 'falas')


def main():
    if '--roteiro' in sys.argv:
        return write_roteiro()
    rec = os.environ.get('GRAVACAO_DIR')
    if rec:
        tempo = 1.0
        for _ in range(3):
            clips = clips_from_recording(rec, tempo)
            durs, starts, total = layout(clips)
            print(f'gravação, tempo {tempo:.3f} -> {total:.2f} s')
            if total <= TARGET:
                break
            speech = sum(len(a) for a in clips.values()) / SR
            tempo *= speech / (speech - (total - TARGET + 0.3))
            if tempo > MAX_TEMPO:
                raise SystemExit(f'gravação longa demais: precisaria acelerar {tempo:.2f}x '
                                 f'(limite {MAX_TEMPO}x). Total sem acelerar: {total:.1f} s')
        label = f'gravação própria, tempo {tempo:.3f}'
    else:
        from kokoro_onnx import Kokoro
        kd = os.environ.get('KOKORO_DIR', '.')
        k = Kokoro(os.path.join(kd, 'kokoro-v1.0.onnx'), os.path.join(kd, 'voices-v1.0.bin'))
        voice = os.environ.get('VOICE', 'pf_dora')
        speed = 1.0
        for _ in range(5):
            clips = clips_from_tts(k, speed, voice)
            durs, starts, total = layout(clips)
            print(f'velocidade {speed:.3f} -> {total:.2f} s')
            if TARGET - 1.5 <= total <= TARGET or (total < TARGET and speed == 1.0):
                break
            speech = sum(len(a) for a in clips.values()) / SR
            speed = max(1.0, speed * speech / (speech - (total - TARGET + 0.5)))
            if speed > 1.15:
                raise SystemExit(f'roteiro longo demais: precisaria de velocidade {speed:.2f}; encurte as falas')
        if total > TARGET:
            raise SystemExit('não coube em TARGET')
        label = f'voz {voice}, velocidade {speed:.3f}'
    write_outputs(clips, durs, starts, total)
    print(f'ok: {TARGET} s, {label}')


if __name__ == '__main__':
    main()
