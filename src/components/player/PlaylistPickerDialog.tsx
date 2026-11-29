"use client";

import * as React from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { CustomPlaylist } from "@/types/media";

interface PlaylistPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaKey: string;
  title: string;
  playlists: CustomPlaylist[];
  onTogglePlaylistItem: (playlistId: string, playlistName: string) => void;
  onCreatePlaylistAndAdd: (name: string) => void;
}

export function PlaylistPickerDialog({
  open,
  onOpenChange,
  mediaKey,
  title,
  playlists,
  onTogglePlaylistItem,
  onCreatePlaylistAndAdd,
}: PlaylistPickerDialogProps) {
  const [newPlaylistName, setNewPlaylistName] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    onCreatePlaylistAndAdd(newPlaylistName);
    setNewPlaylistName("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save to Custom Playlist</DialogTitle>
          <DialogDescription>
            Organize &ldquo;{title}&rdquo; into your personal watch folders.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder="New playlist name..."
            aria-label="New playlist name"
            className="h-10 flex-1 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#F7F4EF]"
          />
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" />
            Create
          </Button>
        </form>

        <div className="max-h-64 space-y-2 overflow-y-auto pt-1">
          {playlists.length === 0 ? (
            <p className="rounded-xl border border-white/[0.06] bg-[#09090B]/60 p-4 text-center text-xs text-[#A1A1AA]">
              No custom playlists yet. Create your first folder above.
            </p>
          ) : (
            playlists.map((pl) => {
              const checked = pl.items.some((i) => i.key === mediaKey);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onTogglePlaylistItem(pl.id, pl.name)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                    checked
                      ? "border-emerald-500/40 bg-emerald-500/15 text-[#FAFAFA]"
                      : "border-white/[0.08] bg-[#141418] text-[#D4D4D8] hover:bg-white/[0.08]"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{pl.name}</p>
                    <p className="text-xs text-[#A1A1AA] tabular-nums">
                      {pl.items.length}{" "}
                      {pl.items.length === 1 ? "title" : "titles"}
                    </p>
                  </div>
                  {checked && (
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
