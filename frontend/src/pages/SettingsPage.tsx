import { useEffect, useState } from "react";
import { AppLayout } from "../layouts/AppLayout";
import { Badge } from "../components/Badge";
import { Fact } from "../components/Fact";
import { FormField } from "../components/FormField";
import { Toggle } from "../components/Toggle";
import { useTheme } from "../context/themeContext";
import { useWallet } from "../context/walletContext";
import { CHAIN_NAMES, REQUIRED_CHAIN_ID, REQUIRED_NETWORK, RPC_URL } from "../services/walletService";
import { CONTRACT_ADDRESS } from "../services/blockchain";

const tabs = [
  { label: "Profile & wallet", target: "profile" },
  { label: "Workspace", target: "profile" },
  { label: "Appearance", target: "appearance" },
  { label: "Notifications", target: "notifications" },
  { label: "Network", target: "network" },
];

const notificationRows = [
  { key: "custody", title: "Custody requests", text: "Updates when your organization receives a batch." },
  { key: "transactions", title: "Transaction updates", text: "Confirmation and failure notices for your submissions." },
  { key: "stages", title: "Stage completion", text: "Progress updates for batches you manage." },
] as const;

type NotifyKey = (typeof notificationRows)[number]["key"];

export default function SettingsPage() {
  const { wallet, openConnect, disconnect } = useWallet();
  const { theme, setTheme } = useTheme();
  const connected = wallet.connected;
  const [activeTab, setActiveTab] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const [workspace, setWorkspace] = useState("HoneyTrace");
  const [language, setLanguage] = useState("English");
  const [timeZone, setTimeZone] = useState("Algiers · UTC+1");
  const [notify, setNotify] = useState<Record<NotifyKey, boolean>>({
    custody: true,
    transactions: true,
    stages: true,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);

  function goTo(index: number) {
    setActiveTab(index);
    const el = document.getElementById(tabs[index].target);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <AppLayout title="Settings">
      <div className="intro">
        <div>
          <h2 className="intro__title">Workspace settings</h2>
          <p className="muted">Manage your profile, wallet connection and network preferences.</p>
        </div>
        {saved && <span className="saved">Changes saved</span>}
        <button className="btn btn--primary btn--lg" onClick={() => setSaved(true)}>Save changes</button>
      </div>

      <div className="settings-tabs">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            className={i === activeTab ? "settings-tab settings-tab--active" : "settings-tab"}
            onClick={() => goTo(i)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="profile" className="grid grid--settings">
        <section className="card">
          <h2 className="card__title">Profile details</h2>
          <div className="stack">
            <FormField label="Display name">
              <input className="field__control" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </FormField>
            <FormField label="Workspace">
              <input className="field__control" value={workspace} onChange={(e) => setWorkspace(e.target.value)} />
            </FormField>
            <FormField label="Role">
              <input
                className="field__control"
                value={wallet.role ?? (connected ? "Unregistered wallet" : "Connect a wallet to view your role")}
                disabled
                readOnly
              />
            </FormField>
            <div className="field-row">
              <FormField label="Language">
                <select className="field__control" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option>English</option>
                  <option>Français</option>
                  <option>العربية</option>
                </select>
              </FormField>
              <FormField label="Time zone">
                <select className="field__control" value={timeZone} onChange={(e) => setTimeZone(e.target.value)}>
                  <option>Algiers · UTC+1</option>
                  <option>Paris · UTC+1</option>
                  <option>UTC</option>
                </select>
              </FormField>
            </div>
            <p className="muted small">Your role is tied to your registered wallet and cannot be edited here.</p>
          </div>
        </section>

        <section className="card wallet">
          <div className="card__heading">
            <h2>Connected wallet</h2>
            {connected ? <Badge>Connected</Badge> : <Badge className="badge--muted">Disconnected</Badge>}
          </div>
          <p className="wallet__name">MetaMask</p>
          <p className="wallet__address">{connected ? wallet.address : "No wallet connected"}</p>
          <p className="muted">{connected ? `${CHAIN_NAMES[wallet.chainId] || `Chain ${wallet.chainId}`} · Chain ID ${wallet.chainId}` : "Wallet disconnected"}</p>
          <div>
            <button className="btn btn--secondary btn--lg" onClick={connected ? disconnect : openConnect}>
              {connected ? "Disconnect wallet" : "Connect wallet"}
            </button>
          </div>
          <p className="muted">Disconnecting does not remove your registered role or change existing records.</p>
        </section>
      </div>

      <section id="network" className="card">
        <h2 className="card__title">Network &amp; contract</h2>
        <div className="facts">
          <Fact label="Active network" value={CHAIN_NAMES[wallet.chainId] || (connected ? `Chain ${wallet.chainId}` : REQUIRED_NETWORK)} />
          <Fact label="Required chain ID" value={String(REQUIRED_CHAIN_ID)} />
          <Fact label="Contract" value={CONTRACT_ADDRESS} />
          <Fact label="RPC endpoint" value={RPC_URL} />
        </div>
        {connected && wallet.chainId !== REQUIRED_CHAIN_ID && <p className="error-note">Switch MetaMask to {REQUIRED_NETWORK} to submit transactions.</p>}
        <p className="amber-note">Local development network. These records are not published to a public mainnet.</p>
      </section>

      <section id="appearance" className="card">
        <h2 className="card__title">Appearance</h2>
        <p className="muted small">Choose the workspace look. Your preference is saved in this browser.</p>
        <div className="appearance-options" role="group" aria-label="Color theme">
          <button
            type="button"
            aria-pressed={theme === "light"}
            className={theme === "light" ? "appearance-option appearance-option--selected" : "appearance-option"}
            onClick={() => setTheme("light")}
          >
            <span className="appearance-swatch appearance-swatch--light" aria-hidden="true" />
            <span className="appearance-option__name">Light</span>
            <span className="appearance-option__description">Clean and bright</span>
          </button>
          <button
            type="button"
            aria-pressed={theme === "dark"}
            className={theme === "dark" ? "appearance-option appearance-option--selected" : "appearance-option"}
            onClick={() => setTheme("dark")}
          >
            <span className="appearance-swatch appearance-swatch--dark" aria-hidden="true" />
            <span className="appearance-option__name">Dark</span>
            <span className="appearance-option__description">Forest and honey</span>
          </button>
          <button
            type="button"
            aria-pressed={theme === "glass"}
            className={theme === "glass" ? "appearance-option appearance-option--selected" : "appearance-option"}
            onClick={() => setTheme("glass")}
          >
            <span className="appearance-swatch appearance-swatch--glass" aria-hidden="true" />
            <span className="appearance-option__name">Liquid Glass</span>
            <span className="appearance-option__description">Soft blur and translucency</span>
          </button>
          <button
            type="button"
            aria-pressed={theme === "glass-bold"}
            className={theme === "glass-bold" ? "appearance-option appearance-option--selected" : "appearance-option"}
            onClick={() => setTheme("glass-bold")}
          >
            <span className="appearance-swatch appearance-swatch--glass-bold" aria-hidden="true" />
            <span className="appearance-option__name">Liquid Glass Bold</span>
            <span className="appearance-option__description">Vivid color and luminous glow</span>
          </button>
        </div>
      </section>

      <section id="notifications" className="card">
        <h2 className="card__title">Operational notifications</h2>
        <div className="stack">
          {notificationRows.map((n) => (
            <div className="toggle-row" key={n.key}>
              <div>
                <p className="toggle-row__title">{n.title}</p>
                <p className="muted small">{n.text}</p>
              </div>
              <Toggle
                label={n.title}
                checked={notify[n.key]}
                onChange={(v) => setNotify((s) => ({ ...s, [n.key]: v }))}
              />
            </div>
          ))}
        </div>
      </section>
    </AppLayout>
  );
}