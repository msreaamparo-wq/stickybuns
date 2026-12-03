export function LiveIndicator({ connected }: { connected: boolean }) {
  return (
    <p className="flex items-center gap-2 text-[0.875rem] text-warmgray" role="status">
      <span className={`h-2 w-2 rounded-full ${connected ? "bg-success" : "bg-warning"}`} aria-hidden="true" />
      {connected ? "Live: new orders appear automatically" : "Reconnecting… checking every 30 seconds"}
    </p>
  );
}
