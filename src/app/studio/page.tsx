import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Studio } from "@/components/studio/studio";

export const metadata: Metadata = { title: "Outreach studio" };

export default function StudioPage() {
  return (
    <>
      <PageHeader
        eyebrow="Outreach · Studio"
        title="Outreach studio"
        lede="Turn a published resource into channel-ready posts, check the preview, and schedule it. Anyone can draft; admins send."
      />
      <Suspense fallback={<div className="wrap pb-24"><div className="h-96 animate-pulse rounded-[var(--radius-lg)] bg-panel/40" /></div>}>
        <Studio />
      </Suspense>
    </>
  );
}
