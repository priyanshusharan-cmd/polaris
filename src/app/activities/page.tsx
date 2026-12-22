import type { Metadata } from "next";
import { Activities } from "@/components/activities/activities";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Activities", description: "Open days, lectures, exhibitions, school calls and workshops about India's polar science." };

export default function ActivitiesPage() {
  return (
    <>
      <PageHeader title="Activities" lede="Open days, lectures, exhibitions and calls with the people on the ice. Come along, or see what you missed." />
      <Activities />
    </>
  );
}
