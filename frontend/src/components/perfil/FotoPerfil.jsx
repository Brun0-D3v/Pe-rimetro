import { useState } from "react";
import { TIPOS_ACEITOS, validarFoto } from "../../config/ocorrenciaConfig";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { enviarFotoPerfil, removerFotoPerfil } from "../../services/usuarioService";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Avatar from "./Avatar";

const MENSAGEM_SEM_CONEXAO = "Não foi possível salvar a foto. Verifique a conexão e tente novamente.";

export default function FotoPerfil() {
  const { usuario, atualizarUsuario } = useAuth();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);

  if (!usuario) return null;

  async function executar(acao, mensagem) {
    setOcupado(true);
    try {
      await acao();
      toast.sucesso(mensagem);
    } catch (falha) {
      toast.erro(falha.response?.data?.mensagem ?? MENSAGEM_SEM_CONEXAO);
    } finally {
      setOcupado(false);
    }
  }

  function escolher(evento) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    const invalida = validarFoto(arquivo);
    if (invalida) {
      toast.erro(invalida);
      return;
    }
    executar(async () => atualizarUsuario(await enviarFotoPerfil(arquivo)), "Foto atualizada.");
  }

  function remover() {
    executar(async () => {
      await removerFotoPerfil();
      atualizarUsuario({ ...usuario, fotoVersao: null });
    }, "Foto removida.");
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold text-texto">Foto de perfil</h2>
      <p className="mt-1 text-sm text-texto-mute">Só você vê esta foto.</p>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Avatar usuario={usuario} tamanho="grande" />
        <div className="flex flex-wrap gap-2">
          <input
            id="foto-perfil-arquivo"
            type="file"
            accept={TIPOS_ACEITOS.join(",")}
            className="peer sr-only"
            onChange={escolher}
            disabled={ocupado}
          />
          <label
            htmlFor="foto-perfil-arquivo"
            className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-base-4 px-4 py-2.5 text-sm font-medium text-texto hover:bg-hover-surface peer-focus-visible:ring-2 peer-focus-visible:ring-primary-light"
          >
            {ocupado ? "Enviando..." : "Escolher foto"}
          </label>
          {usuario.fotoVersao && (
            <Button type="button" variante="fantasma" onClick={remover} carregando={ocupado}>
              Remover foto
            </Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-texto-mute">JPEG, PNG ou WebP, até 5 MB.</p>
    </Card>
  );
}
