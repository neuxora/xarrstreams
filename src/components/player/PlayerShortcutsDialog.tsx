"use client";

import * as React from "react";
import { Keyboard } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ShortcutItem {
  keys: string[];
  label: string;
}

interface PlayerShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: "id" | "en";
}

export function PlayerShortcutsDialog({
  open,
  onOpenChange,
  locale,
}: PlayerShortcutsDialogProps) {
  const items: ShortcutItem[] =
    locale === "id"
      ? [
          { keys: ["T"], label: "Aktifkan atau matikan Mode Teater" },
          { keys: ["N", "P"], label: "Episode berikutnya / sebelumnya" },
          { keys: ["1", "2", "3", "4"], label: "Ganti server pemutar 1 sampai 4" },
          { keys: ["S"], label: "Aktifkan atau matikan Pelindung Popup" },
          { keys: ["D"], label: "Buka modal Unduh video" },
          { keys: ["C"], label: "Buat Kartu Bagikan PNG" },
          { keys: ["?"], label: "Tampilkan panduan pintasan ini" },
          { keys: ["Esc"], label: "Keluar dari Mode Teater atau dialog" },
        ]
      : [
          { keys: ["T"], label: "Toggle Theater Mode" },
          { keys: ["N", "P"], label: "Next / Previous episode" },
          { keys: ["1", "2", "3", "4"], label: "Switch between player servers 1-4" },
          { keys: ["S"], label: "Toggle Popup Shield" },
          { keys: ["D"], label: "Open Download dialog" },
          { keys: ["C"], label: "Open Share Card PNG builder" },
          { keys: ["?"], label: "Toggle this shortcuts guide" },
          { keys: ["Esc"], label: "Exit Theater Mode or close dialog" },
        ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-white/[0.1] bg-[#121215] text-[#FAFAFA]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg">
            <Keyboard className="h-5 w-5 text-[#FACC15]" aria-hidden="true" />
            {locale === "id" ? "Pintasan Keyboard Pemutar" : "Player Keyboard Shortcuts"}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#A1A1AA]">
            {locale === "id"
              ? "Gunakan tombol cepat berikut saat fokus tidak berada di kolom input."
              : "Use these single-key shortcuts anywhere outside text inputs."}
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-2 divide-y divide-white/[0.06]">
          {items.map((item) => (
            <li
              key={item.label}
              className="flex items-center justify-between gap-4 py-2.5 text-xs"
            >
              <span className="text-[#D4D4D8]">{item.label}</span>
              <span className="flex shrink-0 items-center gap-1">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="inline-flex min-w-[26px] items-center justify-center rounded-md border border-white/15 bg-[#09090B] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#F7F4EF]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
