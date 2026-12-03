/**
 * Shown the instant a nav link is clicked, while the page's data loads on the server.
 * Next prefetches this, so switching sections never feels frozen.
 */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading…</span>
      <div className="mb-5">
        <div className="h-9 w-56 rounded-[3px] bg-line md:h-11" />
        <div className="mt-2 h-4 w-80 max-w-full rounded-[3px] bg-line/70" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel h-28" />
        ))}
      </div>
      <div className="panel mt-4 p-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
            <div className="h-4 w-1/3 rounded-[3px] bg-line" />
            <div className="h-4 w-1/5 rounded-[3px] bg-line/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
