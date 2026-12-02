import { useState, type ReactNode } from 'react';

/** Botão de ação perigosa com confirmação na própria tela (sem `confirm()`). */
export default function ConfirmButton({
  children,
  pergunta,
  onConfirm,
  className = 'btn danger',
}: {
  children: ReactNode;
  pergunta: string;
  onConfirm: () => void | Promise<void>;
  className?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!aberto)
    return (
      <button className={className} onClick={() => setAberto(true)}>
        {children}
      </button>
    );
  return (
    <div className="confirm" role="group" aria-label={pergunta}>
      <span>{pergunta}</span>
      <div className="row tight">
        <button className="btn small" onClick={() => setAberto(false)} disabled={ocupado}>Cancelar</button>
        <button
          className="btn small danger-solid"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            try {
              await onConfirm();
            } finally {
              setOcupado(false);
              setAberto(false);
            }
          }}
        >
          Sim, confirmar
        </button>
      </div>
    </div>
  );
}
