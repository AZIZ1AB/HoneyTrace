import { useWallet } from "../context/walletContext";

function shortAddress(address: string): string {
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";
}

export function Topbar({ title }: { title: string }) {
  const { wallet, openConnect } = useWallet();

  return (
    <header className="topbar">
      <h1>{title}</h1>
      <div className="topbar__search">⌕  Search batches, stakeholders…</div>
      <span className="topbar__network">●  {wallet.chainId === 31337 ? "Hardhat local" : wallet.connected ? `Chain ${wallet.chainId}` : "Wallet disconnected"}</span>
      {wallet.connected ? (
        <button className="btn btn--secondary btn--lg" title={wallet.address}>{shortAddress(wallet.address) + "  ⌄"}</button>
      ) : (
        <button className="btn btn--primary btn--lg" onClick={openConnect}>Connect wallet</button>
      )}
      <span className="topbar__user">{wallet.name || wallet.role || "Partner"}  ⌄</span>
    </header>
  );
}