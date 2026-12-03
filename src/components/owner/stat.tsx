export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="panel p-4">
      <dt className="text-[0.875rem] text-warmgray">{label}</dt>
      <dd className="tabular mt-1 text-2xl font-semibold">{value}</dd>
      {hint && <p className="mt-1 text-[0.8125rem] text-warmgray">{hint}</p>}
    </div>
  );
}
