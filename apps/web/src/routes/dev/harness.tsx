import { createFileRoute, notFound } from "@tanstack/react-router";
import { DevHarnessPage } from "../-pages/dev-harness";

export const Route = createFileRoute("/dev/harness")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: () => (import.meta.env.DEV ? <DevHarnessPage /> : null),
});
