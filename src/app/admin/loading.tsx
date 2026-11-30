export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="h-8 w-64 animate-pulse rounded-xl bg-white/[0.08]" />
          <div className="h-4 w-80 animate-pulse rounded-lg bg-white/[0.06]" />
        </div>
        <div className="h-9 w-36 animate-pulse rounded-xl bg-white/[0.08]" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
          />
        ))}
      </div>

      <div className="h-96 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]" />
    </div>
  );
}
