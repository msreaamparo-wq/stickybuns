import { formatPeso } from "@/lib/format";

/** Simple, accessible SVG bar chart (no chart library). One colour; values also listed in a table for screen readers. */
export function BarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 720;
  const H = 220;
  const pad = { l: 8, r: 8, t: 16, b: 28 };
  const bw = data.length ? (W - pad.l - pad.r) / data.length : 0;
  const every = Math.ceil(data.length / 12);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={pad.l} x2={W - pad.r} y1={pad.t + (H - pad.t - pad.b) * (1 - g)} y2={pad.t + (H - pad.t - pad.b) * (1 - g)} stroke="#dcc9ac" strokeWidth="0.5" />
        ))}
        {data.map((d, i) => {
          const h = ((H - pad.t - pad.b) * d.value) / max;
          const x = pad.l + i * bw + bw * 0.18;
          return (
            <g key={i}>
              <rect x={x} y={H - pad.b - h} width={bw * 0.64} height={Math.max(h, d.value > 0 ? 2 : 0)} rx="1.5" fill="#3a2419">
                <title>{`${d.label}: ${formatPeso(d.value)}`}</title>
              </rect>
              {i % every === 0 && (
                <text x={x + bw * 0.32} y={H - 8} textAnchor="middle" fontSize="11" fill="#6f655c">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.label}</th>
              <td>{formatPeso(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
