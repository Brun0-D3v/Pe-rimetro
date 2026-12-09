import Badge from "../ui/Badge";

// Vias do mapa de exemplo e os trechos coloridos pelo índice (mesmas faixas do produto).
const vias = [
  "M0 90H560", "M0 190H560", "M0 290H560", "M0 380H560",
  "M100 0V420", "M230 0V420", "M370 0V420", "M500 0V420",
  "M0 330L230 190L370 60",
];

const trechos = [
  { d: "M0 90H100", faixa: "bom" },
  { d: "M100 90H230", faixa: "bom" },
  { d: "M230 90H370", faixa: "medio" },
  { d: "M370 90H560", faixa: "bom" },
  { d: "M100 190H230", faixa: "medio" },
  { d: "M230 190H370", faixa: "ruim", destaque: true },
  { d: "M370 190H500", faixa: "medio" },
  { d: "M0 290H100", faixa: "ruim" },
  { d: "M100 290H230", faixa: "medio" },
  { d: "M230 290H370", faixa: "bom" },
  { d: "M370 290H560", faixa: "bom" },
  { d: "M100 0V90", faixa: "bom" },
  { d: "M100 90V190", faixa: "medio" },
  { d: "M230 0V90", faixa: "bom" },
  { d: "M230 190V290", faixa: "medio" },
  { d: "M370 90V190", faixa: "ruim" },
  { d: "M370 290V380", faixa: "bom" },
  { d: "M500 90V190", faixa: "bom" },
  { d: "M500 190V290", faixa: "medio" },
];

const corDaFaixa = { bom: "stroke-indice-bom", medio: "stroke-indice-medio", ruim: "stroke-indice-ruim" };

export default function PreviewMapa({ className = "" }) {
  return (
    <figure
      className={["relative overflow-hidden rounded-2xl border border-base-4 bg-base-3", className].join(" ")}
      aria-label="Exemplo do mapa com os trechos coloridos pelo índice de caminhabilidade"
    >
      <svg viewBox="0 0 560 420" className="block h-full w-full" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <rect width="560" height="420" className="fill-base-2" />
        {vias.map((d) => (
          <path key={d} d={d} className="stroke-base-4" strokeWidth="12" fill="none" />
        ))}
        {trechos.map(({ d, faixa, destaque }) => (
          <path
            key={d}
            d={d}
            className={corDaFaixa[faixa]}
            strokeWidth={destaque ? 8 : 5}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        <circle cx="300" cy="190" r="9" className="fill-base-2 stroke-texto" strokeWidth="2" />
      </svg>

      <figcaption className="absolute bottom-4 left-4 flex w-60 flex-col gap-3 rounded-xl border border-base-4 bg-base-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-texto">Rua das Acácias</p>
            <p className="mt-0.5 text-xs text-texto-mute">12 avaliações</p>
          </div>
          <Badge tom="ruim">Ruim</Badge>
        </div>
        <p className="font-mono text-2xl tabular-nums text-texto">
          3,8<span className="ml-1 text-sm text-texto-mute">/ 10</span>
        </p>
      </figcaption>
    </figure>
  );
}
