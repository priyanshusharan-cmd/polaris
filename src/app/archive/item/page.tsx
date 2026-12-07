import { Suspense } from "react";
import type { Metadata } from "next";
import { ItemView } from "@/components/archive/item-view";

export const metadata: Metadata = { title: "Archive record" };

export default function ArchiveItemPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ItemView />
    </Suspense>
  );
}
