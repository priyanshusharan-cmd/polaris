"use client";

import { Button, Loading } from "@/components/ui";
import { LIVE } from "@/lib/api";
import { usePolaris } from "@/lib/store";

const needs = {
  researcher: { title: "For researchers", text: "Researchers add reports, datasets, papers and photographs here, and follow them through review." },
  admin: { title: "For admins", text: "Admins read what comes in, publish it, and schedule the posts that share it." },
};

export function RoleGate({ need, children }: { need: "researcher" | "admin"; children: React.ReactNode }) {
  const { role, ready, setRole, user } = usePolaris();
  if (!ready) return <Loading />;
  if (role === need || (role === "admin" && need === "researcher" && LIVE)) return children;
  const n = needs[need];
  return (
    <div className="wrap pt-16">
      <h2 className="display text-[clamp(34px,4vw,60px)]">{n.title}</h2>
      <p className="mt-4 max-w-[50ch] text-[19px] text-ink-2">
        {n.text} {LIVE ? (user ? "Your account does not include this." : "Accounts are by invitation.") : "This is a demo, so you can step into the role."}
      </p>
      {LIVE ? !user && <Button href="/signin/" className="mt-7">Sign in</Button> : <Button className="mt-7" onClick={() => setRole(need)}>Continue as {need === "admin" ? "an admin" : "a researcher"}</Button>}
    </div>
  );
}
