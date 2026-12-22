import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { RoleGate } from "@/components/workflow/gate";
import { UploadForm } from "@/components/workflow/upload-form";
import { WorkspaceBar } from "@/components/workspace-bar";

export const metadata: Metadata = { title: "Add a record" };

export default function UploadPage() {
  return (
    <>
      <PageHeader compact title="Add a record" lede="Describe it, hang it at the right height, attach the file. A second person checks it before it is published." />
      <WorkspaceBar />
      <RoleGate need="researcher"><UploadForm /></RoleGate>
    </>
  );
}
