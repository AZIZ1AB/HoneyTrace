import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { WalletContext } from "./walletContext";
import type {
  TxOptions,
  TxState,
  WalletContextValue,
  WalletState,
} from "./walletContext";
import { ConnectWalletModal } from "../components/ConnectWalletModal";
import { WrongNetworkModal } from "../components/WrongNetworkModal";
import { TxToast } from "../components/TxToast";
import {
  REQUIRED_CHAIN_ID,
  detectConnection,
  getEthereum,
  parseChainId,
  requestConnection,
  requestNetworkSwitch,
} from "../services/walletService";
import { getStakeholder } from "../services/blockchain";

const disconnected: WalletState = {
  connected: false,
  address: "",
  chainId: 0,
  name: "",
  role: null,
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<WalletState>(disconnected);
  const [modal, setModal] = useState<"connect" | "network" | null>(null);
  const [busy, setBusy] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [tx, setTx] = useState<TxState | null>(null);
  const disconnectedByUser = useRef(false);

  const updateWallet = useCallback(async (address: string, chainId: number) => {
    if (chainId !== REQUIRED_CHAIN_ID) {
      setWallet({ connected: true, address, chainId, name: "", role: null });
      setWalletError("");
      return;
    }
    try {
      const stakeholder = await getStakeholder(address);
      setWallet({
        connected: true,
        address,
        chainId,
        name: stakeholder?.name ?? "",
        role: stakeholder?.role ?? null,
      });
      setWalletError("");
    } catch (error) {
      setWallet({ connected: true, address, chainId, name: "", role: null });
      setWalletError(errorMessage(error));
    }
  }, []);

  useEffect(() => {
    let active = true;
    let ethereum;
    try {
      ethereum = getEthereum();
    } catch {
      return;
    }

    void detectConnection().then((result) => {
      if (active && result) void updateWallet(result.address, result.chainId);
    }).catch((error: unknown) => {
      if (active) setWalletError(errorMessage(error));
    });

    const handleAccountsChanged = (value: unknown) => {
      if (!Array.isArray(value)) {
        setWalletError("MetaMask returned an invalid account list.");
        return;
      }
      const accounts = value.filter((account): account is string => typeof account === "string");
      if (accounts.length !== value.length) {
        setWalletError("MetaMask returned an invalid account list.");
        return;
      }
      if (!accounts.length) {
        disconnectedByUser.current = false;
        setWallet(disconnected);
        return;
      }
      disconnectedByUser.current = false;
      void ethereum.request({ method: "eth_chainId" }).then((chain) => {
        void updateWallet(accounts[0], parseChainId(chain));
      }).catch((error: unknown) => setWalletError(errorMessage(error)));
    };
    const handleChainChanged = (value: unknown) => {
      let chainId: number;
      try {
        chainId = parseChainId(value);
      } catch (error) {
        setWalletError(errorMessage(error));
        return;
      }
      if (disconnectedByUser.current) return;
      void detectConnection().then((result) => {
        if (result) void updateWallet(result.address, chainId);
      }).catch((error: unknown) => setWalletError(errorMessage(error)));
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);
    return () => {
      active = false;
      ethereum.removeListener("accountsChanged", handleAccountsChanged);
      ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [updateWallet]);

  useEffect(() => {
    if (!tx || tx.status !== "success") return;
    const timer = setTimeout(() => setTx(null), 9000);
    return () => clearTimeout(timer);
  }, [tx]);

  async function connect() {
    setBusy(true);
    disconnectedByUser.current = false;
    setWalletError("");
    try {
      const result = await requestConnection();
      await updateWallet(result.address, result.chainId);
      setModal(result.chainId === REQUIRED_CHAIN_ID ? null : "network");
    } catch (error) {
      setWalletError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function switchNetwork() {
    setBusy(true);
    disconnectedByUser.current = false;
    setWalletError("");
    try {
      await requestNetworkSwitch();
      const result = await detectConnection();
      if (!result) {
        setWallet(disconnected);
        setModal("connect");
        return;
      }
      await updateWallet(result.address, result.chainId);
      setModal(null);
    } catch (error) {
      setWalletError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function ensureReady(): boolean {
    if (!wallet.connected) {
      setModal("connect");
      return false;
    }
    if (wallet.chainId !== REQUIRED_CHAIN_ID) {
      setModal("network");
      return false;
    }
    return true;
  }

  async function sendTransaction<T>(
    opts: TxOptions<T>,
    apply: (onSubmitted: (hash: string) => void) => Promise<T>
  ): Promise<T | null> {
    const retry = () => { void sendTransaction(opts, apply); };
    let submittedHash = "";
    setTx({
      status: "pending",
      title: "Preparing transaction",
      message: opts.pendingMessage ?? "Waiting for MetaMask approval.",
    });
    try {
      const result = await apply((hash) => {
        submittedHash = hash;
        setTx({
          status: "pending",
          title: "Waiting for confirmation",
          message: opts.pendingMessage ?? "Transaction submitted to the blockchain.",
          hash,
        });
      });
      if (!submittedHash) throw new Error("Transaction completed without a blockchain transaction hash.");
      setTx({
        status: "success",
        title: opts.title,
        message: opts.message(result),
        hash: submittedHash,
        viewTo: opts.viewTo ? opts.viewTo(result) : undefined,
      });
      return result;
    } catch (error) {
      setTx({
        status: "failed",
        title: "Transaction failed",
        message: errorMessage(error),
        hash: submittedHash || undefined,
        retry,
      });
      return null;
    }
  }

  const value: WalletContextValue = {
    wallet,
    openConnect: () => { setWalletError(""); setModal("connect"); },
    disconnect: () => {
      disconnectedByUser.current = true;
      setWallet(disconnected);
      setModal(null);
    },
    ensureReady,
    sendTransaction,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
      {modal === "connect" && (
        <ConnectWalletModal
          busy={busy}
          error={walletError}
          onConnect={connect}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "network" && (
        <WrongNetworkModal
          chainId={wallet.chainId}
          busy={busy}
          error={walletError}
          onSwitch={switchNetwork}
          onClose={() => setModal(null)}
        />
      )}
      {walletError && !modal && (
        <div className="toast toast--failed" role="alert">
          <p className="toast__title">Wallet / network issue</p>
          <p className="modal__text">{walletError}</p>
          <button className="btn btn--secondary btn--block" onClick={() => setWalletError("")}>Dismiss</button>
        </div>
      )}
      {tx && <TxToast tx={tx} onDismiss={() => setTx(null)} />}
    </WalletContext.Provider>
  );
}
