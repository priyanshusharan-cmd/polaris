"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { resources as seedResources } from "@/data/resources";
import { api, ApiError, LIVE } from "./api";
import type { AccessRequest, ApprovalEvent, OutreachPost, Resource, ResourceStatus, Role } from "./types";
import { canTransition } from "./workflow";

/**
 * One interface, two places to keep things. The demo keeps everything in this browser so the
 * whole flow can be tried on a static host; the live build asks the server, which has the last word.
 * Actions resolve to null when they worked, or to a sentence saying why they did not.
 */
type Outcome = Promise<string | null>;

export interface User {
  name: string;
  email: string;
  role: Exclude<Role, "visitor">;
}

interface PolarisState {
  role: Role;
  user: User | null;
  /** Demo only: try the site as somebody else */
  setRole: (r: Role) => void;
  signIn: (email: string, password: string) => Outcome;
  acceptInvite: (token: string, name: string, password: string) => Outcome;
  signOut: () => Outcome;
  resources: Resource[];
  /** Ids of records this person added */
  mine: Set<string>;
  addResource: (r: Resource, file: File | null) => Promise<{ id: string } | { error: string }>;
  transition: (id: string, to: ResourceStatus, note?: string) => Outcome;
  history: ApprovalEvent[];
  posts: OutreachPost[];
  addPost: (p: OutreachPost) => Outcome;
  updatePost: (id: string, patch: Partial<OutreachPost>) => Outcome;
  requests: AccessRequest[];
  requestAccess: (resourceId: string, form: { name: string; email: string; affiliation: string; purpose: string }) => Promise<{ ref: string } | { error: string }>;
  decide: (id: string, decision: "approved" | "denied") => Outcome;
  reset: () => void;
  ready: boolean;
  /** Set when the live server cannot be reached */
  problem: string | null;
}

const Ctx = createContext<PolarisState | null>(null);
const KEY = "polaris:v2";

interface Persisted {
  role: Role;
  added: Resource[];
  statusOverrides: Record<string, ResourceStatus>;
  history: ApprovalEvent[];
  posts: OutreachPost[];
  requests: AccessRequest[];
}
const empty: Persisted = { role: "visitor", added: [], statusOverrides: {}, history: [], posts: [], requests: [] };

/** Saved state is input like any other: anything with the wrong shape is dropped. */
function load(): Persisted {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw !== "object") return empty;
    const list = <T,>(v: unknown) => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as T[]) : []);
    return {
      role: ["visitor", "researcher", "admin"].includes(raw.role) ? raw.role : "visitor",
      added: list<Resource>(raw.added).filter((r) => typeof r.id === "string" && typeof r.title === "string" && Array.isArray(r.tags) && Array.isArray(r.authors)),
      statusOverrides: raw.statusOverrides && typeof raw.statusOverrides === "object" ? raw.statusOverrides : {},
      history: list(raw.history),
      posts: list(raw.posts),
      requests: list(raw.requests),
    };
  } catch {
    return empty;
  }
}

const say = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");

export function PolarisProvider({ children }: { children: React.ReactNode }) {
  const value = LIVE ? useLive() : useDemo(); // eslint-disable-line react-hooks/rules-of-hooks -- fixed at build time
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function useDemo(): PolarisState {
  const [state, setState] = useState<Persisted>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(load());
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable: keep in memory */
    }
  }, [state, ready]);

  const resources = useMemo(
    () => [...state.added, ...seedResources].map((r) => (state.statusOverrides[r.id] ? ({ ...r, status: state.statusOverrides[r.id] } as Resource) : r)),
    [state.added, state.statusOverrides],
  );
  const mine = useMemo(() => new Set(state.added.map((r) => r.id)), [state.added]);

  return {
    role: state.role,
    user: null,
    setRole: useCallback((role) => setState((s) => ({ ...s, role })), []),
    signIn: async () => null,
    acceptInvite: async () => null,
    signOut: async () => null,
    resources,
    mine,
    addResource: async (r) => {
      setState((s) => ({ ...s, added: [r, ...s.added] }));
      return { id: r.id };
    },
    transition: async (id, to, note) => {
      const current = resources.find((r) => r.id === id);
      if (!current || !canTransition(current.status, to)) return "The record has already moved on.";
      const by = state.role === "admin" ? "Admin" : "Researcher";
      setState((s) => ({
        ...s,
        statusOverrides: { ...s.statusOverrides, [id]: to },
        history: [{ resourceId: id, from: current.status, to, by, note, at: new Date().toISOString() }, ...s.history],
      }));
      return null;
    },
    history: state.history,
    posts: state.posts,
    addPost: async (p) => {
      setState((s) => ({ ...s, posts: [p, ...s.posts] }));
      return null;
    },
    updatePost: async (id, patch) => {
      setState((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
      return null;
    },
    requests: state.requests,
    requestAccess: async (resourceId, form) => {
      const id = `req-${Date.now()}`;
      const resourceTitle = resources.find((r) => r.id === resourceId)?.title ?? "";
      setState((s) => ({ ...s, requests: [{ id, resourceId, resourceTitle, ...form, decision: "pending", createdAt: new Date().toISOString() }, ...s.requests] }));
      return { ref: id };
    },
    decide: async (id, decision) => {
      setState((s) => ({ ...s, requests: s.requests.map((r) => (r.id === id ? { ...r, decision } : r)) }));
      return null;
    },
    reset: useCallback(() => setState((s) => ({ ...empty, role: s.role })), []),
    ready,
    problem: null,
  };
}

function useLive(): PolarisState {
  const [user, setUser] = useState<User | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [history, setHistory] = useState<ApprovalEvent[]>([]);
  const [posts, setPosts] = useState<OutreachPost[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const { user } = await api<{ user: User | null }>("GET", "/session");
      const pages: Resource[] = [];
      for (let page = 1; page <= 20; page++) {
        const r = await api<{ total: number; resources: Resource[] }>("GET", `/resources?size=100&page=${page}`);
        pages.push(...r.resources);
        if (pages.length >= r.total) break;
      }
      setUser(user);
      setResources(pages);
      setMine(new Set(user ? (await api<{ ids: string[] }>("GET", "/mine")).ids : []));
      setHistory(user ? (await api<{ history: ApprovalEvent[] }>("GET", "/history")).history : []);
      const admin = user?.role === "admin";
      setPosts(admin ? (await api<{ posts: OutreachPost[] }>("GET", "/posts")).posts : []);
      setRequests(admin ? (await api<{ requests: AccessRequest[] }>("GET", "/admin/requests")).requests : []);
      setProblem(null);
    } catch (e) {
      setProblem(say(e));
    }
    setReady(true);
  }, []);
  useEffect(() => void refresh(), [refresh]);

  const run = async (fn: () => Promise<unknown>): Outcome => {
    try {
      await fn();
      return null;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 409)) void refresh();
      return say(e);
    }
  };

  return {
    role: user?.role ?? "visitor",
    user,
    setRole: () => {},
    signIn: (email, password) => run(async () => { await api("POST", "/session", { email, password }); await refresh(); }),
    acceptInvite: (token, name, password) => run(async () => { await api("POST", "/invites/accept", { token, name, password }); await refresh(); }),
    signOut: () => run(async () => { await api("DELETE", "/session"); await refresh(); }),
    resources,
    mine,
    addResource: async (r, file) => {
      // the server decides these itself and refuses them from outside
      const decided = new Set(["id", "status", "views", "downloads", "hasFile"]);
      const input = Object.fromEntries(Object.entries(r).filter(([k, v]) => !decided.has(k) && v !== undefined));
      let made: string | null = null;
      try {
        const { resource } = await api<{ resource: Resource }>("POST", "/resources", input);
        made = resource.id;
        if (file) await api("PUT", `/resources/${made}/file`, file, { "x-file-name": encodeURIComponent(file.name) });
        await api("POST", `/resources/${made}/transition`, { to: "submitted" });
        await refresh();
        return { id: made };
      } catch (e) {
        await refresh();
        return { error: made ? `The record was saved as a draft, but not sent: ${say(e)}` : say(e) };
      }
    },
    transition: (id, to, note) =>
      run(async () => {
        const { resource } = await api<{ resource: Resource }>("POST", `/resources/${id}/transition`, { to, ...(note ? { note } : {}) });
        setResources((all) => all.map((r) => (r.id === id ? resource : r)));
        setHistory((await api<{ history: ApprovalEvent[] }>("GET", "/history")).history);
      }),
    history,
    posts,
    addPost: (p) =>
      run(async () => {
        const { post } = await api<{ post: OutreachPost }>("POST", "/posts", {
          resourceId: p.resourceId, channel: p.channel, text: p.text, hashtags: p.hashtags,
          status: p.status === "scheduled" ? "scheduled" : "draft", ...(p.scheduledFor ? { scheduledFor: p.scheduledFor } : {}),
        });
        setPosts((all) => [post, ...all]);
      }),
    updatePost: (id, patch) =>
      run(async () => {
        const body = Object.fromEntries(Object.entries({ text: patch.text, status: patch.status, scheduledFor: patch.scheduledFor }).filter(([, v]) => v !== undefined));
        const { post } = await api<{ post: OutreachPost }>("PATCH", `/posts/${id}`, body);
        setPosts((all) => all.map((p) => (p.id === id ? post : p)));
      }),
    requests,
    requestAccess: async (resourceId, form) => {
      try {
        return await api<{ ref: string }>("POST", `/resources/${resourceId}/requests`, form);
      } catch (e) {
        return { error: say(e) };
      }
    },
    decide: (id, decision) =>
      run(async () => {
        await api("POST", `/admin/requests/${id}`, { decision });
        setRequests((all) => all.map((r) => (r.id === id ? { ...r, decision } : r)));
      }),
    reset: () => {},
    ready,
    problem,
  };
}

export function usePolaris() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePolaris must be used inside <PolarisProvider>");
  return v;
}
