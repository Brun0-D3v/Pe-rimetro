import Button from "../ui/Button";
import Modal from "../ui/Modal";

export default function ModalExplicacaoLocalizacao({ aberto, onPermitir, onRecusar }) {
  return (
    <Modal
      aberto={aberto}
      titulo="Usar sua localização?"
      onFechar={onRecusar}
      acoes={
        <>
          <Button type="button" variante="secundario" onClick={onRecusar}>
            Agora não
          </Button>
          <Button type="button" onClick={onPermitir}>
            Permitir
          </Button>
        </>
      }
    >
      <p>
        Mostramos seu ponto no mapa para facilitar avaliar os trechos perto de você. A localização fica só no seu
        navegador e não é enviada ao servidor.
      </p>
    </Modal>
  );
}
