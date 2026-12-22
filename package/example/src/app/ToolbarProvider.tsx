"use client";

import { AgentNote } from "@exploreinsight/agentnote";

export function ToolbarProvider() {
  const endpoint = process.env.NODE_ENV === "development"
    ? "http://localhost:4747"
    : undefined;

  return <AgentNote endpoint={endpoint} />;
}
