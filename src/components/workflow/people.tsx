"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { usePolaris } from "@/lib/store";
import { Field } from "./fields";

interface Person {
  id: string;
  name: string;
  email: string;
  role: "researcher" | "admin";
  active: 0 | 1;
}

/** Live version only: who has an account, and how new people get one. */
export function People() {
  const { user } = usePolaris();
  const [people, setPeople] = useState<Person[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Person["role"]>("researcher");
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");
  const load = useCallback(() => api<{ users: Person[] }>("GET", "/admin/users").then((r) => setPeople(r.users), () => {}), []);
  useEffect(() => void load(), [load]);

  const attempt = async (fn: () => Promise<unknown>) => {
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
    }
  };

  return (
    <section className="mt-20 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" aria-labelledby="ppl">
      <div>
        <h2 id="ppl" className="display text-[clamp(30px,3.4vw,50px)]">People</h2>
        <ul className="mt-6 border-t-[1.5px] border-line">
          {people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b-[1.5px] border-line py-3">
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><span className="label">{p.name}</span> <span className="text-ink-3">{p.email}</span></span>
              <span className="text-ink-2">{p.active ? p.role : "Turned off"}</span>
              {p.email !== user?.email && (
                <Button variant="quiet" onClick={() => attempt(async () => (await api("PATCH", `/admin/users/${p.id}`, { active: !p.active }), load()))}>{p.active ? "Turn off" : "Turn on"}</Button>
              )}
            </li>
          ))}
        </ul>
      </div>
      <form
        className="grid content-start gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          setLink("");
          void attempt(async () => setLink((await api<{ link: string }>("POST", "/admin/invites", { email, role })).link));
        }}
      >
        <h3 className="label text-[24px]">Invite someone</h3>
        <Field label="Email">{(p) => <input {...p} type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Role">
          {(p) => (
            <select id={p.id} className="field" value={role} onChange={(e) => setRole(e.target.value as Person["role"])}>
              <option value="researcher">Researcher</option>
              <option value="admin">Admin</option>
            </select>
          )}
        </Field>
        <button className="btn btn-primary justify-self-start">Create invitation</button>
        {link && (
          <div role="status">
            <p className="text-ink-2">Send them this link. It works once, for three days, and is not shown again.</p>
            <p className="mt-2 select-all break-all rounded-[var(--radius)] bg-ground-2 p-3 text-[15px]">{link}</p>
          </div>
        )}
        {err && <p role="alert" className="font-medium text-red">{err}</p>}
      </form>
    </section>
  );
}
