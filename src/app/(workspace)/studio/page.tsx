import { Suspense } from "react";
import type { Metadata } from "next";
import { Loading, PageHeader } from "@/components/ui";
import { Studio } from "@/components/studio/studio";
import { WorkspaceBar } from "@/components/workspace-bar";

export const metadata: Metadata = { title: "Outreach" };

export default function StudioPage() {
  return (
    <>
      <PageHeader compact title="Outreach" lede="Turn a published record into a post, in the right length and voice for where it is going." />
      <WorkspaceBar />
      <Suspense fallback={<Loading />}><Studio /></Suspense>
    </>
  );
}
