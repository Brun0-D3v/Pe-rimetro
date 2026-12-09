const FORMAS = {
  linha: "h-4 w-full rounded",
  cartao: "h-28 w-full rounded-2xl",
  item: "h-20 w-full rounded-xl",
};

// Bloco de carregamento com a forma do conteúdo. O pulso some com "reduzir movimento" (regra global em index.css).
export default function Skeleton({ variante = "linha", quantidade = 1, className = "" }) {
  return (
    <div role="status" className={["flex flex-col gap-3", className].join(" ")}>
      <span className="sr-only">Carregando...</span>
      {Array.from({ length: quantidade }, (_, indice) => (
        <div
          key={indice}
          data-skeleton={variante}
          aria-hidden="true"
          className={["animate-pulse bg-base-4", FORMAS[variante]].join(" ")}
        />
      ))}
    </div>
  );
}
