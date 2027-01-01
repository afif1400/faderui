import { type ComponentType, lazy, Suspense, useState } from "react";

export type LazyComponent = ComponentType & {
  /** Loads the code now, so the next mount draws at once instead of leaving its place empty. */
  preload: () => Promise<void>;
};

export type PreviewRegistration = {
  key: string;
  Component: LazyComponent;
};

// Every preview is a client component dragging the library + motion with it.
// Lazy chunks keep a page's JS limited to the previews it actually renders.
// Prerendering waits for each chunk, so the HTML still has the preview.
export function lazyComponent(load: () => Promise<ComponentType>): LazyComponent {
  let loaded: ComponentType | undefined;
  const Lazy = lazy(() => load().then((component) => ({ default: component })));

  function Preview() {
    // Chosen once per mount: another type on a later render would start the demo over.
    const [Component] = useState<ComponentType>(() => loaded ?? Lazy);
    return (
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    );
  }

  Preview.preload = async () => {
    try {
      loaded ??= await load();
    } catch {
      // Not loaded, so the mount asks for the code again and reports what went wrong.
    }
  };
  return Preview;
}

export function lazyPreview(key: string, load: () => Promise<ComponentType>): PreviewRegistration {
  return { key, Component: lazyComponent(load) };
}
