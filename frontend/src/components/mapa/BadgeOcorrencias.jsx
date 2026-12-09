// Selo vermelho com a quantidade de ocorrências do trecho. Vai dentro de um <Marker> do MapLibre.
export default function BadgeOcorrencias({ total, texto }) {
  return (
    <button
      type="button"
      aria-label={texto}
      title={texto}
      className="flex h-7 w-7 cursor-pointer items-center p-0 justify-center rounded-full border-2 border-white text-[13px] font-semibold leading-none text-white shadow-md"
      style={{ background: "#dc2626" }}
    >
      {total}
    </button>
  );
}
