import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { RoleGate } from "@/components/workflow/gate";
import { UploadWizard } from "@/components/workflow/upload-wizard";

export const metadata: Metadata = { title: "Upload a resource" };

export default function UploadPage() {
  return (
    <>
      <PageHeader
        eyebrow="Researcher · Upload"
        title="Add to the repository"
        lede="Describe the work, attach the file, set access, and send it to the review queue. An admin checks it before it appears in the archive."
      />
      <RoleGate need="researcher">
        <UploadWizard />
      </RoleGate>
    </>
  );
}
