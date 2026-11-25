import type { BatchStage } from "../types";

const stageClass: Record<BatchStage, string> = {
  Harvested: "badge--green",
  Extracted: "badge--green",
  Processed: "badge--green",
  Packaged: "badge--green",
  Shipped: "badge--blue",
  "Retail ready": "badge--green",
  Received: "badge--blue",
};
export function Badge({ children, className = "badge--green" }: { children: React.ReactNode; className?: string }) {
  return <span className={`badge ${className}`}>{children}</span>;
}

export function StageBadge({ stage }: { stage: BatchStage }) {
  return <Badge className={stageClass[stage]}>{stage}</Badge>;
}
