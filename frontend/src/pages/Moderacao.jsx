import { useRef, useState } from "react";
import ListaModeracao from "../components/moderacao/ListaModeracao";
import ListaModeracaoTrechos from "../components/moderacao/ListaModeracaoTrechos";

const ABAS = [
  { chave: "ocorrencias", rotulo: "Ocorrências" },
  { chave: "trechos", rotulo: "Trechos" },
];

export default function Moderacao() {
  const [aba, setAba] = useState("ocorrencias");
  const refs = useRef({});

  function irPara(indice) {
    const destino = ABAS[(indice + ABAS.length) % ABAS.length];
    setAba(destino.chave);
    refs.current[destino.chave]?.focus();
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold text-texto">Moderação</h1>
      <div role="tablist" aria-label="O que moderar" className="flex gap-2 border-b border-base-4">
        {ABAS.map(({ chave, rotulo }, indice) => {
          const selecionada = aba === chave;
          return (
            <button
              key={chave}
              type="button"
              role="tab"
              id={`aba-${chave}`}
              aria-selected={selecionada}
              aria-controls={`painel-${chave}`}
              tabIndex={selecionada ? 0 : -1}
              ref={(el) => (refs.current[chave] = el)}
              onClick={() => setAba(chave)}
              onKeyDown={(evento) => {
                if (evento.key === "ArrowRight") irPara(indice + 1);
                if (evento.key === "ArrowLeft") irPara(indice - 1);
              }}
              className={[
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
                selecionada ? "border-primary-light text-texto" : "border-transparent text-texto-mute hover:text-texto",
              ].join(" ")}
            >
              {rotulo}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
        {aba === "ocorrencias" ? <ListaModeracao /> : <ListaModeracaoTrechos />}
      </div>
    </div>
  );
}
