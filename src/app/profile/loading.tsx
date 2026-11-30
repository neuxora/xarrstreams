export default function ProfileLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pb-24 pt-24 sm:px-8">
      <div className="flex flex-col gap-6 rounded-3xl border border-white/[0.08] bg-[#121215] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="h-22 w-22 shrink-0 animate-pulse rounded-full bg-white/[0.08]" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-40 animate-pulse rounded-full bg-white/[0.08]" />
          <div className="h-8 w-56 animate-pulse rounded-xl bg-white/[0.08]" />
          <div className="h-4 w-72 animate-pulse rounded-lg bg-white/[0.06]" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
          />
        ))}
      </div>

      <div className="h-64 animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]" />
    </div>
  );
}
