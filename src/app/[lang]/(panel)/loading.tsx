/** Shown while a panel page reads the clinic's data (live mode reads it at request time). */
export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto flex max-w-6xl animate-pulse flex-col gap-6">
      <div className="h-10 w-64 rounded-xl bg-line/60" />
      <div className="h-5 w-96 max-w-full rounded-lg bg-line/40" />
      <div className="h-80 rounded-2xl border border-line bg-surface" />
    </div>
  );
}
