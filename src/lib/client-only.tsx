import * as React from "react";
import { ClientOnly } from "@tanstack/react-router";

/** Semua pemakaian di repo ini `ssr: false`, jadi hanya itu yang didukung. */
export default function dynamic<P extends object>(
  load: () => Promise<React.ComponentType<P>>,
  options: { ssr: false; loading?: () => React.ReactNode }
) {
  const Lazy = React.lazy(async () => ({ default: await load() }));
  return function Dynamic(props: P) {
    const fallback = options.loading?.() ?? null;
    return (
      <ClientOnly fallback={fallback}>
        <React.Suspense fallback={fallback}>
          <Lazy {...props} />
        </React.Suspense>
      </ClientOnly>
    );
  };
}
