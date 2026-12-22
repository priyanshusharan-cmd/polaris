"use client";

import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { Button } from "@/components/ui";
import { Field } from "@/components/workflow/fields";
import { LIVE } from "@/lib/api";
import { usePolaris } from "@/lib/store";
import type { Resource } from "@/lib/types";

const blank = { name: "", email: "", affiliation: "", purpose: "" };

function check(f: typeof blank) {
  const e: Partial<typeof blank> = {};
  if (f.name.trim().length < 2) e.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Enter an email address like name@institute.in.";
  if (f.affiliation.trim().length < 2) e.affiliation = "Enter your school, institute or organisation.";
  if (f.purpose.trim().length < 20) e.purpose = "Say in a sentence or two how you will use it.";
  return e;
}

export function RequestDialog({ r, onClose, onSent }: { r: Resource; onClose: () => void; onSent: (ref: string) => void }) {
  const { requestAccess } = usePolaris();
  const [f, setF] = useState(blank);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [ref, setRef] = useState("");
  const errors = check(f);
  const show = tried ? errors : {};
  const on = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length || busy) return;
    setBusy(true);
    setFail("");
    const out = await requestAccess(r.id, { name: f.name.trim(), email: f.email.trim(), affiliation: f.affiliation.trim(), purpose: f.purpose.trim() });
    setBusy(false);
    if ("error" in out) return setFail(out.error);
    setRef(out.ref);
    onSent(out.ref);
  };

  return (
    <Dialog label={`Request access to ${r.title}`} onClose={onClose}>
      {ref ? (
        <div role="status">
          <h2 className="display pr-10 text-[38px]">Request sent</h2>
          <p className="mt-4 text-ink-2">
            An admin will read it. {LIVE ? "Come back to this page in this browser: the download opens here once it is approved. Keep this reference too, because it is the only key to your request." : "In this demo you can approve it yourself: open the workspace and switch to Admin."}
          </p>
          {LIVE && <p className="mt-4 select-all break-all rounded-[var(--radius)] bg-ground-2 p-4 text-[15px]">{ref}</p>}
          <Button className="mt-7" onClick={onClose}>Done</Button>
        </div>
      ) : (
        <form onSubmit={send} noValidate>
          <h2 className="display pr-10 text-[38px]">Request access</h2>
          <p className="mt-3 text-ink-2">{r.title}</p>
          <div className="mt-7 grid gap-5">
            <Field label="Your name" error={show.name}>{(p) => <input {...p} className="field" value={f.name} onChange={on("name")} autoComplete="name" maxLength={80} />}</Field>
            <Field label="Email" error={show.email}>{(p) => <input {...p} type="email" className="field" value={f.email} onChange={on("email")} autoComplete="email" maxLength={254} />}</Field>
            <Field label="Institution" error={show.affiliation}>{(p) => <input {...p} className="field" value={f.affiliation} onChange={on("affiliation")} autoComplete="organization" maxLength={120} />}</Field>
            <Field label="How will you use it?" error={show.purpose}>{(p) => <textarea {...p} rows={4} className="field" value={f.purpose} onChange={on("purpose")} maxLength={1000} />}</Field>
          </div>
          {fail && <p role="alert" className="mt-5 font-medium text-red">{fail}</p>}
          <button className="btn btn-primary mt-7" disabled={busy}>{busy ? "Sending" : "Send request"}</button>
        </form>
      )}
    </Dialog>
  );
}
