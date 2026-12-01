import { useEffect, useRef, useState } from "react";
import { DIMENSOES, NOTA_INICIAL, NOTA_MAXIMA, NOTA_MINIMA } from "../../config/dimensoes";
import { buscarMinhaAvaliacao, enviarAvaliacao, excluirMinhaAvaliacao } from "../../services/avaliacaoService";
import Button from "../ui/Button";

function notasIniciais() {
  return Object.fromEntries(DIMENSOES.map(({ chave }) => [chave, NOTA_INICIAL]));
}

function mensagemDeErro(erro) {
  return (
    erro.response?.data?.mensagem ?? "Não foi possível enviar a avaliação. Verifique a conexão e tente novamente."
  );
}

export default function FormularioAvaliacao({ trechoId, aoConcluir, aoCancelar }) {
  const [notas, setNotas] = useState(notasIniciais);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const [anterior, setAnterior] = useState(null);
  const [carregandoAnterior, setCarregandoAnterior] = useState(true);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const refManter = useRef(null);
  const refBotaoExcluir = useRef(null);
  const confirmacaoAberta = useRef(false);
  const ocupado = enviando || excluindo;
  const idPergunta = `excluir-avaliacao-${trechoId}`;

  // Foco: vai para "Manter avaliação" ao abrir a confirmação e volta para "Excluir" ao fechar.
  useEffect(() => {
    if (confirmandoExclusao) {
      confirmacaoAberta.current = true;
      refManter.current?.focus();
    } else if (confirmacaoAberta.current) {
      confirmacaoAberta.current = false;
      refBotaoExcluir.current?.focus();
    }
  }, [confirmandoExclusao]);

  async function excluir() {
    setExcluindo(true);
    setErro(null);
    try {
      const trecho = await excluirMinhaAvaliacao(trechoId);
      aoConcluir(trecho, { excluida: true });
    } catch (falha) {
      setErro(falha.response?.data?.mensagem ?? "Não foi possível excluir a avaliação. Tente novamente.");
      setExcluindo(false);
    }
  }

  useEffect(() => {
    let ativo = true;
    buscarMinhaAvaliacao(trechoId)
      .then((minha) => {
        if (!ativo || !minha) return;
        setAnterior(minha);
        setNotas(Object.fromEntries(DIMENSOES.map(({ chave }) => [chave, minha[chave]])));
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setCarregandoAnterior(false);
      });
    return () => {
      ativo = false;
    };
  }, [trechoId]);

  function alterarNota(chave, valor) {
    setNotas((atuais) => ({ ...atuais, [chave]: Number(valor) }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await enviarAvaliacao(trechoId, notas);
      aoConcluir(resposta.trecho, { substituida: resposta.substituida });
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 flex max-h-[50dvh] flex-col gap-4 overflow-y-auto pr-1">
      {anterior && (
        <p role="status" className="rounded-lg bg-base-2 px-3 py-2 text-sm text-texto">
          Você já avaliou este trecho. Enviar de novo substitui a sua avaliação anterior.
        </p>
      )}
      {DIMENSOES.map(({ chave, rotulo, apoio }) => {
        const idCampo = `avaliacao-${chave}`;
        return (
          <div key={chave} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={idCampo} className="text-sm font-medium text-texto">
                {rotulo}
              </label>
              <output htmlFor={idCampo} className="text-sm font-semibold text-texto">
                {notas[chave]}
              </output>
            </div>
            <input
              id={idCampo}
              type="range"
              min={NOTA_MINIMA}
              max={NOTA_MAXIMA}
              step={1}
              value={notas[chave]}
              disabled={ocupado || carregandoAnterior}
              onChange={(evento) => alterarNota(chave, evento.target.value)}
              aria-describedby={`${idCampo}-apoio`}
              className="w-full accent-primary-light"
            />
            <div className="flex justify-between text-xs text-texto-mute">
              <span>{NOTA_MINIMA} (muito ruim)</span>
              <span>{NOTA_MAXIMA} (excelente)</span>
            </div>
            <p id={`${idCampo}-apoio`} className="text-xs text-texto-mute">
              {apoio}
            </p>
          </div>
        );
      })}

      {erro && (
        <p role="alert" className="rounded-lg border border-indice-ruim/40 bg-indice-ruim/10 px-3 py-2 text-sm text-texto">
          {erro}
        </p>
      )}

      {anterior && confirmandoExclusao && (
        <div
          role="group"
          aria-labelledby={idPergunta}
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !excluindo) setConfirmandoExclusao(false);
          }}
          className="rounded-lg bg-base-2 p-3 text-sm text-texto"
        >
          <p id={idPergunta}>Excluir sua avaliação deste trecho? O índice será recalculado sem ela.</p>
          <div className="mt-2 flex gap-2">
            <Button type="button" onClick={excluir} disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
            <Button
              type="button"
              variante="secundario"
              ref={refManter}
              onClick={() => setConfirmandoExclusao(false)}
              disabled={excluindo}
            >
              Manter avaliação
            </Button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={ocupado || carregandoAnterior}>
          {enviando ? "Enviando..." : anterior ? "Atualizar avaliação" : "Enviar avaliação"}
        </Button>
        <Button type="button" variante="secundario" onClick={aoCancelar} disabled={ocupado}>
          Cancelar
        </Button>
        {anterior && !confirmandoExclusao && (
          <Button
            type="button"
            variante="fantasma"
            ref={refBotaoExcluir}
            onClick={() => setConfirmandoExclusao(true)}
            disabled={ocupado}
          >
            Excluir minha avaliação
          </Button>
        )}
      </div>
    </form>
  );
}
