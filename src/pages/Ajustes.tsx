import { useEffect, useState } from 'react';
import { baixarArquivo } from '../actions';
import { useCloudStatus } from '../cloud';
import ConfirmButton from '../components/ConfirmButton';
import { exportBackup, resetProgress, restoreBackup, saveSettings, wipeAll, type Backup } from '../db';
import { AREA_IDS, AREAS } from '../data/taxonomy';
import { IS_ARTIFACT } from '../env';
import { useStudyData } from '../hooks';
import type { Settings } from '../types';

function CloudInfo() {
  const c = useCloudStatus();
  const texto =
    c.state === 'synced' ? `Salvo na nuvem às ${new Date(c.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`
    : c.state === 'saving' ? 'Salvando na nuvem…'
    : c.state === 'connecting' ? 'Conectando à nuvem…'
    : c.state === 'error' ? c.msg
    : 'Os dados ficam só neste aparelho.';
  return <p className={`small ${c.state === 'error' ? 'nok' : c.state === 'synced' ? 'ok' : 'muted'}`}>{texto}</p>;
}

export default function Ajustes() {
  const data = useStudyData();
  const [s, setS] = useState<Settings | null>(null);
  const [msg, setMsg] = useState('');
  const [pendente, setPendente] = useState<Backup | null>(null);

  useEffect(() => {
    if (data && !s) setS(data.settings);
  }, [data, s]);

  if (!data || !s) return <p className="muted">Carregando…</p>;

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });

  return (
    <>
      <header className="page-head"><p className="eyebrow">Configurações</p><h1>Ajustes</h1></header>

      <section className="card form">
        <h2>Prova</h2>
        <label htmlFor="prova">Prova <input id="prova" value={s.provaNome} onChange={(e) => set('provaNome', e.target.value)} /></label>
        <label htmlFor="esp">Especialidade <input id="esp" value={s.especialidade} onChange={(e) => set('especialidade', e.target.value)} /></label>
        <label htmlFor="data">Data da prova <input id="data" type="date" value={s.dataProva} onChange={(e) => set('dataProva', e.target.value)} /></label>

        <h2>Ritmo</h2>
        <label htmlFor="novas">Questões novas por dia
          <input id="novas" type="number" min={0} max={300} value={s.novasPorDia} onChange={(e) => set('novasPorDia', Math.max(0, Number(e.target.value)))} />
        </label>
        <label htmlFor="revs">Teto de revisões por dia
          <input id="revs" type="number" min={0} max={1000} value={s.revisoesPorDia} onChange={(e) => set('revisoesPorDia', Math.max(0, Number(e.target.value)))} />
        </label>
        <label htmlFor="ret">Retenção desejada: {Math.round(s.retencaoAlvo * 100)}%
          <input id="ret" type="range" min={0.8} max={0.95} step={0.01} value={s.retencaoAlvo} onChange={(e) => set('retencaoAlvo', Number(e.target.value))} />
          <span className="muted small">Mais alta = revisões mais frequentes. 90% é um bom equilíbrio.</span>
        </label>

        <h2>Peso das áreas na prova</h2>
        <p className="muted small">ENARE: as 5 áreas valem o mesmo (20 questões cada). Ajuste se a sua prova for diferente.</p>
        {AREA_IDS.map((a) => (
          <label key={a} htmlFor={`peso-${a}`}>{AREAS[a]}
            <input id={`peso-${a}`} type="number" min={0} max={100} value={s.pesoAreas[a]}
              onChange={(e) => set('pesoAreas', { ...s.pesoAreas, [a]: Math.max(0, Number(e.target.value)) })} />
          </label>
        ))}
        <button className="btn primary" onClick={async () => { await saveSettings(s); setMsg('Ajustes salvos.'); }}>Salvar ajustes</button>
        {msg && <p className="ok small">{msg}</p>}
      </section>

      <section className="card">
        <h2>Seus dados</h2>
        <CloudInfo />
        <p className="muted small">
          {IS_ARTIFACT
            ? 'Seu progresso fica numa área privada da sua conta Claude, igual no celular e no computador. O backup é uma cópia extra em arquivo.'
            : 'Por enquanto os dados ficam só neste aparelho (a sincronização vem na Fase 3). Faça backup com frequência.'}
        </p>
        <div className="row">
          <button className="btn" onClick={async () => {
            const b = await exportBackup();
            const erro = await baixarArquivo(`residencia-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(b));
            setMsg(erro ?? 'Backup gerado.');
          }}>Baixar backup</button>
          <label className="btn" htmlFor="restore">
            Restaurar backup
            <input id="restore" type="file" accept=".json,application/json" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const b = JSON.parse(await f.text()) as Backup;
                if (b?.app !== 'residencia-estudos') throw new Error('o arquivo não é um backup deste app');
                setPendente(b);
              } catch (err) {
                setMsg(`Não foi possível ler o backup: ${(err as Error).message}.`);
              }
            }} />
          </label>
        </div>
        {pendente && (
          <div className="confirm">
            <span>
              Restaurar o backup de {new Date(pendente.exportadoEm).toLocaleDateString('pt-BR')} ({pendente.questions.length} questões,{' '}
              {pendente.attempts.length} respostas)? Isso substitui todos os dados atuais.
            </span>
            <div className="row tight">
              <button className="btn small" onClick={() => setPendente(null)}>Cancelar</button>
              <button className="btn small danger-solid" onClick={async () => {
                await restoreBackup(pendente);
                setPendente(null);
                setS(null);
                setMsg('Backup restaurado.');
              }}>Sim, restaurar</button>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Zona de perigo</h2>
        <div className="stack">
          <ConfirmButton pergunta="Apagar todo o histórico de respostas e revisões? As questões continuam no banco."
            onConfirm={async () => { await resetProgress(); setMsg('Histórico apagado.'); }}>
            Zerar histórico
          </ConfirmButton>
          <ConfirmButton pergunta="Apagar TUDO (questões, histórico e ajustes)? Não dá para desfazer."
            onConfirm={async () => { await wipeAll(); setS(null); setMsg('Tudo apagado.'); }}>
            Apagar tudo
          </ConfirmButton>
        </div>
      </section>
    </>
  );
}
