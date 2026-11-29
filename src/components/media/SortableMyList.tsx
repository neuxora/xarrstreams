"use client";

import * as React from "react";
import Link from "next/link";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Film, GripVertical, Play, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/layout/LanguageProvider";
import { saveMyList } from "@/lib/storage";
import type { MyListItem } from "@/types/media";

function getMyListHref(item: MyListItem): string {
  if (item.mediaType === "movie") return `/watch/movie/${item.id}`;
  if (item.mediaType === "tv") return `/watch/tv/${item.id}/1/1`;
  return `/watch/anime/${item.id}/1`;
}

function SortableCard({
  item,
  onRemove,
  watchLabel,
}: {
  item: MyListItem;
  onRemove: (key: string, title: string) => void;
  watchLabel: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.key });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
    opacity: isDragging ? 0.85 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#121215]"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#1E1E24]">
        <Link
          href={getMyListHref(item)}
          prefetch={false}
          aria-label={`Watch ${item.title}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
        >
          {item.posterPath ? (
            <img
              src={item.posterPath}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Film className="h-8 w-8 text-[#A1A1AA]" strokeWidth={1.75} />
            </div>
          )}
        </Link>

        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${item.title}`}
          className="absolute left-2 top-2 inline-flex h-9 w-9 cursor-grab items-center justify-center rounded-full bg-black/75 text-[#FAFAFA] border border-white/15 backdrop-blur-md active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
        >
          <GripVertical className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => onRemove(item.key, item.title)}
          aria-label={`Remove ${item.title} from My List`}
          className="absolute right-2 top-2 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/75 text-[#FAFAFA] border border-white/15 backdrop-blur-md hover:bg-[#E11D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <div className="pointer-events-none absolute bottom-2 left-2">
          <Badge variant="muted" className="uppercase text-[10px]">
            {item.mediaType}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <div>
          <Link
            href={getMyListHref(item)}
            prefetch={false}
            className="line-clamp-1 text-sm font-medium text-[#FAFAFA] hover:underline"
          >
            {item.title}
          </Link>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
            <span>{item.year || "TBA"}</span>
            {item.rating > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#FACC15]">
                <Star className="h-3 w-3 fill-[#FACC15]" />
                {item.rating}
              </span>
            )}
          </div>
        </div>

        <Button asChild size="sm" variant="secondary" className="w-full">
          <Link href={getMyListHref(item)} prefetch={false}>
            <Play className="h-3.5 w-3.5 fill-current" />
            {watchLabel}
          </Link>
        </Button>
      </div>
    </div>
  );
}

interface SortableMyListProps {
  items: MyListItem[];
  onChange: (items: MyListItem[]) => void;
}

export function SortableMyList({ items, onChange }: SortableMyListProps) {
  const { t } = useI18n();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.key === active.id);
    const newIndex = items.findIndex((i) => i.key === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(items, oldIndex, newIndex);
    onChange(reordered);
    saveMyList(reordered);
    toast.success(t.myList.orderSaved);

    void fetch("/api/my-list", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: reordered.map((i) => i.key) }),
    }).catch(() => {});
  };

  const handleRemove = (key: string, title: string) => {
    const next = items.filter((item) => item.key !== key);
    onChange(next);
    saveMyList(next);
    toast.success(`Removed "${title}" from My List`);
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-[#FAFAFA]">
          {t.myList.emptyTitle}
        </p>
        <p className="mx-auto max-w-md text-sm text-[#A1A1AA]">
          {t.myList.emptyDesc}
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button asChild>
            <Link href="/discover" prefetch={false}>
              {t.myList.exploreCatalog}
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/anime" prefetch={false}>
              {t.myList.browseAnime}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    /* Static DndContext id prevents Next.js hydration mismatch per AGENTS.md */
    <DndContext
      id="xarrstreams-mylist-dnd"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={items.map((i) => i.key)}
        strategy={rectSortingStrategy}
      >
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => (
            <SortableCard
              key={item.key}
              item={item}
              onRemove={handleRemove}
              watchLabel={t.myList.watch}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
