import type { ReactNode } from "react";
import ApresentacaoClient from "./ApresentacaoClient";

export default function ApresentacaoLayout({ children }: { children: ReactNode }) {
  return <ApresentacaoClient>{children}</ApresentacaoClient>;
}
