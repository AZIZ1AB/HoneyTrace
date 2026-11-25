interface Props {
  retailReady: number;
  inTransit: number;
  processing: number;
}

export function DistributionDonut({ retailReady, inTransit, processing }: Props) {
  const total = retailReady + inTransit + processing;
  const r = 46;
  const c = 2 * Math.PI * r;
  const segments = [
    { value: retailReady, color: "var(--donut-retail)" },
    { value: inTransit, color: "var(--donut-transit)" },
    { value: processing, color: "var(--donut-other)" },
  ];
  let offset = 0;

  return (
    <section className="card distribution">
      <h2>Distribution status</h2>
      <div className="distribution__body">
        <div className="donut">
          <svg viewBox="0 0 130 130" width="130" height="130">
            <g transform="rotate(-90 65 65)">
              {segments.map((s, i) => {
                const len = total > 0 ? (s.value / total) * c : 0;
                const el = (
                  <circle
                    key={i}
                    cx="65" cy="65" r={r}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="14"
                    strokeDasharray={`${Math.max(len - 3, 0)} ${c}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += len;
                return el;
              })}
            </g>
          </svg>
          <div className="donut__center">
            <strong>{total}</strong>
            <span>total batches</span>
          </div>
        </div>
        <ul className="legend">
          <li><span style={{ color: "var(--donut-retail)" }}>●  Retail ready</span><strong>{retailReady}</strong></li>
          <li><span style={{ color: "var(--donut-transit)" }}>●  In transit</span><strong>{inTransit}</strong></li>
          <li><span style={{ color: "var(--donut-other-label)" }}>●  Other stages</span><strong>{processing}</strong></li>
        </ul>
      </div>
      <p className="muted small">Live contract state</p>
    </section>
  );
}