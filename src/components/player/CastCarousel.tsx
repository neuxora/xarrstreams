"use client";

import * as React from "react";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, User } from "lucide-react";
import type { CastMember } from "@/types/media";

export function CastCarousel({ cast }: { cast: CastMember[] }) {
  const members = cast.slice(0, 12);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    dragFree: true,
    containScroll: "trimSnaps",
    align: "start",
  });

  if (members.length === 0) return null;

  return (
    <section className="group/cast mx-auto max-w-6xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
          Cast
        </h2>

        <div className="hidden items-center gap-1.5 opacity-0 transition-opacity group-hover/cast:opacity-100 md:flex">
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="Scroll Cast left"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-[#121215]/90 text-[#FAFAFA] hover:bg-[#1E1E24] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            aria-label="Scroll Cast right"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-[#121215]/90 text-[#FAFAFA] hover:bg-[#1E1E24] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex gap-3.5">
          {members.map((actor) => (
            <Link
              key={actor.id}
              href={`/person/${actor.id}`}
              prefetch={false}
              aria-label={`View filmography of ${actor.name}`}
              className="group min-w-[132px] max-w-[132px] shrink-0 space-y-2 rounded-xl sm:min-w-[152px] sm:max-w-[152px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              <div className="aspect-[3/4] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#1E1E24]">
                {actor.profileUrl ? (
                  <img
                    src={actor.profileUrl}
                    alt={actor.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#A1A1AA]">
                    <User className="h-9 w-9 opacity-50" strokeWidth={1.5} />
                  </div>
                )}
              </div>

              <div className="space-y-0.5 px-0.5">
                <p className="truncate text-sm font-medium text-[#FAFAFA] group-hover:underline">
                  {actor.name}
                </p>
                {actor.character && (
                  <p className="truncate text-xs text-[#A1A1AA]">
                    {actor.character}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
