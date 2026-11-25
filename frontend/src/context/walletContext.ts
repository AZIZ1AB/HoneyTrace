import { createContext, useContext } from "react";
import type { StakeholderRole } from "../types";

export interface WalletState {
  connected: boolean;
  address: string;
  chainId: number;
  name: string;
  role: StakeholderRole | null;
}

export interface TxState {
  status: "pending" | "success" | "failed";
  title: string;
  message: string;
  hash?: string;
  viewTo?: string;
  retry?: () => void;
}

export interface TxOptions<T> {
  title: string;
  pendingMessage?: string;
  message: (result: T) => string;
  viewTo?: (result: T) => string;
}

export interface WalletContextValue {
  wallet: WalletState;
  openConnect: () => void;
  disconnect: () => void;
  /** true when connected on the right network; otherwise opens the matching modal */
  ensureReady: () => boolean;
  /** returns the action's result, or null if the transaction failed */
  sendTransaction: <T>(
    opts: TxOptions<T>,
    apply: (onSubmitted: (hash: string) => void) => Promise<T>
  ) => Promise<T | null>;
}

export const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}