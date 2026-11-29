"use client";

import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackupControls } from "@/components/media/BackupControls";
import { SortableMyList } from "@/components/media/SortableMyList";
import { WatchStatsChart } from "@/components/media/WatchStatsChart";
import {
  getContinueWatching,
  getMyList,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import type { MyListItem, WatchProgressItem } from "@/types/media";

export default function MyListPage() {
  const [mounted, setMounted] = React.useState(false);
  const [myList, setMyList] = React.useState<MyListItem[]>([]);
  const [progressList, setProgressList] = React.useState<WatchProgressItem[]>(
    []
  );

  React.useEffect(() => {
    setMounted(true);
    const sync = () => {
      setMyList(getMyList());
      setProgressList(getContinueWatching());
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
            My List
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Drag and reorder your watch queue, or review your viewing statistics.
          </p>
        </div>

        <BackupControls />
      </div>

      <Tabs defaultValue="queue">
        <TabsList>
          <TabsTrigger value="queue">Watch Queue</TabsTrigger>
          <TabsTrigger value="stats">Watch Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="queue">
          {mounted ? (
            <SortableMyList items={myList} onChange={setMyList} />
          ) : (
            <div className="h-48 rounded-2xl border border-white/[0.08] bg-[#121215]" />
          )}
        </TabsContent>

        <TabsContent value="stats">
          {mounted ? (
            <WatchStatsChart myList={myList} progressList={progressList} />
          ) : (
            <div className="h-72 rounded-2xl border border-white/[0.08] bg-[#121215]" />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
