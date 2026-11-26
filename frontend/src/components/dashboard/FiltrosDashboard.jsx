import { DIMENSOES_DASHBOARD } from "../../config/dashboardConfig";

const classeSelect =
  "rounded-xl border border-base-4 bg-base-1 px-3 py-2 text-sm text-texto focus:outline-none focus:ring-2 focus:ring-primary-light";

function Campo({ id, rotulo, valor, aoMudar, children }) {
  return (
    <div className="flex min-w-44 flex-1 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-texto-mute">
        {rotulo}
      </label>
      <select id={id} value={valor} onChange={(evento) => aoMudar(evento.target.value)} className={classeSelect}>
        {children}
      </select>
    </div>
  );
}

export default function FiltrosDashboard({ regioes, categorias, valores, aoMudar }) {
  return (
    <form
      aria-label="Filtros do Dashboard"
      onSubmit={(evento) => evento.preventDefault()}
      className="flex flex-wrap gap-3"
    >
      <Campo id="filtro-regiao" rotulo="Região" valor={valores.regiaoId} aoMudar={(v) => aoMudar("regiaoId", v)}>
        <option value="">Todas as regiões</option>
        {regioes.map((regiao) => (
          <option key={regiao.id} value={regiao.id}>
            {regiao.nome}
          </option>
        ))}
      </Campo>
      <Campo
        id="filtro-dimensao"
        rotulo="Dimensão do índice"
        valor={valores.dimensao}
        aoMudar={(v) => aoMudar("dimensao", v)}
      >
        <option value="">Índice geral</option>
        {DIMENSOES_DASHBOARD.map((dimensao) => (
          <option key={dimensao.enumerado} value={dimensao.enumerado}>
            {dimensao.rotulo}
          </option>
        ))}
      </Campo>
      <Campo
        id="filtro-categoria"
        rotulo="Categoria de ocorrência"
        valor={valores.categoriaId}
        aoMudar={(v) => aoMudar("categoriaId", v)}
      >
        <option value="">Todas as categorias</option>
        {categorias.map((categoria) => (
          <option key={categoria.id} value={categoria.id}>
            {categoria.nome}
          </option>
        ))}
      </Campo>
    </form>
  );
}