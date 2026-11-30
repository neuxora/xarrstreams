export default function HubLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-24 pt-24 sm:px-8">
      <div className="h-36 animate-pulse rounded-3xl border border-white/[0.08] bg-[#121215]" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 18 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[2/3] animate-pulse rounded-2xl border border-white/[0.08] bg-[#121215]"
          />
        ))}
      </div>
    </div>
  );
}
