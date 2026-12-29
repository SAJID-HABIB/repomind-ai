import { useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/layout/Sidebar";
import Navbar from "./components/layout/Navbar";
import ChangeImpactAnalyzer from "./pages/ChangeImpactAnalyzer";
import { useRepositoryContext } from "./modules/repository-manager/context/useRepositoryContext";
import Repositories from "./pages/Repositories";
import Analyzer from "./pages/Analyzer";
import CodeGraph from "./pages/CodeGraph";
import ApiTracing from "./pages/ApiTracing";
import AIAssistant from "./pages/AIAssistant";
import Dashboard from "./pages/Dashboard";
import "./App.css";

function App() {
  const [isSideBarOpen, setIsSideBarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { selectedRepository } = useRepositoryContext();

  const analysisResult = selectedRepository?.analysisResult || null;
  const sourceFiles = selectedRepository?.sourceFiles || [];

  return (
    <div className="flex min-h-screen w-full bg-slate-950">
      <div
        className={`hidden shrink-0 transition-all duration-300 md:block ${
          isSidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onToggle={() => setIsSidebarCollapsed((previous) => !previous)}
        />
      </div>

      {isSideBarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close sidebar"
            className="absolute inset-0 bg-black/60"
            onClick={() => setIsSideBarOpen(false)}
          />
          <div className="relative h-full w-64 max-w-[85vw] overflow-y-auto bg-slate-900 shadow-2xl shadow-black/50">
            <button
              type="button"
              aria-label="Close sidebar"
              className="absolute right-3 top-4 z-10 rounded-lg px-3 py-2 text-white hover:bg-slate-800"
              onClick={() => setIsSideBarOpen(false)}
            >
              ✕
            </button>
            <Sidebar />
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <Navbar onMenuClick={() => setIsSideBarOpen(true)} />
        <main className="w-full space-y-6 p-4 sm:space-y-8 sm:p-6 lg:p-8">
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard totalFiles={analysisResult?.totalFiles ?? 0} />
              }
            />
            {/* Change Impact test */}
            <Route path="/analyzer" element={<Analyzer />} />
            <Route path="/change-impact" element={<ChangeImpactAnalyzer />} />
            <Route
              path="/api-tracing"
              element={
                <ApiTracing
                  key={selectedRepository?.id || "no-selected-repository"}
                  sourceFiles={sourceFiles}
                />
              }
            />
            <Route
              path="/code-graph"
              element={<CodeGraph analysisResult={analysisResult} />}
            />
            <Route path="/ai-assistant" element={<AIAssistant />} />
            <Route path="/repositories" element={<Repositories />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
