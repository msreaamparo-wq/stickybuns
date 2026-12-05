import type { Delta } from "@/lib/analytics";
import { formatPeso } from "@/lib/format";

/** Brand palette only (see DESIGN.md). */
export const C = {
  espresso: "#3a2419",
  caramel: "#9a5b22",
  latte: "#c9945e",
  cream: "#efe3d0",
  beige: "#dcc9ac",
  warmgray: "#6f655c",
  up: "#3f6b45",
  down: "#9b2f24",
};

type Fmt = "peso" | "count";
const fmt = (v: number, f: Fmt) => (f === "peso" ? formatPeso(v) : String(v));

/** "▲ 12% vs last week" in green or red, depending on whether the change is good. */
export function DeltaLine({ delta, against }: { delta: Delta; against: string }) {
  if (!delta) return <p className="mt-1 text-[0.8125rem] text-warmgray">Nothing to compare with yet</p>;
  const arrow = delta.direction === "up" ? "▲" : delta.direction === "down" ? "▼" : "•";
  const colour = delta.direction === "flat" ? C.warmgray : delta.good ? C.up : C.down;
  return (
    <p className="mt-1 text-[0.8125rem] text-warmgray">
      <span className="font-semibold" style={{ color: colour }}>
        <span aria-hidden="true">{arrow} </span>
        <span className="sr-only">{delta.direction === "up" ? "Up" : delta.direction === "down" ? "Down" : "No change,"} </span>
        {delta.text}
      </span>{" "}
      {against}
    </p>
  );
}

/** A figure card with an optional comparison line and sparkline. Same height in a row. */
export function TrendStat({ label, value, delta, against, hint, spark, accent }: {
  label: string; value: React.ReactNode; delta?: Delta; against?: string; hint?: string; spark?: number[]; accent?: boolean;
}) {
  return (
    <div className={`flex h-full flex-col rounded-sm border p-4 sm:p-5 ${accent ? "border-caramel bg-caramel text-ivory" : "panel"}`}>
      <dt className={`text-[0.8125rem] ${accent ? "text-cream" : "text-warmgray"}`}>{label}</dt>
      <dd className="tabular mt-1 text-[1.3rem] leading-tight font-semibold sm:text-[1.75rem]">{value}</dd>
      {delta !== undefined && <dd><DeltaLine delta={delta} against={against ?? ""} /></dd>}
      {hint && <dd className={`mt-1 text-[0.8125rem] ${accent ? "text-cream" : "text-warmgray"}`}>{hint}</dd>}
      {spark && spark.length > 1 && spark.some((v) => v > 0) && <dd className="mt-auto pt-3"><Sparkline values={spark} /></dd>}
    </div>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  const W = 200, H = 36;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${((i * W) / (values.length - 1)).toFixed(1)},${(H - 2 - ((H - 4) * v) / max).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-full" aria-hidden="true" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={C.caramel} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Legend({ items }: { items: { label: string; colour: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] font-normal text-warmgray">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[3px]" style={{ background: i.colour }} aria-hidden="true" />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

const nice = (max: number) => {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max) ?? max;
};

/** Paired bars: this period (caramel) next to the previous period (cream). */
export function CompareBars({ label, data, format = "peso" }: {
  label: string; data: { label: string; current: number; previous?: number }[]; format?: Fmt;
}) {
  const W = 760, H = 220, l = 52, b = 26, t = 10;
  const top = nice(Math.max(1, ...data.flatMap((d) => [d.current, d.previous ?? 0])));
  const bw = (W - l) / Math.max(1, data.length);
  const y = (v: number) => t + (H - t - b) * (1 - v / top);
  const every = Math.ceil(data.length / 12);
  const paired = data.some((d) => d.previous !== undefined);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {[0, 0.5, 1].map((g) => (
          <g key={g}>
            <line x1={l} x2={W} y1={y(top * g)} y2={y(top * g)} stroke={C.beige} strokeWidth="1" strokeDasharray={g ? "3 4" : undefined} />
            <text x={l - 8} y={y(top * g) + 4} textAnchor="end" fontSize="11" fill={C.warmgray}>{fmt(top * g, format).replace(".00", "")}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = l + i * bw;
          const w = paired ? bw * 0.3 : bw * 0.5;
          const bar = (v: number, dx: number, fill: string, name: string) => (
            <rect x={x + dx} y={y(v)} width={w} height={Math.max(0, H - b - y(v))} rx="4" fill={fill}>
              <title>{`${d.label}, ${name}: ${fmt(v, format)}`}</title>
            </rect>
          );
          return (
            <g key={i}>
              {paired && bar(d.previous ?? 0, bw * 0.18, C.cream, "previous")}
              {bar(d.current, paired ? bw * 0.52 : bw * 0.25, C.caramel, "this period")}
              {i % every === 0 && <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="11" fill={C.warmgray}>{d.label}</text>}
            </g>
          );
        })}
      </svg>
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <thead><tr><th scope="col">Period</th><th scope="col">This period</th>{paired && <th scope="col">Previous</th>}</tr></thead>
        <tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.label}</th><td>{fmt(d.current, format)}</td>{paired && <td>{fmt(d.previous ?? 0, format)}</td>}</tr>)}</tbody>
      </table></div>
    </figure>
  );
}

/** Columns shaded by how busy they are; the busiest is espresso. Used for busy hours and days. */
export function BusyColumns({ label, data }: { label: string; data: { label: string; value: number }[] }) {
  const W = Math.max(320, data.length * 52), H = 150, b = 24;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = W / Math.max(1, data.length);
  const shade = (v: number) => (v === max && v > 0 ? C.espresso : v >= max * 0.6 ? C.caramel : v >= max * 0.3 ? C.latte : C.cream);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        <line x1="0" x2={W} y1={H - b} y2={H - b} stroke={C.beige} />
        {data.map((d, i) => {
          const h = ((H - b - 8) * d.value) / max;
          return (
            <g key={i}>
              <rect x={i * bw + bw * 0.12} y={H - b - Math.max(h, 3)} width={bw * 0.76} height={Math.max(h, 3)} rx="5" fill={shade(d.value)}>
                <title>{`${d.label}: ${d.value} order${d.value === 1 ? "" : "s"}`}</title>
              </rect>
              <text x={i * bw + bw / 2} y={H - 6} textAnchor="middle" fontSize="11" fill={C.warmgray}>{d.label}</text>
            </g>
          );
        })}
      </svg>
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.label}</th><td>{d.value} orders</td></tr>)}</tbody>
      </table></div>
    </figure>
  );
}

/** One stacked bar with a key underneath: share of orders by type, payment and so on. */
export function SplitBar({ label, parts }: { label: string; parts: { name: string; pct: number; detail: string; colour: string }[] }) {
  if (!parts.length) return <p className="mt-3 text-[0.9375rem] text-warmgray">No orders in this period.</p>;
  return (
    <div>
      <div className="mt-4 flex h-3.5 overflow-hidden rounded-full bg-cream" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${p.pct}%`).join(", ")}`}>
        {parts.map((p) => <span key={p.name} style={{ width: `${p.pct}%`, background: p.colour }} />)}
      </div>
      <ul className="mt-3 space-y-1.5 text-[0.9375rem]">
        {parts.map((p) => (
          <li key={p.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2"><span className="inline-block size-2.5 rounded-[3px]" style={{ background: p.colour }} aria-hidden="true" />{p.name}</span>
            <span className="tabular text-[0.875rem] text-warmgray">{p.pct}% · {p.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
