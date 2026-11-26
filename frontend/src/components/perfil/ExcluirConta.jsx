import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { excluirConta } from "../../services/usuarioService";
import Button from "../ui/Button";
import Card from "../ui/Card";
import CampoTexto from "../ui/CampoTexto";

const MENSAGEM_SEM_CONEXAO = "Não foi possível excluir a conta. Verifique a conexão e tente novamente.";

export default function ExcluirConta() {
  const { encerrarSessao } = useAuth();
  const navegar = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [erroSenha, setErroSenha] = useState(null);
  const [erroServidor, setErroServidor] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const refBotaoAbrir = useRef(null);
  const jaAbriu = useRef(false);

  useEffect(() => {
    if (aberto) {
      jaAbriu.current = true;
      document.getElementById("excluir-senha")?.focus();
    } else if (jaAbriu.current) {
      refBotaoAbrir.current?.focus();
    }
  }, [aberto]);

  function fechar() {
    setAberto(false);
    setSenha("");
    setErroSenha(null);
    setErroServidor(null);
  }

  async function confirmar(evento) {
    evento.preventDefault();
    setErroServidor(null);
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
      setErroServidor(falha.response?.data?.mensagem ?? MENSAGEM_SEM_CONEXAO);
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

      {!aberto ? (
        <div className="mt-4">
          <Button type="button" variante="secundario" ref={refBotaoAbrir} onClick={() => setAberto(true)}>
            Quero excluir minha conta
          </Button>
        </div>
      ) : (
        <form
          onSubmit={confirmar}
          noValidate
          onKeyDown={(evento) => {
            if (evento.key === "Escape" && !excluindo) fechar();
          }}
          className="mt-4 flex flex-col gap-4"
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
          {erroServidor && (
            <p role="alert" className="text-sm text-indice-ruim">
              {erroServidor}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Excluir minha conta definitivamente"}
            </Button>
            <Button type="button" variante="secundario" onClick={fechar} disabled={excluindo}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
