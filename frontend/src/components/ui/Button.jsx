import { Loader2 } from "lucide-react";

const variantes = {
  primario: "bg-primary text-texto hover:bg-primary-hover",
  secundario: "border border-base-4 text-texto hover:bg-hover-surface",
  fantasma: "text-texto-mute hover:bg-hover-surface hover:text-texto",
  perigo: "bg-indice-ruim text-base-1 hover:bg-indice-ruim/90",
};

// `carregando` mantém o texto (ex.: "Excluindo...") e acrescenta um spinner, sem mudar a largura de forma brusca.
export default function Button({ variante = "primario", carregando = false, disabled, className = "", children, ...props }) {
  return (
    <button
      className={[
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-fast ease-reveal disabled:cursor-not-allowed disabled:opacity-50",
        variantes[variante],
        className,
      ].join(" ")}
      disabled={disabled || carregando}
      aria-busy={carregando ? "true" : undefined}
      {...props}
    >
      {carregando && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
