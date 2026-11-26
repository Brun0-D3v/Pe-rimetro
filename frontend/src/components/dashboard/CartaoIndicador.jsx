import Badge from "../ui/Badge";
import Card from "../ui/Card";

export default function CartaoIndicador({ titulo, valor, detalhe, tom, rotuloTom }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-texto-mute">{titulo}</p>
      <p className="mt-1 text-3xl font-semibold text-texto">{valor}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-texto-mute">
        {tom && <Badge tom={tom}>{rotuloTom}</Badge>}
        {detalhe && <span>{detalhe}</span>}
      </div>
    </Card>
  );
}