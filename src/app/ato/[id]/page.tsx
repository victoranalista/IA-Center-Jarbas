import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AtoView from "./AtoView";

const ATO_IDS = ["1", "2", "3", "4", "5", "6"] as const;
type AtoId = (typeof ATO_IDS)[number];

export function generateStaticParams() {
  return ATO_IDS.map((id) => ({ id }));
}

export const dynamicParams = false;

export const metadata: Metadata = {
  title: "Centro Nervoso · Ato",
};

export default async function AtoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!ATO_IDS.includes(id as AtoId)) notFound();
  const atoId = Number(id);
  return <AtoView atoId={atoId} />;
}
