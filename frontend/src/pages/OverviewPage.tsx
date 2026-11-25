import { useEffect, useState } from "react";
import { getDashboard } from "../services/dashboardService";
import type { DashboardData } from "../types";
import { AppLayout } from "../layouts/AppLayout";
import { KpiCard } from "../components/KpiCard";
import { ProductionChart } from "../components/ProductionChart";
import { DistributionDonut } from "../components/DistributionDonut";
import { RecentBatches } from "../components/RecentBatches";
import { ActivityFeed } from "../components/ActivityFeed";
import { TransactionsList } from "../components/TransactionsList";
import { Link } from "react-router-dom";

export default function OverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboard().then(setData).catch((reason: unknown) =>
      setError(reason instanceof Error ? reason.message : "Could not load on-chain overview.")
    );
  }, []);

  return (
    <AppLayout title="Overview">
      <div className="intro">
        <div>
          <h2 className="intro__title">Your supply chain, in clear view.</h2>
          <p className="muted">Track every harvest. Connect every hand. Build trust at every step.</p>
        </div>
        <span className="btn btn--secondary">All recorded dates</span>
        <Link to="/batches/new" className="btn btn--primary">+  Create new batch</Link>
      </div>

      {!data ? (
        <p className={error ? "error-note" : "muted"}>{error || "Loading confirmed blockchain data…"}</p>
      ) : (
        <>
          <div className="grid grid--kpi">
            {data.kpis.map((k) => <KpiCard key={k.label} kpi={k} />)}
          </div>

          <div className="grid grid--main">
            <ProductionChart data={data.production} total={data.productionTotal} growth={data.productionGrowth} />
            <DistributionDonut {...data.distribution} />
          </div>

          <div className="grid grid--main">
            <RecentBatches batches={data.batches} />
            <ActivityFeed items={data.activity} />
          </div>

          <TransactionsList items={data.transactions} />
        </>
      )}
    </AppLayout>
  );
}