import { getAllBatches } from "./blockchain";

export interface AnalyticsData {
  period: string;
  summary: { label: string; value: string; note: string }[];
  locations: { label: string; kg: number }[];
  florals: { label: string; kg: number }[];
  monthly: { month: string; kg: number }[];
  stages: { label: string; count: number }[];
  routes: { route: string; inTransit: number }[];
}

const STAGES = [
  "Harvested", "Extracted", "Processed", "Packaged", "Shipped", "Received", "Retail ready",
];
const monthName = (date: Date) => date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });

export async function getAnalytics(): Promise<AnalyticsData> {
  const batches = await getAllBatches();
  const locations = new Map<string, number>();
  const florals = new Map<string, number>();
  const monthly = new Map<string, number>();
  const stages = new Map(STAGES.map((stage) => [stage, 0]));
  const routes = new Map<string, number>();
  let total = 0;
  let inTransit = 0;
  let completed = 0;

  for (const batch of batches) {
    total += batch.quantityKg;
    locations.set(batch.location, (locations.get(batch.location) ?? 0) + batch.quantityKg);
    florals.set(batch.floralOrigin, (florals.get(batch.floralOrigin) ?? 0) + batch.quantityKg);
    const date = new Date(batch.harvestDate * 1000);
    const monthKey = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const currentMonth = monthly.get(monthKey);
    monthly.set(monthKey, (currentMonth ?? 0) + batch.quantityKg);
    const stage = batch.stage === "RetailReady" ? "Retail ready" : batch.stage;
    stages.set(stage, (stages.get(stage) ?? 0) + 1);
    if (stage === "Shipped") {
      inTransit += 1;
      const route = `${batch.location} → ${batch.custodian.name}`;
      routes.set(route, (routes.get(route) ?? 0) + 1);
    }
    if (stage === "Retail ready") completed += 1;
  }

  const monthlyRows = [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12);
  const average = batches.length ? total / batches.length : 0;
  const percentComplete = batches.length ? completed / batches.length * 100 : 0;
  const firstDate = batches.length ? Math.min(...batches.map((batch) => batch.harvestDate)) : 0;
  const lastDate = batches.length ? Math.max(...batches.map((batch) => batch.harvestDate)) : 0;
  const period = firstDate
    ? `${new Date(firstDate * 1000).toLocaleDateString("en-GB")} – ${new Date(lastDate * 1000).toLocaleDateString("en-GB")}`
    : "No batches recorded";

  return {
    period,
    summary: [
      { label: "Honey produced", value: `${total.toLocaleString("en-US")} kg`, note: "Sum of on-chain batch quantities" },
      { label: "Average batch size", value: `${average.toFixed(1)} kg`, note: `${batches.length} on-chain batches` },
      { label: "Completed journeys", value: `${percentComplete.toFixed(1)}%`, note: `${completed} batches are retail ready` },
      { label: "Batches in transit", value: String(inTransit), note: "Currently at the Shipped stage" },
    ],
    locations: [...locations].map(([label, kg]) => ({ label, kg })).sort((a, b) => b.kg - a.kg),
    florals: [...florals].map(([label, kg]) => ({ label, kg })).sort((a, b) => b.kg - a.kg),
    monthly: monthlyRows.map(([key, kg]) => ({ month: monthName(new Date(`${key}-01T00:00:00Z`)), kg })),
    stages: STAGES.map((label) => ({ label, count: stages.get(label) ?? 0 })),
    routes: [...routes].map(([route, count]) => ({ route, inTransit: count })),
  };
}

export function buildReportCsv(d: AnalyticsData): string {
  const rows: string[][] = [["Section", "Label", "Value"]];
  d.summary.forEach((s) => rows.push(["Summary", s.label, s.value]));
  d.locations.forEach((l) => rows.push(["Production by location (kg)", l.label, String(l.kg)]));
  d.florals.forEach((f) => rows.push(["Production by floral origin (kg)", f.label, String(f.kg)]));
  d.monthly.forEach((m) => rows.push(["Monthly production (kg)", m.month, String(m.kg)]));
  d.stages.forEach((s) => rows.push(["Batches by stage", s.label, String(s.count)]));
  d.routes.forEach((r) => rows.push(["Batches in transit by custodian", r.route, String(r.inTransit)]));
  return rows.map((r) => r.map((c) => '"' + c.replace(/"/g, '""') + '"').join(",")).join("\n");
}
