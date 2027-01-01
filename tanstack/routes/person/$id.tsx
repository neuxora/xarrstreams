import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";
import Link from "@/components/ui/link";
import { User } from "lucide-react";
import { z } from "zod";
import { CatalogGrid } from "@/components/media/CatalogGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPersonDetail } from "@/lib/tmdb";
import { cacheHeaders, pageHead } from "../../page";

const getPerson = createServerFn({ method: "GET" })
  .validator(z.number())
  .handler(async ({ data: id }) => {
    const person = await getPersonDetail(id);
    setResponseHeaders(new Headers(cacheHeaders(86400, Boolean(person))));
    return person;
  });

export const Route = createFileRoute("/person/$id")({
  loader: ({ params }) => getPerson({ data: Number(params.id) || 0 }),
  head: ({ loaderData: person, params }) => {
    if (!person) {
      return pageHead(
        `Actor Profile #${params.id} | XarrStreams`,
        "Explore actor biography and filmography on XarrStreams."
      );
    }
    const description =
      person.biography.slice(0, 160) ||
      `Explore movies and TV series featuring ${person.name}.`;
    return pageHead(`${person.name} — Filmography & Profile | XarrStreams`, description, {
      title: `${person.name} | XarrStreams`,
      description,
      image: person.profileUrl,
    });
  },
  component: PersonPage,
});

function PersonPage() {
  const { id } = Route.useParams();
  const person = Route.useLoaderData();

  if (!person) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 pb-24 pt-24 sm:px-8">
        <h1 className="font-display text-3xl font-bold text-[#FAFAFA]">
          Actor Profile Unavailable
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Metadata for person #{id} could not be retrieved right now.
        </p>
        <Button asChild variant="secondary">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 pb-24 pt-24 sm:px-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-white/[0.08] bg-[#121215] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] md:flex-row md:items-start">
        <div className="w-40 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#1E1E24] sm:w-48">
          <div className="aspect-[3/4] w-full">
            {person.profileUrl ? (
              <img
                src={person.profileUrl}
                alt={person.name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#A1A1AA]">
                <User className="h-12 w-12 opacity-50" strokeWidth={1.5} />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {person.knownForDepartment && (
              <Badge variant="warm">{person.knownForDepartment}</Badge>
            )}
            {person.birthday && (
              <Badge variant="muted" className="tabular-nums">
                Born {person.birthday}
              </Badge>
            )}
            {person.placeOfBirth && (
              <span className="text-xs text-[#A1A1AA]">
                {person.placeOfBirth}
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
            {person.name}
          </h1>

          <p className="max-w-3xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            {person.biography ||
              `Featured credits and appearances for ${person.name}.`}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#FAFAFA]">
          Known For &amp; Filmography
        </h2>
        <CatalogGrid items={person.credits} />
      </section>
    </div>
  );
}
