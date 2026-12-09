import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useContext, useEffect, useRef, useState } from "react";
import { UNSAFE_LocationContext as LocationContext, useLocation, useOutlet } from "react-router-dom";

const EASE_REVEAL = [0.16, 1, 0.3, 1];

// Constante para que o onAnimationComplete distinga a entrada (mesma referência) da saída.
const ANIMACAO_ENTRADA = { opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_REVEAL } };

// Guarda o outlet e a localização da rota em que nasceu: durante a saída, a página antiga continua
// renderizada e não pode enxergar a nova URL (senão uma RotaProtegida redirecionaria em laço).
function OutletCongelado() {
  const outlet = useOutlet();
  const localizacao = useContext(LocationContext);
  const [congelado] = useState(outlet);
  const [localizacaoCongelada] = useState(localizacao);
  return <LocationContext.Provider value={localizacaoCongelada}>{congelado}</LocationContext.Provider>;
}

// Ao chegar numa página (não no primeiro carregamento): rolagem ao topo e foco no título, para leitores de tela.
function focarTitulo(elemento) {
  window.scrollTo(0, 0);
  const titulo = elemento?.querySelector("h1");
  if (!titulo) return;
  if (!titulo.hasAttribute("tabindex")) titulo.setAttribute("tabindex", "-1");
  titulo.focus({ preventScroll: true });
}

export default function TransicaoPagina() {
  const { pathname } = useLocation();
  const reduzir = useReducedMotion();
  const primeiraRenderizacao = useRef(true);
  const refConteudo = useRef(null);

  useEffect(() => {
    primeiraRenderizacao.current = false;
  }, []);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        ref={refConteudo}
        initial={{ opacity: 0, y: reduzir ? 0 : 8 }}
        animate={ANIMACAO_ENTRADA}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        onAnimationComplete={(definicao) => {
          if (definicao !== ANIMACAO_ENTRADA || primeiraRenderizacao.current) return;
          focarTitulo(refConteudo.current);
        }}
      >
        <OutletCongelado />
      </motion.div>
    </AnimatePresence>
  );
}
