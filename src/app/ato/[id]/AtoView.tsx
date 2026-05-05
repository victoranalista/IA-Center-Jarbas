"use client";

import Ato1Despertar from "@/components/atos/Ato1Despertar";
import Ato2PapelTI from "@/components/atos/Ato2PapelTI";
import Ato3VisaoIACenter from "@/components/atos/Ato3VisaoIACenter";
import Ato4Financeiro from "@/components/atos/Ato4Financeiro/Ato4Financeiro";
import Ato5Tour from "@/components/atos/Ato5Tour/Ato5Tour";
import Ato6Fechamento from "@/components/atos/Ato6Fechamento";

/**
 * Dispatcher que roteia para o overlay específico de cada ato.
 * Ato-específicos lêem AtoControlContext para saber o beat atual.
 */
export default function AtoView({ atoId }: { atoId: number }) {
  switch (atoId) {
    case 1:
      return <Ato1Despertar />;
    case 2:
      return <Ato2PapelTI />;
    case 3:
      return <Ato3VisaoIACenter />;
    case 4:
      return <Ato4Financeiro />;
    case 5:
      return <Ato5Tour />;
    case 6:
      return <Ato6Fechamento />;
    default:
      return null;
  }
}
