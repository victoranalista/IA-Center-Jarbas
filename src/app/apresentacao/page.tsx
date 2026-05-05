import type { Metadata } from "next";
import StatusBar from "./StatusBar";

export const metadata: Metadata = {
  title: "Centro Nervoso · Jarbas",
};

export default function ApresentacaoPage() {
  return <StatusBar />;
}
