import { WorkspaceBar } from "@/components/workspace-bar";

/** Upload, review, studio and analytics share one bar with the role switch, so the public nav stays short. */
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <WorkspaceBar />
      <div className="pt-14">{children}</div>
    </>
  );
}
