import { useImagemProtegida } from "../../hooks/useImagemProtegida";
import { iniciais } from "../../utils/iniciais";

const TAMANHOS = { pequeno: "h-7 w-7 text-xs", grande: "h-20 w-20 text-2xl" };

// Decorativo: o nome do usuário sempre aparece ao lado (ou no título do link), então alt vazio.
export default function Avatar({ usuario, tamanho = "pequeno" }) {
  const caminho = usuario?.fotoVersao ? `/usuarios/me/foto?v=${encodeURIComponent(usuario.fotoVersao)}` : null;
  const { url } = useImagemProtegida(caminho);
  const classe = `${TAMANHOS[tamanho]} shrink-0 rounded-full`;

  if (url) return <img src={url} alt="" className={`${classe} object-cover`} />;
  return (
    <span aria-hidden="true" className={`${classe} flex items-center justify-center bg-base-4 font-semibold text-texto`}>
      {iniciais(usuario?.nome)}
    </span>
  );
}
