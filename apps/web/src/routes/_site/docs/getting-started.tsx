import { createFileRoute } from "@tanstack/react-router";
import { loaderHead } from "@/lib/head";
import { GettingStartedPage, getGettingStartedPage } from "../../-pages/getting-started";

export const Route = createFileRoute("/_site/docs/getting-started")({
  loader: () => getGettingStartedPage(),
  head: loaderHead,
  component: function Page() {
    return <GettingStartedPage data={Route.useLoaderData()} />;
  },
});
