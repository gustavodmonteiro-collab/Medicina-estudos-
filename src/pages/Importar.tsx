import { useState } from 'react';
import { baixarArquivo, carregarBancoOficial, carregarExemplos, TOTAL_OFICIAIS } from '../actions';
import modeloCsv from '../data/modelo-importacao.csv?raw';
import modeloJson from '../data/modelo-importacao.json?raw';
import { db, saveImport } from '../db';
import { AREAS } from '../data/taxonomy';
import { parseImport, type ImportResult } from '../lib/importer';

export default function Importar() {
  const [texto, setTexto] = useState('');
  const [nome, setNome] = useState('colado.csv');
  const [res, setRes] = useState<ImportResult | null>(null);
  const [msg, setMsg] = useState('');
  const [carregando, setCarregando] = useState(false);

  const analisar = async (conteudo: string, arquivo: string) => {
    setMsg('');
    const topics = await db.topics.toArray();
    setRes(parseImport(conteudo, arquivo, topics));
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const conteudo = await f.text();
    setNome(f.name);
    setTexto(conteudo);
    analisar(conteudo, f.name);
  };

  const salvar = async () => {
    if (!res) return;
    const r = await saveImport(res.questions, res.newTopics);
    setMsg(`Salvo: ${r.novas} novas, ${r.atualizadas} atualizadas.`);
    setRes(null);
    setTexto('');
  };

  return (
    <>
      <header className="page-head">
        <p className="eyebrow">Banco de questões</p>
        <h1>Importar questões</h1>
        <p className="muted">CSV (vírgula ou ponto e vírgula) ou JSON.</p>
      </header>

      <section className="card">
        <h2>1. Escolha o arquivo ou cole o conteúdo</h2>
        <input type="file" accept=".csv,.json,.txt,text/csv,application/json" onChange={(e) => onFile(e.target.files?.[0])} />
        <textarea
          rows={6}
          placeholder="…ou cole aqui o CSV/JSON"
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setNome('colado.csv'); }}
        />
        <div className="row">
          <button className="btn primary" disabled={!texto.trim()} onClick={() => analisar(texto, nome)}>Analisar</button>
          <button className="btn" onClick={async () => setMsg((await baixarArquivo('modelo-importacao.csv', modeloCsv, 'text/csv')) ?? '')}>Modelo CSV</button>
          <button className="btn" onClick={async () => setMsg((await baixarArquivo('modelo-importacao.json', modeloJson)) ?? '')}>Modelo JSON</button>
        </div>
        <details className="small">
          <summary>Colunas aceitas</summary>
          <p>
            <code>instituicao, ano, area, tema, subtema, estilo, enunciado, A, B, C, D, E, gabarito, comentario, anulada</code>
          </p>
          <ul>
            <li><strong>Obrigatórias:</strong> area, tema, enunciado, pelo menos 2 alternativas e gabarito.</li>
            <li><strong>area:</strong> Clínica Médica/CM, Cirurgia, GO, Pediatria ou Preventiva.</li>
            <li><strong>tema:</strong> nome do tema (aceita parcial: “cardio” → Cardiologia). Tema desconhecido vira tema novo.</li>
            <li><strong>estilo:</strong> conduta, diagnostico, fisiopatologia, epidemiologia, etica-sus ou outro.</li>
            <li>Reimportar a mesma questão atualiza o texto sem perder seu histórico.</li>
            <li>Dica: monte a planilha no Google Sheets/Excel e exporte como CSV.</li>
          </ul>
        </details>
      </section>

      {res && (
        <section className="card">
          <h2>2. Confira antes de salvar</h2>
          <p>
            <strong>{res.questions.length}</strong> questões válidas
            {res.newTopics.length > 0 && <> · <strong>{res.newTopics.length}</strong> temas novos</>}
            {res.errors.length > 0 && <> · <strong className="nok">{res.errors.length}</strong> linhas com problema</>}
          </p>
          {res.newTopics.length > 0 && (
            <p className="small">
              Temas novos (peso baixo, ajustável depois):{' '}
              {res.newTopics.map((t) => `${t.nome} (${AREAS[t.area]})`).join(', ')}
            </p>
          )}
          {res.errors.length > 0 && (
            <ul className="errors small">
              {res.errors.slice(0, 30).map((e, i) => (
                <li key={i}>Linha {e.linha}: {e.msg}</li>
              ))}
            </ul>
          )}
          {res.questions.slice(0, 3).map((q) => (
            <div key={q.id} className="preview small">
              <span className="muted">{AREAS[q.area]} · gabarito {q.gabarito}</span>
              <p>{q.enunciado.slice(0, 200)}</p>
            </div>
          ))}
          <button className="btn primary" disabled={res.questions.length === 0} onClick={salvar}>
            Salvar {res.questions.length} questões
          </button>
        </section>
      )}

      {msg && <p className="card ok">{msg}</p>}

      <section className="card">
        <h2>Provas oficiais ENARE e ENAMED</h2>
        <p className="muted small">
          {TOTAL_OFICIAIS} questões com gabarito definitivo: ENARE 2020/21 a 2024/25 (acesso direto, EBSERH) e ENAMED 2025 e 2026
          (INEP, usado pelo ENARE no acesso direto desde 2025/26). Inclui as 20 com figura (ECG, radiografia,
          foto); ficaram de fora só as anuladas. As 163 de Clínica Médica têm tema revisado, comentário e flashcard; as demais
          áreas foram classificadas automaticamente. Carregar de novo atualiza o banco sem duplicar nem apagar seu histórico.
        </p>
        <button className="btn primary" disabled={carregando} onClick={async () => {
          setCarregando(true);
          try {
            const r = await carregarBancoOficial();
            setMsg(`Provas oficiais: ${r.novas} novas, ${r.atualizadas} já existiam.`);
          } finally {
            setCarregando(false);
          }
        }}>{carregando ? 'Carregando…' : 'Carregar provas oficiais'}</button>
      </section>

      <section className="card">
        <h2>Questões de exemplo</h2>
        <p className="muted small">26 questões fictícias, cobrindo as 5 áreas, para testar a plataforma.</p>
        <button className="btn" onClick={async () => {
          const r = await carregarExemplos();
          setMsg(`Exemplos: ${r.novas} novas, ${r.atualizadas} já existiam.`);
        }}>Carregar exemplos</button>
      </section>
    </>
  );
}
