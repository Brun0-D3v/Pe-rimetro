import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useHostDeAvisos } from "../../context/hostDeAvisos";

const ESTILOS = {
  sucesso: { icone: CheckCircle2, borda: "border-l-indice-bom", cor: "text-indice-bom", papel: "status" },
  erro: { icone: AlertCircle, borda: "border-l-indice-ruim", cor: "text-indice-ruim", papel: "alert" },
  info: { icone: Info, borda: "border-l-accent-tech", cor: "text-accent-tech", papel: "status" },
};

const EASE_REVEAL = [0.16, 1, 0.3, 1];

// Fica num portal fora do <main> (não sofre a transição de página); com um modal aberto, dentro dele.
export default function PilhaDeToasts({ toasts, aoFechar, aoPausar, aoRetomar }) {
  const reduzir = useReducedMotion();
  const host = useHostDeAvisos();

  return createPortal(
    <section
      aria-label="Avisos"
      className="pointer-events-none fixed inset-x-3 top-3 z-[2000] flex flex-col gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-auto sm:w-96"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const { icone: Icone, borda, cor, papel } = ESTILOS[toast.tipo];
          return (
            <motion.div
              key={toast.id}
              layout={!reduzir}
              data-toast
              role={papel}
              initial={{ opacity: 0, y: reduzir ? 0 : 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_REVEAL } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              onMouseEnter={() => aoPausar(toast.id)}
              onMouseLeave={() => aoRetomar(toast.id)}
              onFocus={() => aoPausar(toast.id)}
              onBlur={() => aoRetomar(toast.id)}
              className={[
                "pointer-events-auto flex items-start gap-3 rounded-xl border border-base-4 border-l-4 bg-base-3 px-4 py-3 text-sm text-texto shadow-lg",
                borda,
              ].join(" ")}
            >
              <Icone size={18} className={["mt-0.5 shrink-0", cor].join(" ")} aria-hidden="true" />
              <p className="flex-1">{toast.texto}</p>
              <button
                type="button"
                onClick={() => aoFechar(toast.id)}
                aria-label="Fechar aviso"
                className="rounded-md p-1 text-texto-mute transition-colors duration-fast ease-reveal hover:bg-hover-surface hover:text-texto"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </section>,
    host ?? document.body
  );
}
