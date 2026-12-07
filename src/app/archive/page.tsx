import { Suspense } from "react";
import type { Metadata } from "next";
import { ArchiveBrowser } from "@/components/archive/archive-browser";

export const metadata: Metadata = {
  title: "Knowledge archive",
  description: "Search expedition reports, datasets, publications and media from India's polar programme.",
};

export default function ArchivePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ArchiveBrowser />
    </Suspense>
  );
}
