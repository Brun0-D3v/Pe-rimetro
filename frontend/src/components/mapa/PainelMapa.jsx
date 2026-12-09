// Painel flutuante sobre o mapa (detalhes do trecho, novo trecho, convite para entrar).
// No celular vira uma folha presa à base do mapa, com altura limitada e rolagem própria,
// para o topo do mapa continuar visível e tocável. A partir de `sm` fica à direita,
// abaixo do cabeçalho, sem passar da altura do mapa.
export default function PainelMapa({ rotulo, compacto = false, children }) {
  return (
    <section
      aria-label={rotulo}
      className={[
        "absolute inset-x-2 bottom-2 z-[1000] overflow-y-auto overscroll-contain",
        compacto ? "max-h-[45%]" : "max-h-[60%]",
        "rounded-2xl border border-base-4 bg-base-3 p-4 shadow-lg transition-colors duration-base ease-reveal",
        "sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-20 sm:w-full sm:max-w-sm sm:max-h-[calc(100%-6rem)] sm:p-6",
      ].join(" ")}
    >
      {children}
    </section>
  );
}
