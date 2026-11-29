"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { NetworkHubLogo } from "@/components/home/NetworkHubLogo";
import { useI18n } from "@/components/layout/LanguageProvider";
import { NETWORK_HUBS } from "@/lib/hubs";
import { cn } from "@/lib/utils";

interface NetworkHubsStripProps {
  compact?: boolean;
}

export function NetworkHubsStrip({ compact = false }: NetworkHubsStripProps) {
  const { t } = useI18n();

  return (
    <section
      aria-label="Studios and streaming hubs"
      className={cn("space-y-4", compact ? "" : "px-4 sm:px-8")}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            {t.home.studiosNetworks}
          </h2>
        </div>
        <Link
          href="/discover"
          prefetch={false}
          className="text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          {t.home.browseAll}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {NETWORK_HUBS.map((hub) => (
          <Link
            key={hub.slug}
            href={`/hub/${hub.slug}`}
            prefetch={false}
            aria-label={`${hub.name} — ${hub.badge}`}
            className="group relative flex min-h-[108px] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] p-4 transition-all duration-300 hover:border-white/[0.22] hover:bg-[#17171B] sm:min-h-[116px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: `radial-gradient(circle at 50% 0%, ${hub.accent}24, transparent 72%)`,
              }}
            />

            <div className="relative z-10 transition-transform duration-300 group-hover:scale-105">
              <NetworkHubLogo slug={hub.slug} />
            </div>

            <span className="relative z-10 text-[10px] font-medium uppercase tracking-[0.14em] text-[#A1A1AA] transition-colors group-hover:text-[#D4D4D8]">
              {hub.badge}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
