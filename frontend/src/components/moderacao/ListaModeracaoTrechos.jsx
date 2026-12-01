import { useEffect, useRef, useState } from "react";
import { formatarIndice } from "../../config/indiceConfig";
import { useModeracaoTrechos } from "../../hooks/useModeracaoTrechos";
import { moderarTrecho } from "../../services/trechoService";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";

const classeCampo = "w-full rounded-lg border border-base-4 bg-base-2 px-3 py-2 text-sm text-texto";
const classeRotulo = "text-xs font-semibold uppercase tracking-wide text-texto-mute";

function formatarData(iso) {
  if (!iso) return "Data desconhecida";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function textoTotal(total) {
  return total === 1 ? "1 avaliação" : `${total} avaliações`;
}

function mensagemDeErro(erro, padrao) {
  return erro?.response?.data?.mensagem ?? padrao;
}

function ItemTrecho({ trecho, aoAtualizar }) {
  const [enviando, setEnviando] = useState(false);
  const [renomeando, setRenomeando] = useState(false);
  const [nome, setNome] = useState(trecho.nome);
  const [erro, setErro] = useState(null);
  const refCampo = useRef(null);
  const refBotaoRenomear = useRef(null);
  const edicaoAberta = useRef(false);
  const ativo = trecho.status === "ATIVO";
  const idCampo = `renomear-trecho-${trecho.id}`;

  useEffect(() => {
    if (renomeando) {
      edicaoAberta.current = true;
      refCampo.current?.focus();
    } else if (edicaoAberta.current) {
      edicaoAberta.current = false;
      refBotaoRenomear.current?.focus();
    }
  }, [renomeando]);

  async function enviar(alteracoes) {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      const atualizado = await moderarTrecho(trecho.id, alteracoes);
      aoAtualizar(trecho.id, { nome: atualizado.nome, status: atualizado.status });
      setRenomeando(false);
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível alterar o trecho. Tente novamente."));
    } finally {
      setEnviando(false);
    }
  }

  function abrirRenomear() {
    setNome(trecho.nome);
    setErro(null);
    setRenomeando(true);
  }

  return (
    <li className="rounded-xl border border-base-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-texto">{trecho.nome}</h3>
          <p className="text-xs text-texto-mute">
            {trecho.regiaoNome} · Criado em {formatarData(trecho.criadoEm)}
          </p>
          <p className="text-xs text-texto-mute">Autor: {trecho.autorNome ?? "Autor removido ou anônimo"}</p>
          <p className="text-xs text-texto-mute">
            {textoTotal(trecho.totalAvaliacoes)} · Índice {formatarIndice(trecho.indiceAtual)}
          </p>
        </div>
        <Badge tom={ativo ? "bom" : "ruim"}>{ativo ? "Ativo" : "Inativo"}</Badge>
      </div>

      {renomeando && (
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={(evento) => {
            evento.preventDefault();
            enviar({ nome: nome.trim() });
          }}
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !enviando) setRenomeando(false);
          }}
        >
          <label htmlFor={idCampo} className={classeRotulo}>
            Novo nome do trecho
          </label>
          <input
            id={idCampo}
            ref={refCampo}
            value={nome}
            maxLength={150}
            onChange={(e) => setNome(e.target.value)}
            disabled={enviando}
            className={classeCampo}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={enviando || nome.trim() === ""}>
              {enviando ? "Salvando..." : "Salvar nome"}
            </Button>
            <Button type="button" variante="secundario" onClick={() => setRenomeando(false)} disabled={enviando}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {erro && (
        <p role="alert" className="mt-2 text-sm text-indice-ruim">
          {erro}
        </p>
      )}

      {!renomeando && (
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" variante="fantasma" ref={refBotaoRenomear} onClick={abrirRenomear} disabled={enviando}>
            Renomear
          </Button>
          <Button
            type="button"
            variante="secundario"
            onClick={() => enviar({ status: ativo ? "INATIVO" : "ATIVO" })}
            disabled={enviando}
          >
            {ativo ? "Inativar" : "Reativar"}
          </Button>
        </div>
      )}
    </li>
  );
}

export default function ListaModeracaoTrechos() {
  const { itens, total, status, carregando, erro, temMais, mudarStatus, carregarMais, tentarNovamente, atualizar } =
    useModeracaoTrechos();

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-texto">Trechos cadastrados</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="filtro-trechos-status" className={classeRotulo}>
            Status do trecho
          </label>
          <select
            id="filtro-trechos-status"
            value={status ?? ""}
            onChange={(e) => mudarStatus(e.target.value)}
            className={`${classeCampo} w-auto`}
          >
            <option value="">Todos</option>
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
          </select>
        </div>
      </div>
      <p className="mt-1 text-sm text-texto-mute">
        Trecho inativo continua no mapa, mas não recebe avaliações nem entra no Dashboard.
      </p>

      {carregando && itens.length === 0 && !erro && <p className="mt-4 text-sm text-texto-mute">Carregando...</p>}

      {erro && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os trechos.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {!carregando && !erro && total === 0 && (
        <p className="mt-4 text-sm text-texto-mute">Nenhum trecho encontrado.</p>
      )}

      {itens.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3">
          {itens.map((trecho) => (
            <ItemTrecho key={trecho.id} trecho={trecho} aoAtualizar={atualizar} />
          ))}
        </ul>
      )}

      {temMais && !erro && (
        <div className="mt-4">
          <Button variante="secundario" onClick={carregarMais} disabled={carregando}>
            {carregando ? "Carregando..." : "Carregar mais"}
          </Button>
        </div>
      )}
    </Card>
  );
}
