"use client";

import { TaskPlan } from "@/components/ui/task-plan";

export function TaskPlanCell() {
  return (
    <TaskPlan
      title="Faster logins"
      steps={[
        { id: "1", title: "Read the session store", status: "done" },
        { id: "2", title: "Move reads to the cache", status: "in-progress" },
      ]}
    />
  );
}
