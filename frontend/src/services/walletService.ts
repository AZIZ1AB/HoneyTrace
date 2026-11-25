import type { Eip1193Provider } from "ethers";
import deployment from "../contracts/deployment.json";

export const REQUIRED_CHAIN_ID = deployment.chainId;
export const REQUIRED_NETWORK = "Hardhat local";
export const RPC_URL = deployment.rpcUrl;

export const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  11155111: "Sepolia",
  31337: REQUIRED_NETWORK,
};

export function assertNetworkAvailable(): void {
  if (import.meta.env.PROD && REQUIRED_CHAIN_ID === 31337) {
    throw new Error(
      "This hosted preview is configured for Hardhat Local and cannot access a local RPC. Configure a public network before enabling blockchain features.",
    );
  }
}

export interface EthereumProvider extends Eip1193Provider {
  on(event: string, listener: (...args: unknown[]) => void): void;
  removeListener(event: string, listener: (...args: unknown[]) => void): void;
}

export function getEthereum(): EthereumProvider {
  const ethereum = (window as Window & { ethereum?: EthereumProvider }).ethereum;
  if (!ethereum) throw new Error("MetaMask is not installed. Install MetaMask to connect a wallet.");
  return ethereum;
}

export function parseChainId(value: unknown): number {
  if (typeof value !== "string") throw new Error("MetaMask returned an invalid chain ID.");
  const result = Number.parseInt(value, 16);
  if (!Number.isSafeInteger(result)) throw new Error("MetaMask returned an invalid chain ID.");
  return result;
}

function parseAccounts(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((account) => typeof account === "string")) {
    throw new Error("MetaMask returned an invalid account list.");
  }
  return value;
}

export async function requestConnection(): Promise<{ address: string; chainId: number }> {
  const ethereum = getEthereum();
  const accounts = parseAccounts(await ethereum.request({ method: "eth_requestAccounts" }));
  if (!accounts.length) throw new Error("No wallet account was selected.");
  const chainId = await ethereum.request({ method: "eth_chainId" });
  return { address: accounts[0], chainId: parseChainId(chainId) };
}

export async function detectConnection(): Promise<{ address: string; chainId: number } | null> {
  const ethereum = getEthereum();
  const [accountResult, chainResult] = await Promise.all([
    ethereum.request({ method: "eth_accounts" }),
    ethereum.request({ method: "eth_chainId" }),
  ]);
  const accounts = parseAccounts(accountResult);
  return accounts.length ? { address: accounts[0], chainId: parseChainId(chainResult) } : null;
}

export async function requestNetworkSwitch(): Promise<void> {
  assertNetworkAvailable();
  const ethereum = getEthereum();
  const chainId = "0x7a69";
  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId }],
    });
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
    if (code !== 4902) throw error;
    await ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId,
        chainName: REQUIRED_NETWORK,
        nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
        rpcUrls: [RPC_URL],
      }],
    });
  }
}
