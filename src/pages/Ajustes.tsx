import { useEffect, useState } from 'react';
import { baixarArquivo } from '../actions';
import { db, exportBackup, resetProgress, restoreBackup } from '../db';
import { AREA_IDS, AREAS } from '../data/taxonomy';
import { useStudyData } from '../hooks';
import type { Settings } from '../types';

export default function Ajustes() {
  const data = useStudyData();
  const [s, setS] = useState<Settings | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (data && !s) setS(data.settings);
  }, [data, s]);

  if (!data || !s) return <p className="muted">Carregando…</p>;

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });
  const salvar = async () => {
    await db.settings.put(s);
    setMsg('Ajustes salvos.');
  };

  return (
    <>
      <header className="page-head"><h1>Ajustes</h1></header>

      <section className="card form">
        <h2>Prova</h2>
        <label>Prova <input value={s.provaNome} onChange={(e) => set('provaNome', e.target.value)} /></label>
        <label>Especialidade <input value={s.especialidade} onChange={(e) => set('especialidade', e.target.value)} /></label>
        <label>Data da prova <input type="date" value={s.dataProva} onChange={(e) => set('dataProva', e.target.value)} /></label>

        <h2>Ritmo</h2>
        <label>Questões novas por dia
          <input type="number" min={0} max={300} value={s.novasPorDia} onChange={(e) => set('novasPorDia', Math.max(0, Number(e.target.value)))} />
        </label>
        <label>Teto de revisões por dia
          <input type="number" min={0} max={1000} value={s.revisoesPorDia} onChange={(e) => set('revisoesPorDia', Math.max(0, Number(e.target.value)))} />
        </label>
        <label>Retenção desejada: {Math.round(s.retencaoAlvo * 100)}%
          <input type="range" min={0.8} max={0.95} step={0.01} value={s.retencaoAlvo} onChange={(e) => set('retencaoAlvo', Number(e.target.value))} />
          <span className="muted small">Mais alta = revisões mais frequentes. 90% é um bom equilíbrio.</span>
        </label>

        <h2>Peso das áreas na prova</h2>
        <p className="muted small">ENARE: as 5 áreas valem o mesmo (20 questões cada). Ajuste se a sua prova for diferente.</p>
        {AREA_IDS.map((a) => (
          <label key={a}>{AREAS[a]}
            <input type="number" min={0} max={100} value={s.pesoAreas[a]}
              onChange={(e) => set('pesoAreas', { ...s.pesoAreas, [a]: Math.max(0, Number(e.target.value)) })} />
          </label>
        ))}
        <button className="btn primary" onClick={salvar}>Salvar ajustes</button>
        {msg && <p className="ok small">{msg}</p>}
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="muted small">
          Por enquanto os dados ficam só neste aparelho (a sincronização com a nuvem vem na Fase 3). Faça backup com
          frequência.
        </p>
        <div className="row">
          <button className="btn" onClick={async () => {
            const b = await exportBackup();
            baixarArquivo(`residencia-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(b));
          }}>Baixar backup</button>
          <label className="btn">
            Restaurar backup
            <input type="file" accept=".json,application/json" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!confirm('Restaurar substitui TODOS os dados atuais. Continuar?')) return;
              try {
                await restoreBackup(JSON.parse(await f.text()));
                setS(null);
                setMsg('Backup restaurado.');
              } catch (err) {
                alert(`Não foi possível restaurar: ${(err as Error).message}`);
              }
            }} />
          </label>
        </div>
      </section>

      <section className="card">
        <h2>Zona de perigo</h2>
        <div className="row">
          <button className="btn danger" onClick={async () => {
            if (confirm('Apagar todo o histórico de respostas e revisões? As questões continuam no banco.')) {
              await resetProgress();
              setMsg('Histórico apagado.');
            }
          }}>Zerar histórico</button>
          <button className="btn danger" onClick={async () => {
            if (confirm('Apagar TUDO (questões, histórico e ajustes)? Não dá para desfazer.')) {
              await db.delete();
              location.reload();
            }
          }}>Apagar tudo</button>
        </div>
      </section>
    </>
  );
}
