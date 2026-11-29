"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    void error;
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#121215] text-[#E11D48]">
        <AlertTriangle className="h-7 w-7" strokeWidth={1.75} />
      </div>

      <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
        Something Went Wrong
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A1A1AA]">
        An unexpected error occurred while loading this page. Try again or
        return to the home catalog.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Try Again
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
