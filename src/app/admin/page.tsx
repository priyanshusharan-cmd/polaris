import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { RoleGate } from "@/components/workflow/gate";
import { ReviewBoard } from "@/components/workflow/review-board";

export const metadata: Metadata = { title: "Review queue" };

export default function AdminPage() {
  return (
    <>
      <PageHeader
        eyebrow="Admin · Review"
        title="Review queue"
        lede="Every submission moves through the same lifecycle. Open a card to read it, decide, and leave a note."
      />
      <RoleGate need="admin">
        <ReviewBoard />
      </RoleGate>
    </>
  );
}
