import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { RoleGate } from "@/components/workflow/gate";
import { ReviewBoard } from "@/components/workflow/review-board";
import { WorkspaceBar } from "@/components/workspace-bar";

export const metadata: Metadata = { title: "Review" };

export default function AdminPage() {
  return (
    <>
      <PageHeader compact title="Review" lede="Read what has come in, then publish it or say what to change." />
      <WorkspaceBar />
      <RoleGate need="admin"><ReviewBoard /></RoleGate>
    </>
  );
}
