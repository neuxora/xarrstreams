"use client";

import * as React from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { exportBackupPayload, importBackupPayload } from "@/lib/storage";

export function BackupControls() {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const payload = exportBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `xarrstreams-backup-${dateStr}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Backup JSON exported");
  };

  const handleImportChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = importBackupPayload(text);
      toast.success(
        `Merged ${summary.addedMyList} My List and ${summary.addedHistory} history items`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to import backup file"
      );
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div className="grid w-full grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="min-h-[44px] px-4 sm:min-h-[40px]"
        onClick={handleExport}
      >
        <Download className="h-4 w-4" strokeWidth={1.75} />
        Export Backup JSON
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-[44px] px-4 sm:min-h-[40px]"
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload className="h-4 w-4" strokeWidth={1.75} />
        Import Backup JSON
      </Button>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        aria-label="Import XarrStreams JSON backup"
        onChange={handleImportChange}
        className="hidden"
      />
    </div>
  );
}
