"use client";

import dynamic from "next/dynamic";

/** The scene is large and purely visual, so the words never wait for it. */
export const World = dynamic(() => import("./world").then((m) => m.World), { ssr: false });
