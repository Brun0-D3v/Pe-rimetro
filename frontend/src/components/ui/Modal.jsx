import { useEffect, useId, useRef } from "react";
import { registrarHost, removerHost } from "../../context/hostDeAvisos";

// <dialog> nativo com showModal(): o navegador cuida da camada superior, do fundo inerte e do foco preso.
// O conteúdo só existe enquanto aberto (a saída é instantânea; a entrada é animada no CSS).
export default function Modal({ aberto, titulo, onFechar, children, acoes, bloqueado = false, focoInicialRef }) {
  const refDialogo = useRef(null);
  const refTitulo = useRef(null);
  const focoAnterior = useRef(null);
  const cliqueComecouNoFundo = useRef(false);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = refDialogo.current;
    if (!dialogo) return;
    if (aberto) {
      if (!dialogo.open) {
        focoAnterior.current = document.activeElement;
        dialogo.showModal();
        focoInicialRef?.current?.focus();
      }
      // Idempotente: em StrictMode o cleanup de desmontagem simulada já removeu o host.
      registrarHost(dialogo);
    } else {
      removerHost(dialogo);
      if (dialogo.open) dialogo.close();
      // Também cobre o fechamento nativo, em que o diálogo já chega fechado aqui.
      if (focoAnterior.current) {
        focoAnterior.current.focus?.();
        focoAnterior.current = null;
      }
    }
  }, [aberto, focoInicialRef]);

  // Ocupado (bloqueado): se o foco ficou num botão desabilitado ou fora do diálogo, leva-o ao título.
  useEffect(() => {
    const dialogo = refDialogo.current;
    if (!bloqueado || !aberto || !dialogo) return;
    const ativo = document.activeElement;
    if (!dialogo.contains(ativo) || ativo.matches?.(":disabled")) refTitulo.current?.focus();
  }, [bloqueado, aberto]);

  // Ao desmontar com o diálogo aberto, tira-o da pilha de hosts dos avisos.
  useEffect(() => {
    const dialogo = refDialogo.current;
    return () => removerHost(dialogo);
  }, []);

  function pedirFechamento() {
    if (!bloqueado) onFechar();
  }

  // Fechamento nativo sem passar pelo cancel (ex.: Esc repetido no Chromium).
  function aoFecharNativo() {
    const dialogo = refDialogo.current;
    if (!aberto || !dialogo || dialogo.open) return;
    if (bloqueado) {
      dialogo.showModal();
      registrarHost(dialogo);
    } else {
      onFechar();
    }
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
      onClose={aoFecharNativo}
      onMouseDown={(evento) => {
        cliqueComecouNoFundo.current = evento.target === refDialogo.current;
      }}
      onClick={(evento) => {
        // Só fecha se o clique começou e terminou no fundo (arrastar para selecionar texto não fecha).
        if (evento.target === refDialogo.current && cliqueComecouNoFundo.current) pedirFechamento();
        cliqueComecouNoFundo.current = false;
      }}
    >
      {aberto && (
        <div className="flex flex-col gap-4 p-6">
          <h2 ref={refTitulo} id={idTitulo} tabIndex={-1} className="text-lg font-semibold text-texto outline-none">
            {titulo}
          </h2>
          <div className="text-sm text-texto">{children}</div>
          {acoes && <div className="flex flex-wrap justify-end gap-2">{acoes}</div>}
        </div>
      )}
    </dialog>
  );
}
