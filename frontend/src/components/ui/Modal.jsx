import { useEffect, useId, useRef } from "react";
import { registrarHost, removerHost } from "../../context/hostDeAvisos";

// <dialog> nativo com showModal(): o navegador cuida da camada superior, do fundo inerte e do foco preso.
// O conteúdo só existe enquanto aberto (a saída é instantânea; a entrada é animada no CSS).
export default function Modal({ aberto, titulo, onFechar, children, acoes, bloqueado = false, focoInicialRef }) {
  const refDialogo = useRef(null);
  const focoAnterior = useRef(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = refDialogo.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) {
      focoAnterior.current = document.activeElement;
      dialogo.showModal();
      registrarHost(dialogo);
      focoInicialRef?.current?.focus();
    } else if (!aberto && dialogo.open) {
      removerHost(dialogo);
      dialogo.close();
      focoAnterior.current?.focus?.();
      focoAnterior.current = null;
    }
  }, [aberto, focoInicialRef]);

  // Ao desmontar com o diálogo aberto, tira-o da pilha de hosts dos avisos.
  useEffect(() => {
    const dialogo = refDialogo.current;
    return () => removerHost(dialogo);
  }, []);

  function pedirFechamento() {
    if (!bloqueado) onFechar();
  }

  return (
    <dialog
      ref={refDialogo}
      aria-labelledby={idTitulo}
      className="modal-perimetro"
      onCancel={(evento) => {
        evento.preventDefault();
        pedirFechamento();
      }}
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          evento.preventDefault();
          pedirFechamento();
        }
      }}
      onClick={(evento) => {
        if (evento.target === refDialogo.current) pedirFechamento();
      }}
    >
      {aberto && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id={idTitulo} className="text-lg font-semibold text-texto">
            {titulo}
          </h2>
          <div className="text-sm text-texto">{children}</div>
          {acoes && <div className="flex flex-wrap justify-end gap-2">{acoes}</div>}
        </div>
      )}
    </dialog>
  );
}
