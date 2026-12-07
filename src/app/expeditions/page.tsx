import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Explorer } from "@/components/expeditions/explorer";

export const metadata: Metadata = { title: "Expeditions" };

export default function ExpeditionsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Expeditions"
        title="Every season on the ice"
        lede="Antarctic voyages, Arctic summers and Himalayan campaigns, newest first. Open one to see what it brought back and jump to its records in the archive."
      />
      <Explorer />
    </>
  );
}
