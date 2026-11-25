import { getBatchById } from "./batchService";
import { STAGE_ORDER } from "./batchService";

export interface PublicStage {
  name: string;
  recorded: boolean;
  time?: string;
  actor: string;
  note: string;
}

export interface PublicBatch {
  id: string;
  product: string;
  place: string;
  harvester: string;
  apiary: string;
  location: string;
  harvestDate: string;
  quantityKg: number;
  stage: string;
  packaging: string;
  retailPartner: string;
  stages: PublicStage[];
  verifiedAt: string;
}

function verifiedNow(): string {
  return new Date().toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function getPublicBatch(id: string): Promise<PublicBatch | null> {
  if (!id.trim()) return null;
  const detail = await getBatchById(id.trim());
  if (!detail) return null;
  const stages = STAGE_ORDER.map((name) => {
    const record = detail.history.find((item) => item.kind === "stage" && item.stage === name);
    return {
      name,
      recorded: Boolean(record),
      time: record?.time,
      actor: record?.actor ?? "Not yet recorded",
      note: record?.details ?? "Not yet recorded.",
    };
  });
  return {
    id: detail.id,
    product: `${detail.floralOrigin.toUpperCase()} HONEY`,
    place: detail.location,
    harvester: detail.beekeeper,
    apiary: detail.location,
    location: detail.location,
    harvestDate: detail.harvestDate,
    quantityKg: detail.quantityKg,
    stage: detail.stage,
    packaging: "Not recorded on-chain",
    retailPartner: detail.stage === "Retail ready" ? detail.custodian : "Not recorded on-chain",
    stages,
    verifiedAt: verifiedNow(),
  };
}
