import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Layers } from "lucide-react";
import { CollectionProgressGrid } from "@/components/media/CollectionProgressGrid";
import { getCollectionDetail } from "@/lib/tmdb";
import { shortenPageCache } from "@/lib/short-cache";

export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const collection = await getCollectionDetail(Number(id));
  if (!collection) {
    return { title: "Collection Not Found" };
  }
  return {
    title: `${collection.name} — Saga Collection`,
    description:
      collection.overview ||
      `Watch all ${collection.parts.length} films in ${collection.name} in order on XarrStreams.`,
    openGraph: {
      title: `${collection.name} | XarrStreams`,
      description:
        collection.overview ||
        `Watch all ${collection.parts.length} films in ${collection.name}.`,
      images: collection.backdropUrl
        ? [{ url: collection.backdropUrl }]
        : collection.posterUrl
        ? [{ url: collection.posterUrl }]
        : [],
    },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { id } = await params;
  const collectionId = Number(id);
  if (!Number.isFinite(collectionId) || collectionId <= 0) {
    notFound();
  }
  const collection = await getCollectionDetail(collectionId);
  if (!collection) await shortenPageCache();
  const title = collection?.name || `Collection #${collectionId}`;
  const overview =
    collection?.overview ||
    "Browse and track franchise installments in chronological release order.";
  const parts = collection?.parts || [];

  return (
    <div className="min-h-screen pb-24">
      <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#09090B] pt-24">
        {collection?.backdropUrl && (
          <img
            src={collection.backdropUrl}
            alt={title}
            className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[2px]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/80 to-[#09090B]/60" />

        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-end sm:px-8">
          {collection?.posterUrl && (
            <div className="hidden aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#121215] shadow-2xl sm:block">
              <img
                src={collection.posterUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#F7F4EF]">
              <Layers className="h-3.5 w-3.5 text-[#E11D48]" />
              Franchise Collection · {parts.length} Films
            </span>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
              {overview}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-8">
        <CollectionProgressGrid parts={parts} />
      </div>
    </div>
  );
}
