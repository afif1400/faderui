"use client";

import { useState } from "react";
import { DiffReview, type DiffReviewDecisions, type DiffReviewFile } from "@/components/ui/diff-review";

const STORE_BEFORE = `export type Session = { id: string; user: string; expires: number };

const FILE = "sessions.json";

async function load(): Promise<Record<string, Session>> {
  const text = await readFile(FILE, "utf8");
  return JSON.parse(text);
}

export async function getSession(id: string) {
  const all = await load();
  return all[id] ?? null;
}

export async function saveSession(session: Session) {
  const all = await load();
  all[session.id] = session;
  await writeFile(FILE, JSON.stringify(all));
}

export async function dropSession(id: string) {
  const all = await load();
  delete all[id];
  await writeFile(FILE, JSON.stringify(all));
}
`;

const STORE_AFTER = `export type Session = { id: string; user: string; expires: number };

const FILE = "sessions.json";

async function load(): Promise<Record<string, Session>> {
  const text = await readFile(FILE, "utf8");
  return JSON.parse(text);
}

export async function getSession(id: string) {
  const hit = cache.get(id);
  if (hit && hit.expires > Date.now()) return hit;
  const all = await load();
  return all[id] ?? null;
}

export async function saveSession(session: Session) {
  const all = await load();
  all[session.id] = session;
  cache.set(session.id, session);
  await writeFile(FILE, JSON.stringify(all, null, 2));
}

export async function dropSession(id: string) {
  const all = await load();
  delete all[id];
  await writeFile(FILE, JSON.stringify(all));
}
`;

const CACHE_AFTER = `const entries = new Map<string, Session>();

export const cache = {
  get: (id: string) => entries.get(id),
  set: (id: string, session: Session) => entries.set(id, session),
};
`;

const FILES: DiffReviewFile[] = [
  { path: "src/session/store.ts", before: STORE_BEFORE, after: STORE_AFTER },
  { path: "src/session/cache.ts", before: "", after: CACHE_AFTER },
];

export function DiffReviewPreview() {
  const [decisions, setDecisions] = useState<DiffReviewDecisions>({});
  return (
    <div className="w-full max-w-2xl">
      <DiffReview files={FILES} decisions={decisions} onDecisionsChange={setDecisions} />
    </div>
  );
}
