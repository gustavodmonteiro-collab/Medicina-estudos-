"""Gera a versão narrada de 1 minuto.

1. Sintetiza cada fala com Kokoro (voz pt-br, offline).
2. Ajusta o tempo de cada legenda/animação à duração da fala.
3. Escreve index.html (cenas da versão completa + roteiro narrado) e narracao.wav.

Uso: KOKORO_DIR=/caminho/modelos python build_narrado.py
(o diretório deve conter kokoro-v1.0.onnx e voices-v1.0.bin, de
 github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)
"""
import html, os, re
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
TARGET = 60.0     # duração total (s)
LEAD, TAIL = 0.20, 0.25  # silêncio no início e no fim de cada cena
GAP = 0.12        # pausa após cada fala
CONT = 0.55       # duração de um "passo" sem fala nova (só revela elementos)
VOICE = os.environ.get('VOICE', 'pf_dora')

# Cada cena: lista de passos (legenda, fala). fala=None => continua a fala anterior.
# O número de passos de cada cena acompanha as animações da versão completa.
SCRIPT = {
 's-abertura': [("Intubação orotraqueal em 1 minuto.", "Intubação orotraqueal em um minuto."),
                (None, None)],
 's-7ps': [("Use a sequência rápida de intubação.", "Use a sequência rápida de intubação."),
           (None, None),
           ("Antes da indução: preparar, pré-oxigenar, otimizar.", "Antes da indução: preparar, pré-oxigenar, otimizar."),
           ("Depois: indução, tubo e confirmação.", "Depois: indução, tubo e confirmação.")],
 's-preox': [("Pré-oxigene por 3 minutos.", "Pré-oxigene por três minutos."),
             (None, None),
             ("Obesos e críticos dessaturam mais rápido.", "Obesos e críticos dessaturam mais rápido."),
             ("Mantenha o cateter nasal na apneia.", "Mantenha o cateter nasal na apneia."),
             ("Nos críticos, a VNI ajuda.", "Nos críticos, a ventilação não invasiva ajuda.")],
 's-farm': [("Indutor e bloqueador em doses plenas.", "Indutor e bloqueador em doses plenas."),
            ("Etomidato ou cetamina nos instáveis.", "Etomidato ou cetamina nos instáveis."),
            ("Succinilcolina: veja as contraindicações.", "Sucinilcolina: veja as contraindicações."),
            ("Ou rocurônio, reversível com sugamadex.", "Ou rocurônio, reversível com sugamadex."),
            (None, None)],
 's-tec': [("Na laringoscopia direta:", "Na laringoscopia direta:"),
           ("mão esquerda no laringoscópio,", "mão esquerda no laringoscópio,"),
           ("entre pela direita até a valécula,", "entre pela direita até a valécula,"),
           ("tracione para cima e para frente.", "tracione para cima e para frente."),
           ("A epiglote sobe e expõe a glote.", "A epiglote sobe e expõe a glote."),
           ("Passe o tubo pelas pregas vocais", "Passe o tubo pelas pregas vocais"),
           ("e insufle o cuff (balonete).", "e insufle o balonete.")],
 's-conf': [("Confirme com capnografia.", "Confirme com capnografia."),
            ("Sem onda: tubo errado.", "Sem onda: tubo errado."),
            ("Ausculte e observe o tórax.", "Ausculte e observe o tórax."),
            (None, None),
            ("Depois, raio-X.", "Depois, raio xis.")],
 's-falha': [("Se falhar:", "Se falhar:"),
             ("A: até três tentativas.", "A: até três tentativas."),
             ("B: supraglótico.", "B: supraglótico."),
             ("C: máscara facial.", "C: máscara facial."),
             ("D: cricotireoidostomia.", "D: cricotireoidostomia."),
             ("Treine em simulação!", "Treine em simulação!")],
}


def trim(a, sr, pad=0.04):
    """Remove o silêncio do início e do fim de uma fala."""
    loud = np.nonzero(np.abs(a) > 0.02 * np.abs(a).max())[0]
    p = int(pad * sr)
    return a[max(0, loud[0] - p):loud[-1] + p]


def synth(k, speed):
    clips = {}
    for sid, steps in SCRIPT.items():
        for i, (_, say) in enumerate(steps):
            if say:
                a, sr = k.create(say, voice=VOICE, speed=speed, lang='pt-br')
                clips[(sid, i)] = (trim(a, sr), sr)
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
            a, sr = clips[(sid, i)]
            d = max(0.6, len(a) / sr + GAP - n_cont * CONT)
            durs[(sid, i)] = d
            starts[(sid, i)] = t
            t += d
        t += TAIL
    return durs, starts, t


def main():
    kd = os.environ.get('KOKORO_DIR', '.')
    k = Kokoro(os.path.join(kd, 'kokoro-v1.0.onnx'), os.path.join(kd, 'voices-v1.0.bin'))
    speed, MAXSPEED = 1.0, 1.15
    for _ in range(5):
        clips = synth(k, speed)
        durs, starts, total = layout(clips)
        print(f'velocidade {speed:.3f} -> {total:.2f} s')
        if TARGET - 1.5 <= total <= TARGET or (total < TARGET and speed == 1.0):
            break
        speech = sum(len(a) / sr for a, sr in clips.values())
        speed = max(1.0, speed * speech / (speech - (total - TARGET + 0.5)))
        if speed > MAXSPEED:
            raise SystemExit(f'roteiro longo demais: precisaria de velocidade {speed:.2f}; encurte as falas')
    if total > TARGET:
        raise SystemExit('não coube em TARGET')
    extra = TARGET - total  # sobra vai para o fim da última cena
    sr = next(iter(clips.values()))[1]

    # trilha de narração
    audio = np.zeros(int(TARGET * sr) + 1, dtype=np.float32)
    for key, t0 in starts.items():
        a = clips[key][0].astype(np.float32)
        s0 = int(round(t0 * sr))
        audio[s0:s0 + len(a)] += a[:len(audio) - s0]
    sf.write(os.path.join(HERE, 'narracao.wav'), np.clip(audio, -1, 1), sr, subtype='PCM_16')

    # página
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
    print(f'ok: {TARGET} s, voz {VOICE}, velocidade {speed:.3f}')


if __name__ == '__main__':
    main()
