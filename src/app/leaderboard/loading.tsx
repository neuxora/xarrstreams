export default function LeaderboardLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="space-y-2">
        <div className="h-9 w-72 animate-pulse rounded-xl bg-white/[0.08]" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-lg bg-white/[0.06]" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-48 animate-pulse rounded-3xl border border-white/[0.08] bg-[#121215]"
          />
        ))}
      </div>

      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
          />
        ))}
      </div>
    </div>
  );
}
