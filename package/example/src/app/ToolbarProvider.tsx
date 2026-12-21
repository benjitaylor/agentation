"use client";

import { Agentation } from "agentation";

export function ToolbarProvider() {
  const endpoint = process.env.NODE_ENV === "development"
    ? "http://localhost:4747"
    : undefined;

  return <Agentation endpoint={endpoint} />;
}
