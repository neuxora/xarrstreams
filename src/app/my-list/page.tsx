"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useI18n } from "@/components/layout/LanguageProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BackupControls } from "@/components/media/BackupControls";
import { PersonalAiringTracker } from "@/components/media/PersonalAiringTracker";
import { PlaylistsManager } from "@/components/media/PlaylistsManager";
import { SortableMyList } from "@/components/media/SortableMyList";
import { WatchDiaryList } from "@/components/media/WatchDiaryList";
import { WatchHistoryList } from "@/components/media/WatchHistoryList";

const WatchStatsChart = dynamic(
  () =>
    import("@/components/media/WatchStatsChart").then((m) => m.WatchStatsChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]" />
    ),
  }
);
import {
  getContinueWatching,
  getMyList,
  getPlaylists,
  getWatchDiary,
  getWatchedEpisodes,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import type {
  CustomPlaylist,
  MyListItem,
  WatchDiaryEntry,
  WatchProgressItem,
} from "@/types/media";

export default function MyListPage() {
  const { t } = useI18n();
  const [mounted, setMounted] = React.useState(false);
  const [myList, setMyList] = React.useState<MyListItem[]>([]);
  const [playlists, setPlaylists] = React.useState<CustomPlaylist[]>([]);
  const [diaryEntries, setDiaryEntries] = React.useState<WatchDiaryEntry[]>(
    []
  );
  const [progressList, setProgressList] = React.useState<WatchProgressItem[]>(
    []
  );
  const [watchedEpisodes, setWatchedEpisodes] = React.useState<
    Record<string, number[]>
  >({});

  React.useEffect(() => {
    setMounted(true);
    const sync = () => {
      setMyList(getMyList());
      setPlaylists(getPlaylists());
      setDiaryEntries(getWatchDiary());
      setProgressList(getContinueWatching());
      setWatchedEpisodes(getWatchedEpisodes());
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  const watchedEpisodeCount = React.useMemo(
    () =>
      Object.values(watchedEpisodes).reduce((sum, eps) => sum + eps.length, 0),
    [watchedEpisodes]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
            {t.myList.title}
          </h1>
          <p className="text-sm text-[#A1A1AA]">{t.myList.subtitle}</p>
        </div>

        <BackupControls />
      </div>

      <Tabs defaultValue="queue">
        <TabsList className="no-scrollbar flex w-full max-w-full flex-nowrap justify-start overflow-x-auto pb-1 pr-6 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] sm:inline-flex sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0 sm:pr-0 sm:[mask-image:none]">
          <TabsTrigger value="queue">{t.myList.tabQueue}</TabsTrigger>
          <TabsTrigger value="airing">{t.myList.tabAiring}</TabsTrigger>
          <TabsTrigger value="playlists">{t.myList.tabPlaylists}</TabsTrigger>
          <TabsTrigger value="diary">{t.myList.tabDiary}</TabsTrigger>
          <TabsTrigger value="history">{t.myList.tabHistory}</TabsTrigger>
          <TabsTrigger value="stats">{t.myList.tabStats}</TabsTrigger>
        </TabsList>

        <TabsContent value="queue">
          {mounted ? (
            <SortableMyList items={myList} onChange={setMyList} />
          ) : (
            <div className="h-48 rounded-2xl border border-white/[0.08] bg-[#121215]" />
          )}
        </TabsContent>

        <TabsContent value="airing">
          {mounted ? (
            <PersonalAiringTracker
              myList={myList}
              progressList={progressList}
              watchedEpisodes={watchedEpisodes}
            />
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

        <TabsContent value="diary">
          {mounted ? (
            <WatchDiaryList entries={diaryEntries} onChange={setDiaryEntries} />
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
            <WatchStatsChart
              myList={myList}
              progressList={progressList}
              diaryEntries={diaryEntries}
              watchedEpisodeCount={watchedEpisodeCount}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-24 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
                  />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]" />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
