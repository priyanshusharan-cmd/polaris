import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Analytics } from "@/components/analytics/analytics";

export const metadata: Metadata = { title: "Analytics" };

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Insight · Analytics"
        title="What people read and download"
        lede="Reach across the published archive, plus the state of the outreach queue. Figures come from the sample data in this prototype."
      />
      <Analytics />
    </>
  );
}
