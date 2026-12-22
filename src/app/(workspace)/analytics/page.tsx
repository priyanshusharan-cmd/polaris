import type { Metadata } from "next";
import { Analytics } from "@/components/analytics/analytics";
import { PageHeader } from "@/components/ui";
import { WorkspaceBar } from "@/components/workspace-bar";

export const metadata: Metadata = { title: "Numbers" };

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader compact title="Numbers" lede="What people read and download, layer by layer." />
      <WorkspaceBar />
      <Analytics />
    </>
  );
}
