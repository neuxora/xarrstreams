import { Dialog, DialogFull, DialogTitle } from "@/components/ui/dialog";

interface PlayerShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: "id" | "en";
  artUrl?: string | null;
}

const ROWS = [
  "Esc 1 2 3 4 5 6 7 8 9",
  "Q W E R T Y U I O P",
  "A S D F G H J K L",
  "Z X C V B N M , . ?",
].map((row) => row.split(" "));

const KEYS: Record<string, { id: string; en: string }> = {
  Esc: { id: "Keluar", en: "Exit" },
  1: { id: "Server 1", en: "Server 1" },
  2: { id: "Server 2", en: "Server 2" },
  3: { id: "Server 3", en: "Server 3" },
  4: { id: "Server 4", en: "Server 4" },
  T: { id: "Mode teater", en: "Theater" },
  P: { id: "Episode sebelumnya", en: "Previous episode" },
  S: { id: "Pelindung popup", en: "Popup shield" },
  D: { id: "Unduh", en: "Download" },
  G: { id: "Subtitle lebih cepat", en: "Subtitles earlier" },
  H: { id: "Subtitle lebih lambat", en: "Subtitles later" },
  C: { id: "Kartu bagikan", en: "Share card" },
  N: { id: "Episode berikutnya", en: "Next episode" },
  "?": { id: "Bantuan ini", en: "This guide" },
};

export function PlayerShortcutsDialog({
  open,
  onOpenChange,
  locale,
  artUrl,
}: PlayerShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogFull artUrl={artUrl}>
        <div className="pg">
          <DialogTitle className="head">
            {locale === "id" ? "Pintasan keyboard" : "Keyboard shortcuts"}
          </DialogTitle>
          <div className="kb">
            {ROWS.map((row) => (
              <div key={row[0]}>
                {row.map((key) =>
                  KEYS[key] ? (
                    <span key={key} className="k on">
                      <kbd>{key}</kbd>
                      <small>{KEYS[key][locale]}</small>
                    </span>
                  ) : (
                    <span key={key} className="k" aria-hidden="true">
                      {key}
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </DialogFull>
    </Dialog>
  );
}
