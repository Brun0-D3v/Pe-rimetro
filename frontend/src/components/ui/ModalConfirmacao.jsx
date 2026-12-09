import { useRef } from "react";
import Button from "./Button";
import Modal from "./Modal";

export default function ModalConfirmacao({
  aberto,
  titulo,
  mensagem,
  textoConfirmar,
  textoOcupado = "Excluindo...",
  perigosa = false,
  ocupado = false,
  onConfirmar,
  onCancelar,
  children,
}) {
  const refCancelar = useRef(null);

  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      onFechar={onCancelar}
      bloqueado={ocupado}
      focoInicialRef={perigosa ? refCancelar : undefined}
      acoes={
        <>
          <Button type="button" variante="secundario" ref={refCancelar} onClick={onCancelar} disabled={ocupado}>
            Cancelar
          </Button>
          <Button
            type="button"
            variante={perigosa ? "perigo" : "primario"}
            onClick={onConfirmar}
            carregando={ocupado}
          >
            {ocupado ? textoOcupado : textoConfirmar}
          </Button>
        </>
      }
    >
      <p>{mensagem}</p>
      {children && <div className="mt-4">{children}</div>}
    </Modal>
  );
}
