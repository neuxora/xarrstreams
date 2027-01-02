import * as React from "react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Dialog, DialogFull, DialogTitle } from "@/components/ui/dialog";
import type { CustomPlaylist } from "@/types/media";

interface PlaylistPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaKey: string;
  title: string;
  playlists: CustomPlaylist[];
  posterUrl?: string | null;
  onTogglePlaylistItem: (playlistId: string, playlistName: string) => void;
  onCreatePlaylistAndAdd: (name: string) => void;
}

export function PlaylistPickerDialog({
  open,
  onOpenChange,
  mediaKey,
  title,
  playlists,
  posterUrl,
  onTogglePlaylistItem,
  onCreatePlaylistAndAdd,
}: PlaylistPickerDialogProps) {
  const isId = useI18n().locale === "id";
  const [newPlaylistName, setNewPlaylistName] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    onCreatePlaylistAndAdd(newPlaylistName);
    setNewPlaylistName("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogFull artUrl={posterUrl}>
        <div className="pg">
          <DialogTitle className="head">
            {isId ? "Simpan ke playlist" : "Save to playlist"}
          </DialogTitle>

          {playlists.length === 0 ? (
            <p>
              {isId
                ? `Belum ada playlist. Beri nama yang pertama untuk ${title}.`
                : `No playlists yet. Name your first one for ${title}.`}
            </p>
          ) : (
            <ul className="piles">
              {playlists.map((pl) => {
                const checked = pl.items.some((i) => i.key === mediaKey);
                const posters = pl.items
                  .filter((item) => item.key !== mediaKey && item.posterPath)
                  .slice(0, 3);
                return (
                  <li key={pl.id}>
                    <button
                      type="button"
                      className="pile"
                      aria-pressed={checked}
                      onClick={() => onTogglePlaylistItem(pl.id, pl.name)}
                    >
                      <span className="fan">
                        {posters.map((item) => (
                          <img key={item.key} src={item.posterPath ?? ""} alt="" />
                        ))}
                        {posterUrl && <img className="me" src={posterUrl} alt="" />}
                      </span>
                      <b>{pl.name}</b>
                      <small className="num">
                        {checked
                          ? isId
                            ? "Tersimpan di sini"
                            : "Saved here"
                          : `${pl.items.length} ${isId ? "judul" : pl.items.length === 1 ? "title" : "titles"}`}
                      </small>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={handleSubmit} className="baru">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              maxLength={60}
              placeholder={isId ? "Nama playlist baru" : "New playlist name"}
              aria-label={isId ? "Nama playlist baru" : "New playlist name"}
            />
            <button
              type="submit"
              className="solid"
              disabled={!newPlaylistName.trim()}
            >
              {isId ? "Buat dan simpan" : "Create and save"}
            </button>
          </form>
        </div>
      </DialogFull>
    </Dialog>
  );
}
