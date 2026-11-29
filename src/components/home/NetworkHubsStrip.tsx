import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { NETWORK_HUBS } from "@/lib/hubs";
import { cn } from "@/lib/utils";

interface NetworkHubsStripProps {
  compact?: boolean;
}

export function NetworkHubsStrip({ compact = false }: NetworkHubsStripProps) {
  return (
    <section
      aria-label="Studios and streaming hubs"
      className={cn(
        "space-y-4",
        compact ? "" : "px-4 sm:px-8"
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            Studios &amp; Networks
          </h2>
        </div>
        <Link
          href="/discover"
          className="text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          Browse all
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {NETWORK_HUBS.map((hub) => (
          <Link
            key={hub.slug}
            href={`/hub/${hub.slug}`}
            className="group relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] p-4 transition-colors hover:border-white/[0.2] hover:bg-[#17171B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hub.accent }}
              />
              <ArrowUpRight
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[#A1A1AA] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#FAFAFA]"
              />
            </div>

            <div className="space-y-1">
              <p className="font-display text-base font-bold tracking-tight text-[#FAFAFA]">
                {hub.name}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                {hub.badge}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
