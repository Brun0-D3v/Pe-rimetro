import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import PreviewMapa from "./PreviewMapa";

export default function Hero() {
  const reduzirMovimento = useReducedMotion();
  const entrada = (atraso) => ({
    initial: reduzirMovimento ? false : { y: 16, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: { duration: 0.6, delay: atraso, ease: [0.16, 1, 0.3, 1] },
  });

  return (
    <section className="mx-auto grid min-h-screen w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-28 sm:px-6 md:px-10 lg:grid-cols-[5fr_7fr]">
      <div className="flex flex-col gap-6">
        <motion.h1 {...entrada(0)} className="text-4xl font-medium leading-[1.1] text-balance text-texto md:text-5xl">
          O índice de caminhabilidade da sua cidade, feito por quem anda a pé
        </motion.h1>
        <motion.p {...entrada(0.1)} className="max-w-md text-base text-texto-mute">
          Avalie trechos de rua em seis dimensões, registre problemas com foto e veja no mapa onde caminhar é melhor.
        </motion.p>
        <motion.div {...entrada(0.2)} className="flex flex-wrap items-center gap-3">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition-colors duration-fast ease-reveal hover:bg-primary-hover"
          >
            Acessar o mapa
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href="#como-funciona"
            className="rounded-xl px-5 py-3 text-sm font-medium text-texto-mute transition-colors duration-fast ease-reveal hover:bg-hover-surface hover:text-texto"
          >
            Como funciona
          </a>
        </motion.div>
      </div>

      <motion.div {...entrada(0.3)}>
        <PreviewMapa className="aspect-[4/3] w-full" />
      </motion.div>
    </section>
  );
}
