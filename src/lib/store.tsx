"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { resources as seedResources } from "@/data/resources";
import type { ApprovalEvent, OutreachPost, Resource, ResourceStatus, Role } from "./types";
import { canTransition } from "./workflow";

/**
 * Client-side store for the prototype. Everything persists to localStorage
 * so the demo flow (upload → review → publish → post) survives reloads.
 */
interface PolarisState {
  role: Role;
  setRole: (r: Role) => void;
  resources: Resource[];
  addResource: (r: Resource) => void;
  transition: (id: string, to: ResourceStatus, note?: string) => boolean;
  history: ApprovalEvent[];
  posts: OutreachPost[];
  addPost: (p: OutreachPost) => void;
  updatePost: (id: string, patch: Partial<OutreachPost>) => void;
  reset: () => void;
  ready: boolean;
}

const Ctx = createContext<PolarisState | null>(null);
const KEY = "polaris:v1";

interface Persisted {
  role: Role;
  added: Resource[];
  statusOverrides: Record<string, ResourceStatus>;
  history: ApprovalEvent[];
  posts: OutreachPost[];
}

const empty: Persisted = { role: "visitor", added: [], statusOverrides: {}, history: [], posts: [] };

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

export function PolarisProvider({ children }: { children: React.ReactNode }) {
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

  const resources = useMemo(() => {
    const all = [...state.added, ...seedResources];
    return all.map((r) =>
      state.statusOverrides[r.id] ? ({ ...r, status: state.statusOverrides[r.id] } as Resource) : r,
    );
  }, [state.added, state.statusOverrides]);

  const setRole = useCallback((role: Role) => setState((s) => ({ ...s, role })), []);

  const addResource = useCallback(
    (r: Resource) => setState((s) => ({ ...s, added: [r, ...s.added] })),
    [],
  );

  const transition = useCallback(
    (id: string, to: ResourceStatus, note?: string) => {
      const current = resources.find((r) => r.id === id);
      if (!current || !canTransition(current.status, to)) return false;
      const by = state.role === "admin" ? "Admin · Outreach cell" : "Researcher";
      setState((s) => ({
        ...s,
        statusOverrides: { ...s.statusOverrides, [id]: to },
        history: [
          { resourceId: id, from: current.status, to, by, note, at: new Date().toISOString() },
          ...s.history,
        ],
      }));
      return true;
    },
    [resources, state.role],
  );

  const addPost = useCallback(
    (p: OutreachPost) => setState((s) => ({ ...s, posts: [p, ...s.posts] })),
    [],
  );

  const updatePost = useCallback(
    (id: string, patch: Partial<OutreachPost>) =>
      setState((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
    [],
  );

  const reset = useCallback(() => setState({ ...empty, role: state.role }), [state.role]);

  const value: PolarisState = {
    role: state.role,
    setRole,
    resources,
    addResource,
    transition,
    history: state.history,
    posts: state.posts,
    addPost,
    updatePost,
    reset,
    ready,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePolaris() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePolaris must be used inside <PolarisProvider>");
  return v;
}
