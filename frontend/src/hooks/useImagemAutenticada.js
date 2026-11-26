import { useImagemProtegida } from "./useImagemProtegida";

// Foto de ocorrência: a de ocorrência oculta exige o token do dono.
export function useImagemAutenticada(fotoId) {
  return useImagemProtegida(`/fotos/${fotoId}`);
}
