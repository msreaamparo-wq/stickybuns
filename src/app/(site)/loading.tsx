export default function Loading() {
  return (
    <div className="container-cafe py-24" role="status" aria-live="polite">
      <div className="h-12 w-64 animate-pulse rounded-sm bg-cream" />
      <div className="mt-6 h-4 w-96 max-w-full animate-pulse rounded-sm bg-cream" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
