import type { Metadata } from "next";
import { Explorer } from "@/components/expeditions/explorer";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Expeditions", description: "India's Antarctic voyages, Arctic summers and Himalayan campaigns, newest first." };

export default function ExpeditionsPage() {
  return (
    <>
      <PageHeader title="Expeditions" lede="Antarctic voyages, Arctic summers and Himalayan campaigns, newest first, with everything each one brought back." />
      <Explorer />
    </>
  );
}
