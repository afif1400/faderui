import { type ComponentType, lazy, Suspense } from "react";

export type PreviewRegistration = {
  key: string;
  Component: ComponentType;
};

// Every preview is a client component dragging the library + motion with it.
// Lazy chunks keep a page's JS limited to the previews it actually renders.
// Prerendering waits for each chunk, so the HTML still has the preview.
export function lazyPreview(
  key: string,
  load: () => Promise<ComponentType>,
): PreviewRegistration {
  const Lazy = lazy(() => load().then((component) => ({ default: component })));
  return {
    key,
    Component: function Preview() {
      return (
        <Suspense fallback={null}>
          <Lazy />
        </Suspense>
      );
    },
  };
}
