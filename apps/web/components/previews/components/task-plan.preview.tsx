"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TaskPlan, type TaskPlanStep } from "@/components/ui/task-plan";

const START: TaskPlanStep[] = [
  { id: "read", title: "Read the session store", status: "pending", detail: "src/session/store.ts" },
  {
    id: "cache",
    title: "Move reads to the cache layer",
    status: "pending",
    steps: [
      { id: "cache-get", title: "Wrap get() in the cache", status: "pending" },
      { id: "cache-set", title: "Write through on set()", status: "pending" },
    ],
  },
  { id: "legacy", title: "Keep old keys readable", status: "pending" },
  { id: "tests", title: "Run the test suite", status: "pending" },
];

type Move = (steps: TaskPlanStep[]) => TaskPlanStep[];

const set = (id: string, status: TaskPlanStep["status"], detail?: string): Move => {
  const visit = (steps: TaskPlanStep[]): TaskPlanStep[] =>
    steps.map((step) =>
      step.id === id
        ? { ...step, status, ...(detail !== undefined ? { detail } : {}) }
        : step.steps
          ? { ...step, steps: visit([...step.steps]) }
          : step,
    );
  return visit;
};

const addAfter = (after: string, step: TaskPlanStep): Move => (steps) => {
  const index = steps.findIndex((each) => each.id === after);
  return [...steps.slice(0, index + 1), step, ...steps.slice(index + 1)];
};

// What the agent reports, one move every beat.
const SCRIPT: Move[] = [
  set("read", "in-progress"),
  set("read", "done"),
  set("cache", "in-progress"),
  set("cache-get", "in-progress"),
  set("cache-get", "done"),
  set("cache-set", "in-progress"),
  addAfter("cache", { id: "ttl", title: "Pick a TTL for session keys", status: "pending" }),
  set("cache-set", "done"),
  set("cache", "done"),
  set("ttl", "skipped", "Using the default of 15 minutes"),
  set("legacy", "in-progress"),
  set("legacy", "done"),
  set("tests", "in-progress"),
  set("tests", "failed", "2 failed in store.test.ts: expired keys are still read"),
];

const BEAT_MS = 1100;

export function TaskPlanPreview() {
  const [run, setRun] = useState(0);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (beat >= SCRIPT.length) return;
    const timer = setTimeout(() => setBeat((now) => now + 1), BEAT_MS);
    return () => clearTimeout(timer);
  }, [beat]);

  const steps = SCRIPT.slice(0, beat).reduce<TaskPlanStep[]>((now, move) => move(now), START);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <TaskPlan key={run} title="Cache the session store" steps={steps} />
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setRun((now) => now + 1);
          setBeat(0);
        }}
      >
        Run again
      </Button>
    </div>
  );
}
