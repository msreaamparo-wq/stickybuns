/** A small pill: green "Live" while updates arrive, amber while the board reconnects. */
export function LiveIndicator({
  connected,
  dark = false,
}: {
  connected: boolean;
  dark?: boolean;
}) {
  const tone = connected
    ? dark
      ? "bg-[#21402a] text-[#9fe0ad]"
      : "bg-[#e3f0e5] text-[#2f6b3f]"
    : dark
      ? "bg-[#47361a] text-[#f3c98d]"
      : "bg-[#f8efdc] text-warning";
  return (
    <p
      role="status"
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.8125rem] font-medium ${tone}`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${connected ? "bg-[#2f9e4f] shadow-[0_0_0_4px_rgba(47,158,79,0.18)]" : "bg-[#c98a1b]"}`}
      />
      {connected ? "Live" : "Reconnecting… checking every 30 seconds"}
    </p>
  );
}
