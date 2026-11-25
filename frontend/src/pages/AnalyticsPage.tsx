import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "../layouts/AppLayout";
import { BarList } from "../components/BarList";
import { Fact } from "../components/Fact";
import { LoadingCard } from "../components/StateCards";
import { buildReportCsv, getAnalytics } from "../services/analyticsService";
import type { AnalyticsData } from "../services/analyticsService";

const FULL_MONTHS: Record<string, string> = {
  Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June", Jul: "July",
  Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December",
};

const kg = (n: number) => n.toLocaleString("en-US") + " kg";

function downloadReport(csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "honeytrace-analytics.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAnalytics().then(setData).catch((reason: unknown) =>
      setError(reason instanceof Error ? reason.message : "Could not load on-chain analytics.")
    );
  }, []);

  const caption = useMemo(() => {
    if (!data) return "";
    const m = data.monthly;
    if (!m.length) return "No harvest records are available for the selected network.";
    const best = m.reduce((bi, x, i) => (x.kg > m[bi].kg ? i : bi), 0);
    const name = FULL_MONTHS[m[best].month] || m[best].month;
    if (best === 0) return name + " leads production with " + kg(m[best].kg) + ".";
    const prev = m[best - 1];
    const pct = (((m[best].kg - prev.kg) / prev.kg) * 100).toFixed(1);
    return name + " leads production with " + kg(m[best].kg) + ", up " + pct + "% from " + (FULL_MONTHS[prev.month] || prev.month) + ".";
  }, [data]);

  return (
    <AppLayout title="Analytics">
      <div className="intro">
        <div>
          <h2 className="intro__title">Turn traceability into insight.</h2>
          <p className="muted">{"Production and distribution performance · " + (data ? data.period : "")}</p>
        </div>
        <button
          className="btn btn--primary btn--lg"
          disabled={!data}
          onClick={() => data && downloadReport(buildReportCsv(data))}
        >
          ↓  Export report
        </button>
      </div>

      {!data ? (
        error ? <p className="error-note">{error}</p> : <LoadingCard title="Loading analytics…" text="Retrieving confirmed records from the network." />
      ) : (
        <>
          <div className="grid grid--kpi">
            {data.summary.map((s) => (
              <div className="card kpi" key={s.label}>
                <p className="kpi__label">{s.label}</p>
                <div className="kpi__value"><span>{s.value}</span></div>
                <p className="kpi__note">{s.note}</p>
              </div>
            ))}
          </div>

          <div className="grid grid--two">
            <section className="card">
              <div className="card__heading">
                <h2>Production by location</h2>
                <span className="muted small">Kilograms</span>
              </div>
              <BarList items={data.locations.map((l) => ({ label: l.label, value: l.kg, display: kg(l.kg) }))} />
            </section>

            <section className="card">
              <div className="card__heading"><h2>Production by floral origin</h2></div>
              <BarList
                items={(() => {
                  const total = data.florals.reduce((sum, f) => sum + f.kg, 0);
                  return data.florals.map((f) => ({
                    label: f.label,
                    value: f.kg,
                    display: Math.round((f.kg / total) * 100) + "% · " + kg(f.kg),
                  }));
                })()}
              />
            </section>
          </div>

          <div className="grid grid--trend">
            <section className="card">
              <div className="card__heading">
                <h2>Monthly production trends</h2>
                <span className="muted small">kg · 2026</span>
              </div>
              <div className="columns">
                {(() => {
                  const max = Math.max(1, ...data.monthly.map((m) => m.kg));
                  return data.monthly.map((m) => (
                    <div className={m.kg === max ? "col col--peak" : "col"} key={m.month}>
                      <span className="col__value">{m.kg.toLocaleString("en-US")}</span>
                      <div className="col__bar" style={{ height: (m.kg / max) * 130 + "px" }} />
                      <span className="col__month">{m.month}</span>
                    </div>
                  ));
                })()}
              </div>
              <p className="kpi__note chart-caption">{caption}</p>
            </section>

            <section className="card">
              <div className="card__heading"><h2>Batches by supply-chain stage</h2></div>
              <BarList
                inline
                items={data.stages.map((s) => ({ label: s.label, value: s.count, display: String(s.count) }))}
              />
            </section>
          </div>

          <section className="card">
            <h2 className="card__title card__title--sm">Distribution statistics</h2>
            <div className="facts">
              {data.routes.map((r) => (
                <Fact key={r.route} label={r.route} value={r.inTransit + " batches in transit"} />
              ))}
            </div>
          </section>
        </>
      )}
    </AppLayout>
  );
}