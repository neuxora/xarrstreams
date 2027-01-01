const TRACKER = /^(utm_[^=]*|fbclid|gclid|gbraid|wbraid|msclkid|ttclid|twclid|igshid|igsh|yclid|mc_cid|mc_eid|_gl)(=|$)/i;

/** Mengembalikan URL tanpa parameter pelacak, atau null bila tidak ada yang perlu dibuang. */
export function stripTracking(href: string): string | null {
  const url = new URL(href);
  const parts = url.search.slice(1).split("&");
  const kept = parts.filter((part) => !TRACKER.test(part));
  if (kept.length === parts.length) return null;
  url.search = kept.join("&");
  return url.href;
}
