import Link from "@/components/ui/link";
import { Compass, Film, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#121215] text-[#E11D48]">
        <Film className="h-7 w-7" strokeWidth={1.75} />
      </div>

      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
        Error 404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A1A1AA]">
        The movie, series, or page you are looking for could not be found or may
        have moved.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/">
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/discover">
            <Compass className="h-4 w-4" />
            Browse Discover
          </Link>
        </Button>
      </div>
    </div>
  );
}
