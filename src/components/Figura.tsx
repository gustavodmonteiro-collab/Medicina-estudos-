import { useEffect, useState } from 'react';

let banco: Promise<Record<string, string>> | null = null;

/** Figuras das provas oficiais: um arquivo à parte, carregado só quando uma questão com imagem aparece. */
function carregarBanco() {
  banco ??= import('../data/enare-imagens.json').then((m) => m.default as Record<string, string>);
  return banco;
}

function resolver(chave: string): Promise<string | undefined> {
  if (/^(data:|https?:)/.test(chave)) return Promise.resolve(chave);
  return carregarBanco().then((b) => b[chave]);
}

export default function Figura({ chave, legenda }: { chave?: string; legenda?: string }) {
  const [src, setSrc] = useState<string | undefined>();
  const [zoom, setZoom] = useState(false);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    setSrc(undefined);
    setErro(false);
    if (chave) resolver(chave).then((s) => vivo && (s ? setSrc(s) : setErro(true)), () => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, [chave]);

  if (!chave) return null;
  if (erro) return <p className="muted small">Não foi possível carregar a figura desta questão.</p>;
  if (!src) return <div className="figura carregando" aria-label="Carregando figura" />;
  return (
    <>
      <figure className="figura">
        <button className="figura-btn" onClick={() => setZoom(true)} aria-label="Ampliar figura">
          <img src={src} alt={legenda ?? 'Figura da questão'} loading="lazy" />
        </button>
        <figcaption className="muted small">Toque para ampliar</figcaption>
      </figure>
      {zoom && (
        <div className="lightbox" role="dialog" aria-label="Figura ampliada" onClick={() => setZoom(false)}>
          <img src={src} alt={legenda ?? 'Figura da questão'} />
          <button className="btn small" onClick={() => setZoom(false)}>Fechar</button>
        </div>
      )}
    </>
  );
}
