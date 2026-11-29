"use client";

import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackupControls } from "@/components/media/BackupControls";
import { PlaylistsManager } from "@/components/media/PlaylistsManager";
import { SortableMyList } from "@/components/media/SortableMyList";
import { WatchHistoryList } from "@/components/media/WatchHistoryList";
import { WatchStatsChart } from "@/components/media/WatchStatsChart";
import {
  getContinueWatching,
  getMyList,
  getPlaylists,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import type {
  CustomPlaylist,
  MyListItem,
  WatchProgressItem,
} from "@/types/media";

export default function MyListPage() {
  const [mounted, setMounted] = React.useState(false);
  const [myList, setMyList] = React.useState<MyListItem[]>([]);
  const [playlists, setPlaylists] = React.useState<CustomPlaylist[]>([]);
  const [progressList, setProgressList] = React.useState<WatchProgressItem[]>(
    []
  );

  React.useEffect(() => {
    setMounted(true);
    const sync = () => {
      setMyList(getMyList());
      setPlaylists(getPlaylists());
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
            Manage your watch queue, custom playlists, full watch history, and
            viewing stats.
          </p>
        </div>

        <BackupControls />
      </div>

      <Tabs defaultValue="queue">
        <TabsList className="flex-wrap">
          <TabsTrigger value="queue">Watch Queue</TabsTrigger>
          <TabsTrigger value="playlists">Playlists</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="stats">Watch Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="queue">
          {mounted ? (
            <SortableMyList items={myList} onChange={setMyList} />
          ) : (
            <div className="h-48 rounded-2xl border border-white/[0.08] bg-[#121215]" />
          )}
        </TabsContent>

        <TabsContent value="playlists">
          {mounted ? (
            <PlaylistsManager playlists={playlists} onChange={setPlaylists} />
          ) : (
            <div className="h-48 rounded-2xl border border-white/[0.08] bg-[#121215]" />
          )}
        </TabsContent>

        <TabsContent value="history">
          {mounted ? (
            <WatchHistoryList items={progressList} onChange={setProgressList} />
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
