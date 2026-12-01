"use client";

import * as React from "react";

interface InfiniteScrollSentinelProps {
  enabled: boolean;
  loading: boolean;
  onLoadMore: () => void | Promise<void>;
  rootMargin?: string;
  className?: string;
  children?: React.ReactNode;
}

export function InfiniteScrollSentinel({
  enabled,
  loading,
  onLoadMore,
  rootMargin = "320px 0px",
  className,
  children,
}: InfiniteScrollSentinelProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = React.useRef(onLoadMore);

  React.useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || !enabled || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void onLoadMoreRef.current();
        }
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, loading, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
