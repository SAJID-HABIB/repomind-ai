import { useState } from "react";
import { useRepositoryContext } from "../modules/repository-manager/context/useRepositoryContext";
import API_URL from "../config/api";

function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#171722] p-4">
      <p className="text-xs text-slate-400">{title}</p>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-2xl font-bold text-white">{value}</span>
        <span className="text-xl text-violet-400">{icon}</span>
      </div>
    </div>
  );
}

function FileList({ title, files, color }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#171722] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <span className={`text-xs ${color}`}>{files.length} files</span>
      </div>

      {files.length ? (
        <div className="max-h-52 space-y-2 overflow-y-auto">
          {files.map((file) => (
            <div
              key={file}
              className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300"
            >
              {file}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">No files found.</p>
      )}
    </div>
  );
}

function ChangeImpactAnalyzer() {
  const { selectedRepository } = useRepositoryContext();

  const [impactResult, setImpactResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const analysisResult = selectedRepository?.analysisResult;
  const repositoryChanges = analysisResult?.changes;
  const changes = repositoryChanges?.changes || {};

  const changedFiles = [
    ...(changes.added || []),
    ...(changes.modified || []),
    ...(changes.deleted || []),
  ];

  async function handleAnalyzeImpact() {
    if (!changedFiles.length) {
      setError("No changed files available. Scan the repository again.");
      setImpactResult(null);
      return;
    }

    setLoading(true);
    setError("");
    setImpactResult(null);

    try {
      const response = await fetch(`${API_URL}/api/change-impact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: analysisResult.files || [],
          changedFiles,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Impact analysis failed.");
      }

      setImpactResult(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!selectedRepository || !analysisResult) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-xl font-semibold text-white">
          Change Impact Analyzer
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Select and scan a repository first.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-5 text-white">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold">Change Impact Analyzer</h1>
        <p className="mt-1 text-xs text-slate-400">
          Analyze repository changes and identify affected dependencies.
        </p>
      </div>

      {/* Repository Information */}
      <section className="rounded-xl border border-slate-800 bg-[#171722] p-4">
        <p className="text-xs text-slate-400">ACTIVE REPOSITORY</p>
        <h2 className="mt-2 text-base font-semibold">
          {selectedRepository.name}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {analysisResult.totalFiles || analysisResult.files?.length || 0} files
          analyzed
        </p>
      </section>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Detected Changes */}
        <section className="rounded-xl border border-slate-800 bg-[#171722] p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Detected Changes</h2>
            <span className="rounded-md bg-violet-500/10 px-2 py-1 text-xs text-violet-300">
              {changedFiles.length} changes
            </span>
          </div>

          <div className="space-y-3">
            <FileList
              title="Added Files"
              files={changes.added || []}
              color="text-emerald-400"
            />
            <FileList
              title="Modified Files"
              files={changes.modified || []}
              color="text-amber-400"
            />
            <FileList
              title="Deleted Files"
              files={changes.deleted || []}
              color="text-red-400"
            />
          </div>

          <button
            onClick={handleAnalyzeImpact}
            disabled={loading || changedFiles.length === 0}
            className="mt-4 w-full rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Analyzing Impact..." : "Analyze Change Impact"}
          </button>

          {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
        </section>

        {/* Right: Impact Results */}
        <section className="space-y-4 rounded-xl border border-slate-800 bg-[#171722] p-4">
          <div>
            <h2 className="text-sm font-semibold">Impact Analysis Results</h2>
            <p className="mt-1 text-xs text-slate-500">
              Dependency impact of detected repository changes.
            </p>
          </div>

          {impactResult ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  title="Changed Files"
                  value={impactResult.changedFiles.length}
                  icon="⌘"
                />
                <StatCard
                  title="Total Affected"
                  value={impactResult.totalAffected}
                  icon="◈"
                />
                <StatCard
                  title="Direct Impact"
                  value={impactResult.directImpact.length}
                  icon="↳"
                />
                <StatCard
                  title="Indirect Impact"
                  value={impactResult.indirectImpact.length}
                  icon="⌁"
                />
              </div>

              <FileList
                title="Directly Affected Files"
                files={impactResult.directImpact}
                color="text-blue-400"
              />

              <FileList
                title="Indirectly Affected Files"
                files={impactResult.indirectImpact}
                color="text-violet-400"
              />
            </>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-lg border border-dashed border-slate-700">
              <div className="text-center">
                <div className="text-3xl text-violet-400">⌘</div>
                <p className="mt-3 text-sm text-slate-300">
                  No impact analysis yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Run analysis to see affected files.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default ChangeImpactAnalyzer;
