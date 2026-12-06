import Link from "next/link";

/** One look for every "nothing here yet" message: what is missing, why, and the next step. */
export function EmptyState({ title, children, action, className = "" }: {
  title: string;
  children?: React.ReactNode;
  action?: { href: string; label: string; primary?: boolean };
  className?: string;
}) {
  return (
    <div className={`rounded-sm border border-dashed border-beige px-6 py-8 text-center ${className}`}>
      <p className="font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-[0.9375rem] text-warmgray">{children}</p>}
      {action && (
        <Link href={action.href} className={`btn btn-sm mt-4 ${action.primary ? "btn-primary" : "btn-secondary"}`}>{action.label}</Link>
      )}
    </div>
  );
}
