/** A rounded contact or visit detail: an icon in a soft circle, a short label, then the detail. */
export function InfoCard({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4 rounded-[var(--radius-sm)] border border-beige/70 bg-[#fffdf9] p-5">
      <span
        aria-hidden
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream text-caramel"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.8125rem] font-medium text-warmgray">{label}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}
