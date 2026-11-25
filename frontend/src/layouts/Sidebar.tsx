import { NavLink } from "react-router-dom";
import {
  OverviewIcon, BatchesIcon, StakeholdersIcon,
  SupplyChainIcon, TraceabilityIcon, AnalyticsIcon, SettingsIcon,
} from "../components/Icons";
import { useWallet } from "../context/walletContext";

const nav = [
  { label: "Overview", to: "/app", icon: <OverviewIcon /> },
  { label: "Honey Batches", to: "/batches", icon: <BatchesIcon /> },
  { label: "Stakeholders", to: "/stakeholders", icon: <StakeholdersIcon /> },
  { label: "Supply Chain", to: "/supply-chain", icon: <SupplyChainIcon /> },
  { label: "Traceability", to: "/traceability", icon: <TraceabilityIcon /> },
  { label: "Analytics", to: "/analytics", icon: <AnalyticsIcon /> },
  { label: "Settings", to: "/settings", icon: <SettingsIcon /> },
];

export function Sidebar() {
  const { wallet } = useWallet();
  const role = wallet.role ?? (wallet.connected ? "Unregistered" : "Disconnected");
  const name = wallet.name || wallet.address || "Connect wallet";
  return (
    <aside className="sidebar">
      <div className="wordmark"><span>⬡</span><strong>HoneyTrace</strong></div>
      <p className="sidebar__label">WORKSPACE</p>
      <nav className="sidebar__nav">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === "/app" || n.to === "/batches"}
            className={({ isActive }) => (isActive ? "navitem navitem--active" : "navitem")}
          >
            {n.icon}
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar__spacer" />
      <div className="network">
        <p>●  {wallet.chainId === 31337 ? "Connected to local chain" : "Check network connection"}</p>
        <p>Hardhat local · Chain 31337</p>
      </div>
      <div className="role">
        <p>{role.toUpperCase() + " WORKSPACE"}</p>
        <strong>{name + "   ⌄"}</strong>
      </div>
    </aside>
  );
}