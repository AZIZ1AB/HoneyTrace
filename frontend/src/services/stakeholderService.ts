import { getAllStakeholders, registerStakeholderOnChain } from "./blockchain";
import type { Submitted } from "./blockchain";
import type { Stakeholder, StakeholderRole, StakeholderSummary } from "../types";

export const ROLES: StakeholderRole[] = ["Beekeeper", "Processor", "Distributor", "Retailer"];

export const ROLE_RESPONSIBILITIES: Record<StakeholderRole, string> = {
  Admin: "Register partners and assign roles",
  Beekeeper: "Create harvested honey batches",
  Processor: "Extract, process and package honey",
  Distributor: "Ship and receive batches",
  Retailer: "Release batches for retail",
};

export async function getStakeholders(): Promise<StakeholderSummary> {
  const partners: Stakeholder[] = (await getAllStakeholders()).map((person) => ({
    name: person.name,
    wallet: person.wallet,
    role: person.role,
    status: "Registered",
  }));
  const counts: StakeholderSummary["counts"] = {
    All: partners.length,
    Admin: 0,
    Beekeeper: 0,
    Processor: 0,
    Distributor: 0,
    Retailer: 0,
  };
  partners.forEach((person) => {
    counts[person.role] += 1;
  });
  return { partners, counts };
}

export async function registerStakeholder(
  input: { name: string; wallet: string; role: StakeholderRole },
  onSubmitted: Submitted,
): Promise<Stakeholder> {
  const result = await registerStakeholderOnChain(input, onSubmitted);
  return { ...result, status: "Registered" };
}
