import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/layout/Layout";

import { DashboardPage } from "./pages/DashboardPage";
import { NewAnalysisPage } from "./pages/NewAnalysisPage";
import { ProcessingPage } from "./pages/ProcessingPage";
import { ResultsPage } from "./pages/ResultsPage";
import { HistoryPage } from "./pages/HistoryPage";
import { ModelPerformancePage } from "./pages/ModelPerformancePage";
import { ExplainabilityGalleryPage } from "./pages/ExplainabilityGalleryPage";
import { SystemStatusPage } from "./pages/SystemStatusPage";

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="dashboard" element={<Navigate to="/" replace />} />
        <Route path="analysis/new" element={<NewAnalysisPage />} />
        <Route path="analysis/:analysisId/processing" element={<ProcessingPage />} />
        <Route path="analysis/:analysisId/results" element={<ResultsPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="model-performance" element={<ModelPerformancePage />} />
        <Route path="explainability" element={<ExplainabilityGalleryPage />} />
        <Route path="system-status" element={<SystemStatusPage />} />
        <Route path="settings" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default App;
