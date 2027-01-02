import { Skeleton } from "@/components/ui/skeleton";

export default function WatchLoading() {
  return (
    <div className="watch" role="status" aria-label="Memuat">
      <div className="room">
        <div className="duo">
          <div className="hold">
            <div className="stage" />
          </div>
        </div>
      </div>
      <div className="menu">
        <div className="left">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-48 w-2/3 rounded-xl" />
        </div>
        <div className="right">
          <Skeleton className="h-11 w-full max-w-2xl rounded-xl" />
          <Skeleton className="mt-10 h-40 w-full max-w-2xl rounded-xl" />
        </div>
      </div>
    </div>
  );
}
