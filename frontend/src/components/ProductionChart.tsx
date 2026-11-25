import { Badge } from "./Badge";

interface Props {
  data: { month: string; kg: number }[];
  total: number;
  growth: string;
}

export function ProductionChart({ data, total, growth }: Props) {
  const W = 702, H = 140;
  const left = 42, right = 12, top = 15, bottom = 30;
  const dataMax = Math.max(0, ...data.map((item) => item.kg));
  const magnitude = 10 ** Math.floor(Math.log10(dataMax || 1));
  const step = Math.max(1, Math.ceil(dataMax / (3 * magnitude)) * magnitude);
  const max = step * 3;
  const innerW = W - left - right;
  const innerH = H - top - bottom;
  const x = (i: number) => data.length === 1
    ? left + innerW / 2
    : left + (i / (data.length - 1)) * innerW;
  const y = (v: number) => top + innerH - (v / max) * innerH;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.kg)}`).join(" ");
  const area = data.length > 1
    ? `${line} L${x(data.length - 1)},${top + innerH} L${x(0)},${top + innerH} Z`
    : "";
  const ticks = [0, step, step * 2, max];

  return (
    <section className="card production">
      <div className="card__heading">
        <h2>Honey production overview</h2>
        <span className="muted">Monthly ⌄</span>
      </div>
      <div className="production__total">
        <strong>{total.toLocaleString("en-US")}</strong>
        <span className="muted">kg harvested</span>
        <Badge>{growth}</Badge>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Monthly production, kilograms">
        <defs>
          <linearGradient id="prodFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--amber)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--amber)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeDasharray="3 3" />
            <text x={left - 8} y={y(t) + 3} textAnchor="end" fontSize="10" fill="var(--chart-label)">{t}</text>
          </g>
        ))}
        {area && <path d={area} fill="url(#prodFill)" />}
        {line && <path d={line} fill="none" stroke="var(--amber)" strokeWidth="2" />}
        {data.map((d, i) => (
          <g key={d.month}>
            <circle cx={x(i)} cy={y(d.kg)} r="3.5" fill="var(--surface)" stroke="var(--amber)" strokeWidth="1.5" />
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--chart-label)">{d.month}</text>
          </g>
        ))}
      </svg>
    </section>
  );
}