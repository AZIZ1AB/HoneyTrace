export type BatchStage =
  | "Harvested"
  | "Extracted"
  | "Processed"
  | "Packaged"
  | "Shipped"
  | "Received"
  | "Retail ready";

export interface HoneyBatch {
  id: string;
  beekeeper: string;
  beekeeperWallet: string;
  location: string;
  stage: BatchStage;
  quantityKg: number;
  custodian: string;
  custodianWallet: string;
  originTx: string;
}

export interface Kpi {
  label: string;
  value: number;
  note: string;
  positive?: boolean;
}

export interface ActivityItem {
  title: string;
  detail: string;
  time: string;
  color: "blue" | "green" | "amber";
}

export interface ChainTransaction {
  hash: string;
  action: string;
  batchId: string;
  time: string;
}

export interface DashboardData {
  kpis: Kpi[];
  production: { month: string; kg: number }[];
  productionTotal: number;
  productionGrowth: string;
  distribution: { retailReady: number; inTransit: number; processing: number };
  batches: HoneyBatch[];
  activity: ActivityItem[];
  transactions: ChainTransaction[];
}
export interface BatchRecord extends HoneyBatch {
  floralOrigin: string;
  harvestDate: string;
}

export interface StageStep {
  name: string;
  state: "done" | "current" | "upcoming";
  time?: string;
}

export interface CustodyTransfer {
  time: string;
  from: string;
  to: string;
  hash: string;
}

export interface BatchHistoryRecord {
  stage: BatchStage;
  details: string;
  actor: string;
  time: string;
  hash: string;
  kind: "stage" | "custody";
  to?: string;
}

export interface BatchDetail extends BatchRecord {
  registeredOn: string;
  locationFull: string;
  apiary: string;
  network: string;
  registeredBy: string;
  originTx: string;
  stages: StageStep[];
  recorded: number;
  nextStep: string;
  custody: CustodyTransfer[];
  history: BatchHistoryRecord[];
}
export type StakeholderRole = "Admin" | "Beekeeper" | "Processor" | "Distributor" | "Retailer";

export interface Stakeholder {
  name: string;
  wallet: string;
  role: StakeholderRole;
  status: "Registered";
}

export interface StakeholderSummary {
  partners: Stakeholder[];
  counts: Record<"All" | StakeholderRole, number>;
}

export interface SupplyStage {
  name: string;
  number: number;
  state: StageStep["state"];
  organization: string;
  role: StakeholderRole;
  when: string;
  note: string;
}

export interface NextAction {
  role: StakeholderRole;
  title: string;
  buttonLabel: string;
  hint: string;
  custodyNote: string;
}

export interface ChainEvent {
  stage: string;
  organization: string;
  time: string;
  hash: string;
}

export interface SupplyChainView {
  batchId: string;
  product: string;
  origin: string;
  quantityKg: number;
  custodian: string;
  custodianWallet: string;
  stage: BatchStage;
  stages: SupplyStage[];
  nextAction: NextAction | null;
  custody: { organization: string; wallet: string; route: string; note: string };
  events: ChainEvent[];
}