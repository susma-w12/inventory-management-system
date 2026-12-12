export default function PageLoading() {
  return (
    <div
      className="animate-pulse space-y-6 p-4 sm:p-6"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="h-7 w-56 rounded bg-[#162B4C]/10" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-28 rounded-xl border border-[#162B4C]/10 bg-white"
          />
        ))}
      </div>
      <div className="h-72 rounded-xl border border-[#162B4C]/10 bg-white" />
    </div>
  );
}
