import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { useContext, useEffect, useRef, useState } from "react";
import { UNSAFE_LocationContext as LocationContext, useLocation, useOutlet } from "react-router-dom";

const EASE_REVEAL = [0.16, 1, 0.3, 1];

// Constante para que o onAnimationComplete distinga a entrada (mesma referência) da saída.
const ANIMACAO_ENTRADA = { opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_REVEAL } };

// Enquanto a página está presente ela recebe outlet e localização ao vivo; ao sair (isPresent=false)
// mantém o último instantâneo, para não enxergar a nova URL (senão uma RotaProtegida redirecionaria em laço).
function OutletCongelado() {
  const isPresent = useIsPresent();
  const outlet = useOutlet();
  const localizacao = useContext(LocationContext);
  const [instantaneo, setInstantaneo] = useState({ outlet, localizacao });
  // Atualiza o instantâneo só quando a localização muda (o outlet é um elemento novo a cada render).
  if (isPresent && instantaneo.localizacao !== localizacao) setInstantaneo({ outlet, localizacao });
  const atual = isPresent ? { outlet, localizacao } : instantaneo;
  return <LocationContext.Provider value={atual.localizacao}>{atual.outlet}</LocationContext.Provider>;
}

// Ao chegar numa página (não no primeiro carregamento): foco no título, para leitores de tela.
function focarTitulo(elemento) {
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
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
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
