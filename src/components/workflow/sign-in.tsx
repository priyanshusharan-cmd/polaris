"use client";

import { useEffect, useState } from "react";
import { Button, PageHeader } from "@/components/ui";
import { useGo } from "@/components/transition";
import { LIVE } from "@/lib/api";
import { usePolaris } from "@/lib/store";
import { Field } from "./fields";

export function SignIn() {
  const { user, ready, signIn, acceptInvite, signOut } = usePolaris();
  const go = useGo();
  const [invite, setInvite] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = /^#invite=([\w-]{20,100})$/.exec(location.hash)?.[1];
    if (!token) return;
    setInvite(token);
    history.replaceState(history.state, "", location.pathname); // keep the token out of the address bar and history
  }, []);

  if (!LIVE)
    return (
      <PageHeader title="No account needed" lede="This is the demo version. Open the workspace and choose who you want to be.">
        <Button href="/upload/">Open the workspace</Button>
      </PageHeader>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const problem = invite ? await acceptInvite(invite, name.trim(), password) : await signIn(email.trim(), password);
    setBusy(false);
    setPassword("");
    setErr(problem ?? "");
    if (!problem) go("/upload/");
  };

  return (
    <>
      <PageHeader compact scene="night" title={user ? `Hello, ${user.name}` : invite ? "Welcome aboard" : "Sign in"} lede={user ? undefined : invite ? "Choose a name and a password to finish your account." : "For researchers and admins. The archive itself is open to everyone."} />
      <div className="wrap pt-14">
        {user ? (
          <div className="flex gap-3">
            <Button href={user.role === "admin" ? "/admin/" : "/upload/"}>Open the workspace</Button>
            <Button variant="ghost" onClick={() => void signOut()}>Sign out</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="grid max-w-[440px] gap-5">
            {invite ? (
              <Field label="Your name">{(p) => <input {...p} className="field" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            ) : (
              <Field label="Email">{(p) => <input {...p} type="email" className="field" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
            )}
            <Field label="Password" hint={invite ? "At least 12 characters. A few unrelated words work well." : undefined}>
              {(p) => <input {...p} type="password" className="field" autoComplete={invite ? "new-password" : "current-password"} required minLength={invite ? 12 : 1} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} />}
            </Field>
            {err && <p role="alert" className="font-medium text-red">{err}</p>}
            <button className="btn btn-primary justify-self-start" disabled={busy || !ready}>{busy ? "One moment" : invite ? "Create account" : "Sign in"}</button>
          </form>
        )}
      </div>
    </>
  );
}
