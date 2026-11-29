"use client";

import * as React from "react";
import Link from "next/link";
import { Film, FolderPlus, Share2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  createPlaylist,
  deletePlaylist,
  toggleItemInPlaylist,
} from "@/lib/storage";
import { buildWatchHref } from "@/lib/urls";
import type { CustomPlaylist, MyListItem } from "@/types/media";

interface PlaylistsManagerProps {
  playlists: CustomPlaylist[];
  onChange: (next: CustomPlaylist[]) => void;
}

export function PlaylistsManager({
  playlists,
  onChange,
}: PlaylistsManagerProps) {
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createPlaylist(name, description);
    if (!created) {
      toast.error("Please enter a playlist name first.");
      return;
    }
    onChange([created, ...playlists]);
    setName("");
    setDescription("");
    toast.success(`Created playlist "${created.name}".`);
  };

  const handleDelete = (pl: CustomPlaylist) => {
    const next = deletePlaylist(pl.id);
    onChange(next);
    toast.success(`Deleted playlist "${pl.name}".`);
  };

  const handleRemoveItem = (pl: CustomPlaylist, item: MyListItem) => {
    const res = toggleItemInPlaylist(pl.id, item);
    onChange(res.playlists);
    toast.success(`Removed "${item.title}" from "${pl.name}".`);
  };

  const handleSharePlaylist = async (pl: CustomPlaylist) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const lines = [
      `XarrStreams Playlist: ${pl.name}`,
      ...(pl.description ? [pl.description] : []),
      "",
      ...pl.items.map(
        (item, idx) => `${idx + 1}. ${item.title} (${origin}${buildWatchHref(item)})`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success(`Copied shareable link list for "${pl.name}".`);
    } catch {
      toast.error("Unable to copy playlist links.");
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#121215] p-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="playlist-name-input"
            className="text-xs font-medium text-[#D4D4D8]"
          >
            Playlist Name
          </label>
          <input
            id="playlist-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Weekend Marathon, Top Anime..."
            className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="playlist-desc-input"
            className="text-xs font-medium text-[#D4D4D8]"
          >
            Short Note (Optional)
          </label>
          <input
            id="playlist-desc-input"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Curated sci-fi and thriller picks..."
            className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
          />
        </div>

        <Button type="submit" className="h-10">
          <FolderPlus className="h-4 w-4" />
          Create Playlist
        </Button>
      </form>

      {playlists.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-10 text-center text-sm text-[#A1A1AA]">
          No custom playlists yet. Create your first folder above or use the
          Playlist button on any watch page.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {playlists.map((pl) => (
            <section
              key={pl.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#121215] p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h2 className="truncate font-display text-lg font-semibold text-[#FAFAFA]">
                      {pl.name}
                    </h2>
                    {pl.description && (
                      <p className="line-clamp-2 text-xs text-[#A1A1AA]">
                        {pl.description}
                      </p>
                    )}
                    <p className="text-xs text-[#A1A1AA] tabular-nums">
                      {pl.items.length}{" "}
                      {pl.items.length === 1 ? "title" : "titles"}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      aria-label={`Share playlist ${pl.name}`}
                      onClick={() => void handleSharePlaylist(pl)}
                    >
                      <Share2 className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`Delete playlist ${pl.name}`}
                      onClick={() => handleDelete(pl)}
                    >
                      <Trash2 className="h-4 w-4 text-[#FDA4AF]" />
                    </Button>
                  </div>
                </div>

                {pl.items.length === 0 ? (
                  <p className="rounded-xl border border-white/[0.06] bg-[#09090B]/60 px-3 py-4 text-center text-xs text-[#A1A1AA]">
                    This folder is empty. Add titles using the Playlist button
                    on any watch page.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {pl.items.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#09090B]/70 p-2"
                      >
                        <Link
                          href={buildWatchHref(item)}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                        >
                          <div className="h-12 w-9 shrink-0 overflow-hidden rounded-md bg-[#1E1E24]">
                            {item.posterPath ? (
                              <img
                                src={item.posterPath}
                                alt={item.title}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <Film className="h-4 w-4 text-[#A1A1AA]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#FAFAFA]">
                              {item.title}
                            </p>
                            <p className="text-xs uppercase text-[#A1A1AA]">
                              {item.mediaType}
                              {item.year ? ` · ${item.year}` : ""}
                            </p>
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(pl, item)}
                          aria-label={`Remove ${item.title} from ${pl.name}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
