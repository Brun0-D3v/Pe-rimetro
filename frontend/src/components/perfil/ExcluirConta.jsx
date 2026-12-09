import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { excluirConta } from "../../services/usuarioService";
import Button from "../ui/Button";
import Card from "../ui/Card";
import CampoTexto from "../ui/CampoTexto";
import ModalConfirmacao from "../ui/ModalConfirmacao";

const MENSAGEM_SEM_CONEXAO = "Não foi possível excluir a conta. Verifique a conexão e tente novamente.";

export default function ExcluirConta() {
  const { encerrarSessao } = useAuth();
  const navegar = useNavigate();
  const toast = useToast();
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [erroSenha, setErroSenha] = useState(null);
  const [excluindo, setExcluindo] = useState(false);

  function fechar() {
    setAberto(false);
    setSenha("");
    setErroSenha(null);
  }

  async function confirmar() {
    if (!senha) {
      setErroSenha("Informe sua senha.");
      document.getElementById("excluir-senha")?.focus();
      return;
    }
    setErroSenha(null);
    setExcluindo(true);
    try {
      await excluirConta(senha);
      encerrarSessao("Sua conta foi excluída.");
      navegar("/entrar", { replace: true });
    } catch (falha) {
      toast.erro(falha.response?.data?.mensagem ?? MENSAGEM_SEM_CONEXAO);
      setExcluindo(false);
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold text-texto">Excluir conta</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-texto-mute">
        <li>Seu nome, e-mail, região de atuação e foto de perfil são apagados.</li>
        <li>Suas avaliações, trechos e problemas reportados continuam no mapa, sem o seu nome, para não alterar o índice.</li>
        <li>As fotos dos problemas que você reportou continuam publicadas junto deles.</li>
        <li>Essa ação não pode ser desfeita.</li>
      </ul>

      <div className="mt-4">
        <Button type="button" variante="secundario" onClick={() => setAberto(true)}>
          Quero excluir minha conta
        </Button>
      </div>

      <ModalConfirmacao
        aberto={aberto}
        titulo="Excluir conta"
        mensagem="Seus dados pessoais serão apagados e suas contribuições continuam no mapa, sem o seu nome. Essa ação não pode ser desfeita."
        textoConfirmar="Excluir minha conta definitivamente"
        perigosa
        ocupado={excluindo}
        onConfirmar={confirmar}
        onCancelar={fechar}
      >
        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            confirmar();
          }}
          noValidate
        >
          <CampoTexto
            id="excluir-senha"
            rotulo="Confirme sua senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
            erro={erroSenha}
          />
        </form>
      </ModalConfirmacao>
    </Card>
  );
}
