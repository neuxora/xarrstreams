import { Skeleton } from "@/components/ui/skeleton";

export default function WatchLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-24 pt-20 sm:px-8">
      <Skeleton className="mx-auto aspect-video w-full max-w-6xl rounded-2xl" />
      <Skeleton className="mx-auto h-16 w-full max-w-6xl rounded-2xl" />
      <Skeleton className="mx-auto h-28 w-full max-w-6xl rounded-2xl" />
      <div className="mx-auto max-w-6xl space-y-3">
        <Skeleton className="h-4 w-full max-w-3xl rounded-md" />
        <Skeleton className="h-4 w-2/3 max-w-2xl rounded-md" />
      </div>
    </div>
  );
}
