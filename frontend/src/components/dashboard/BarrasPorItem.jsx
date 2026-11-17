import Card from "../ui/Card";

// Barras horizontais em CSS. O valor sempre aparece também em texto (não depende só da cor).
export default function BarrasPorItem({ titulo, itens, maximo, vazio = "Sem dados para este filtro." }) {
  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">{titulo}</h2>
      {itens.length === 0 ? (
        <p className="mt-3 text-sm text-texto-mute">{vazio}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {itens.map((item) => {
            const bruto = maximo > 0 ? Math.min(100, (item.valor / maximo) * 100) : 0;
            const percentual = Math.round(bruto * 100) / 100; // evita 84.00000000000001%
            return (
              <li key={item.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-texto">{item.rotulo}</span>
                  <span className="font-medium text-texto">{item.texto}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-base-4" aria-hidden="true">
                  <div
                    data-testid={`barra-${item.id}`}
                    className="h-full rounded-full"
                    style={{ width: `${percentual}%`, backgroundColor: item.cor }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}