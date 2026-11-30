export default function PublicProfileLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-white/[0.08] bg-[#121215] p-8 sm:flex-row">
        <div className="h-20 w-20 shrink-0 animate-pulse rounded-full bg-white/[0.08]" />
        <div className="flex-1 space-y-2.5">
          <div className="h-7 w-48 animate-pulse rounded-xl bg-white/[0.08]" />
          <div className="h-4 w-64 animate-pulse rounded-lg bg-white/[0.06]" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
          />
        ))}
      </div>
    </div>
  );
}
