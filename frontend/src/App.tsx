import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WalletProvider } from "./context/WalletProvider";
import { ThemeProvider } from "./context/ThemeProvider";
import OverviewPage from "./pages/OverviewPage";
import HoneyBatchesPage from "./pages/HoneyBatchesPage";
import RegisterBatchPage from "./pages/RegisterBatchPage";
import BatchDetailsPage from "./pages/BatchDetailsPage";
import StakeholdersPage from "./pages/StakeholdersPage";
import SupplyChainPage from "./pages/SupplyChainPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import SettingsPage from "./pages/SettingsPage";
import PublicTraceabilityPage from "./pages/PublicTraceabilityPage";
import LandingPage from "./pages/LandingPage";
import StoryLandingPage from "./pages/StoryLandingPage";

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <WalletProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/story" element={<StoryLandingPage />} />
            <Route path="/app" element={<OverviewPage />} />
            <Route path="/batches" element={<HoneyBatchesPage />} />
            <Route path="/batches/new" element={<RegisterBatchPage />} />
            <Route path="/batches/:id" element={<BatchDetailsPage />} />
            <Route path="/stakeholders" element={<StakeholdersPage />} />
            <Route path="/supply-chain" element={<SupplyChainPage />} />
            <Route path="/traceability" element={<PublicTraceabilityPage />} />
            <Route path="/traceability/:id" element={<PublicTraceabilityPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </WalletProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}