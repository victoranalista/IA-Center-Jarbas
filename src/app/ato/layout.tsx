import type { ReactNode } from "react";
import AtoLayoutClient from "./AtoLayoutClient";

/**
 * Layout dos atos. Server component fino; o trabalho de montar o
 * Canvas (client-only) acontece em AtoLayoutClient.
 */
export default function AtoLayout({ children }: { children: ReactNode }) {
  return <AtoLayoutClient>{children}</AtoLayoutClient>;
}
