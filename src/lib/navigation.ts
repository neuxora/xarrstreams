import * as React from "react";
import { useLocation, useRouter as useTanStackRouter } from "@tanstack/react-router";

export function usePathname() {
  return useLocation({ select: (location) => location.pathname });
}

export function useRouter() {
  const router = useTanStackRouter();
  return React.useMemo(
    () => ({
      push: (href: string) => void router.navigate({ href }),
      replace: (href: string) => void router.navigate({ href, replace: true }),
      back: () => router.history.back(),
      refresh: () => void router.invalidate(),
    }),
    [router]
  );
}
