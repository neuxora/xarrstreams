import { createBrowserHistory, createRouter } from "@tanstack/react-router";
import ErrorPage from "@/components/layout/ErrorPage";
import Loading from "@/components/layout/PageLoading";
import NotFoundPage from "@/components/layout/NotFoundPage";
import { routeTree } from "./routeTree.gen";

/**
 * Filter katalog dan pemutar mengganti URL lewat history.replaceState. Bawaan TanStack
 * menganggapnya navigasi: halaman tergulir ke atas dan pemutar dimuat ulang.
 */
function browserHistory() {
  const replaceState = window.history.replaceState;
  const history = createBrowserHistory();
  window.history.replaceState = function (state, title, url) {
    replaceState.call(this, state ?? this.state, title, url);
  };
  return history;
}

export function getRouter() {
  return createRouter({
    routeTree,
    history: typeof window === "undefined" ? undefined : browserHistory(),
    scrollRestoration: true,
    defaultPreload: false,
    defaultStaleTime: 300_000,
    defaultPendingMs: 200,
    defaultRemountDeps: ({ params }) => params,
    // Query string dibiarkan utuh; kalau ditulis ulang, server membalas dengan redirect.
    parseSearch: (search) => (search.length > 1 ? { raw: search } : {}),
    stringifySearch: ({ raw }) => raw ?? "",
    defaultPendingComponent: Loading,
    defaultErrorComponent: ({ error, reset }) => <ErrorPage error={error as Error} reset={reset} />,
    defaultNotFoundComponent: NotFoundPage,
  });
}
