import { useState } from "react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import CampoTexto from "../ui/CampoTexto";
import { LIMITES_CONTA } from "../../config/authConfig";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { atualizarPerfil } from "../../services/authService";
import { validarPerfil } from "../../utils/validacaoAuth";

const ROTULOS_PERFIL = { CIDADAO: "Cidadão", ADMINISTRADOR: "Administrador" };
const MENSAGEM_SEM_CONEXAO = "Não foi possível salvar. Verifique a conexão e tente novamente.";

export default function DadosConta() {
  const { usuario, atualizarUsuario } = useAuth();
  const toast = useToast();
  const [nome, setNome] = useState(usuario?.nome ?? "");
  const [regiao, setRegiao] = useState(usuario?.regiaoAtuacao ?? "");
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  if (!usuario) return null;

  const regiaoLimpa = regiao.trim() || null;
  const alterado = nome.trim() !== usuario.nome || regiaoLimpa !== (usuario.regiaoAtuacao ?? null);

  async function enviar(evento) {
    evento.preventDefault();
    const encontrados = validarPerfil({ nome });
    setErros(encontrados);
    if (encontrados.nome) {
      document.getElementById("perfil-nome")?.focus();
      return;
    }

    setSalvando(true);
    try {
      const atualizado = await atualizarPerfil({ nome: nome.trim(), regiaoAtuacao: regiaoLimpa });
      atualizarUsuario(atualizado);
      setNome(atualizado.nome);
      setRegiao(atualizado.regiaoAtuacao ?? "");
      toast.sucesso("Perfil atualizado.");
    } catch (falha) {
      toast.erro(falha.response?.data?.mensagem ?? MENSAGEM_SEM_CONEXAO);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold text-texto">Dados da conta</h2>
        <Badge tom="neutro">{ROTULOS_PERFIL[usuario.perfil] ?? usuario.perfil}</Badge>
      </div>

      <dl className="mt-5">
        <dt className="text-xs font-semibold uppercase tracking-wide text-texto-mute">E-mail</dt>
        <dd className="mt-1 text-sm text-texto">{usuario.email}</dd>
        <dd className="mt-1 text-xs text-texto-mute">O e-mail não pode ser alterado por enquanto.</dd>
      </dl>

      <form onSubmit={enviar} noValidate className="mt-5 flex flex-col gap-4">
        <CampoTexto
          id="perfil-nome"
          rotulo="Nome"
          type="text"
          autoComplete="name"
          maxLength={LIMITES_CONTA.nomeMax}
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          erro={erros.nome}
        />

        <CampoTexto
          id="perfil-regiao"
          rotulo="Região de atuação (opcional)"
          type="text"
          autoComplete="address-level2"
          maxLength={LIMITES_CONTA.regiaoMax}
          value={regiao}
          onChange={(evento) => setRegiao(evento.target.value)}
          ajuda="Bairro ou cidade onde você costuma caminhar. Só você vê."
        />

        <Button type="submit" disabled={!alterado} carregando={salvando}>
          {salvando ? "Salvando..." : "Salvar alterações"}
        </Button>
      </form>
    </Card>
  );
}
