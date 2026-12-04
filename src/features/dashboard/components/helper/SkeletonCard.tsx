export default function SkeletonCard() {
  return (
    <div>
      <div className="animate-pulse rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="h-3 w-28 rounded bg-black/10" />
          <div className="h-6 w-24 rounded-full bg-black/10" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="h-27.5 rounded-2xl bg-black/5" />
          <div className="h-27.5 rounded-2xl bg-black/5" />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="h-6 w-28 rounded-full bg-black/10" />
          <div className="h-6 w-20 rounded-full bg-black/10" />
        </div>
      </div>
    </div>
  );
}
