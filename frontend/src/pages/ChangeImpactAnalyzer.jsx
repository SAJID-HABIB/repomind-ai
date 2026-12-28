
import { useMemo, useState } from "react";
import DependencyGraph from "../modules/analyzer/components/DependencyGraph";
import { useRepositoryContext } from "../modules/repository-manager/context/useRepositoryContext";
import API_URL from "../config/api";

function StatCard({ title, value, icon, color, description }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#171722] p-4">
      <div className="flex items-center justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${color}`}>
          {icon}
        </div>
        <span className="text-3xl font-bold text-white">{value}</span>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-200">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function Section({ title, children, action }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-[#171722] p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ChangeImpactAnalyzer() {
  const { selectedRepository } = useRepositoryContext();

  const [impactResult, setImpactResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("summary");

  const analysisResult = selectedRepository?.analysisResult;
  const repositoryChanges = analysisResult?.changes;
  const changes = repositoryChanges?.changes || {};

  const added = changes.added || [];
  const modified = changes.modified || [];
  const deleted = changes.deleted || [];

  const changedFiles = [...added, ...modified, ...deleted];

  const directImpact = impactResult?.directImpact || [];
  const indirectImpact = impactResult?.indirectImpact || [];
  const analyzedChangedFiles = impactResult?.changedFiles || [];

  const totalAffected = impactResult?.totalAffected ?? 0;

  const affectedFiles = useMemo(() => {
    const files = [
      ...directImpact.map((file) => ({ path: file, type: "direct" })),
      ...indirectImpact.map((file) => ({ path: file, type: "indirect" })),
    ];

    return files.filter((file) => {
      const matchesSearch = file.path
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        activeFilter === "all" || file.type === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [directImpact, indirectImpact, search, activeFilter]);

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
      console.log("CHANGED FILES:", changedFiles);
console.log("TOTAL ANALYZED FILES:", analysisResult.files?.length);

console.log("FIRST ANALYZED FILE:", analysisResult.files?.[0]);

console.log(
  "FILES WITH DEPENDENCIES:",
  analysisResult.files?.filter(
    (file) => file.dependencies?.length > 0
  )
);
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
      <div className="rounded-xl border border-slate-800 bg-[#171722] p-8 text-center">
        <div className="text-4xl text-violet-400">⌘</div>
        <h1 className="mt-4 text-xl font-bold text-white">
          Change Impact Analyzer
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Select and scan a repository first.
        </p>
      </div>
    );
  }

  const directPercentage = totalAffected
    ? (directImpact.length / totalAffected) * 100
    : 0;

  const indirectPercentage = totalAffected
    ? (indirectImpact.length / totalAffected) * 100
    : 0;
const impactGraphNodes = (impactResult?.graph?.nodes || []).map((node) => ({
  id: node.id,
  impactType: node.type,
  depth: node.depth,
}));

const impactGraphEdges = (impactResult?.graph?.edges || []).map((edge) => ({
  source: edge.source,
  target: edge.target,
}));
console.log("CHANGE IMPACT DEBUG:", {
  repository: selectedRepository.name,
  changes: analysisResult?.changes,
  files: analysisResult?.files?.length,
});
  return (
    <div className="min-h-full space-y-5 bg-[#0c0c14] p-1 text-white">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-600/20 text-3xl text-violet-400">
            ⌘
          </div>
          <div>
            <h1 className="text-2xl font-bold">
              Change Impact Analyzer
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Discover files and dependencies affected by repository changes.
            </p>
          </div>
        </div>

        <span className="rounded-lg border border-slate-700 bg-[#171722] px-3 py-2 text-xs text-slate-400">
          Repository Analysis
        </span>
      </div>

      {/* Repository and changes */}
      <Section title="Select Repository & Changes">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-xs text-slate-400">
              Active Repository
            </label>
            <div className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-3 text-sm">
              <span className="mr-2 text-violet-400">◈</span>
              {selectedRepository.name}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs text-slate-400">
              Detected Changes
            </label>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-emerald-500/10 px-3 py-3 text-xs text-emerald-400">
                + {added.length} Added
              </span>
              <span className="rounded-lg bg-amber-500/10 px-3 py-3 text-xs text-amber-400">
                ~ {modified.length} Modified
              </span>
              <span className="rounded-lg bg-red-500/10 px-3 py-3 text-xs text-red-400">
                − {deleted.length} Deleted
              </span>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs text-slate-400">
              Repository Files
            </label>
            <div className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-3 text-sm text-slate-200">
              {analysisResult.totalFiles || analysisResult.files?.length || 0} files analyzed
            </div>
          </div>
        </div>

        <button
          onClick={handleAnalyzeImpact}
          disabled={loading || changedFiles.length === 0}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
        >
          {loading ? "Analyzing Impact..." : "⚡ Analyze Impact"}
        </button>

        {error && (
          <p className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
            {error}
          </p>
        )}
      </Section>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Changed Files"
          value={impactResult ? analyzedChangedFiles.length : changedFiles.length}
          icon="▣"
          color="bg-violet-500/15 text-violet-400"
          description="Files modified in repository"
        />
        <StatCard
          title="Total Affected"
          value={impactResult ? totalAffected : "—"}
          icon="◈"
          color="bg-emerald-500/15 text-emerald-400"
          description="Files impacted by changes"
        />
        <StatCard
          title="Direct Impact"
          value={impactResult ? directImpact.length : "—"}
          icon="◎"
          color="bg-blue-500/15 text-blue-400"
          description="Direct dependencies affected"
        />
        <StatCard
          title="Indirect Impact"
          value={impactResult ? indirectImpact.length : "—"}
          icon="⌁"
          color="bg-orange-500/15 text-orange-400"
          description="Further affected dependencies"
        />
      </div>

      {!impactResult ? (
        <Section title="Impact Analysis">
          <div className="flex min-h-64 flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-3xl text-violet-400">
              ⌘
            </div>
            <h3 className="mt-4 text-base font-semibold">
              Ready to analyze changes
            </h3>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              Run the impact analysis to explore affected files, dependency
              relationships and impact distribution.
            </p>
          </div>
        </Section>
      ) : (
        <>
          {/* Overview */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Impact Overview">
              <div className="space-y-5">
                <div className="flex h-4 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="bg-blue-500 transition-all"
                    style={{ width: `${directPercentage}%` }}
                  />
                  <div
                    className="bg-orange-500 transition-all"
                    style={{ width: `${indirectPercentage}%` }}
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="h-3 w-3 rounded-full bg-blue-500" />
                      Direct Impact
                    </span>
                    <span className="text-sm font-semibold">
                      {directImpact.length} ({directPercentage.toFixed(1)}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="h-3 w-3 rounded-full bg-orange-500" />
                      Indirect Impact
                    </span>
                    <span className="text-sm font-semibold">
                      {indirectImpact.length} ({indirectPercentage.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-4">
                  <p className="text-xs text-slate-500">Total affected files</p>
                  <p className="mt-1 text-3xl font-bold text-emerald-400">
                    {totalAffected}
                  </p>
                </div>
              </div>
            </Section>

            <Section title="Dependency Impact Flow">
              <div className="flex flex-col items-center gap-3 py-3">
                <div className="w-full rounded-lg border border-violet-500/30 bg-violet-500/10 p-4 text-center">
                  <p className="text-xs text-violet-300">SOURCE CHANGES</p>
                  <p className="mt-1 text-2xl font-bold">
                    {analyzedChangedFiles.length}
                  </p>
                  <p className="text-xs text-slate-400">Changed files</p>
                </div>

                <div className="text-xl text-slate-500">↓</div>

                <div className="grid w-full grid-cols-2 gap-3">
                  <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4 text-center">
                    <p className="text-xs text-blue-300">DIRECT</p>
                    <p className="mt-1 text-2xl font-bold">{directImpact.length}</p>
                    <p className="text-xs text-slate-400">Affected files</p>
                  </div>
                  <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-4 text-center">
                    <p className="text-xs text-orange-300">INDIRECT</p>
                    <p className="mt-1 text-2xl font-bold">{indirectImpact.length}</p>
                    <p className="text-xs text-slate-400">Affected files</p>
                  </div>
                </div>

                <p className="text-center text-xs text-slate-500">
                  Impact classification from dependency analysis
                </p>
              </div>
            </Section>
          </div>

          {/* Dependency Impact Graph */}
<Section title="Dependency Impact Graph">
  <div className="min-w-0">
    <DependencyGraph
      nodes={impactGraphNodes}
      edges={impactGraphEdges}
      files={analysisResult?.files || []}
      impactMode
    />
  </div>
</Section>

          {/* Affected files and details */}
          <div className="grid gap-4 xl:grid-cols-2">
            <Section
              title={`Affected Files (${totalAffected})`}
              action={
                <span className="text-xs text-slate-500">
                  {affectedFiles.length} shown
                </span>
              }
            >
              <div className="space-y-3">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search affected files..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
                />

                <div className="flex flex-wrap gap-2">
                  {["all", "direct", "indirect"].map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setActiveFilter(filter)}
                      className={`rounded-lg px-3 py-2 text-xs font-medium capitalize transition ${
                        activeFilter === filter
                          ? "bg-violet-600 text-white"
                          : "border border-slate-700 text-slate-400 hover:bg-slate-800"
                      }`}
                    >
                      {filter === "all"
                        ? `All (${totalAffected})`
                        : filter === "direct"
                          ? `Direct (${directImpact.length})`
                          : `Indirect (${indirectImpact.length})`}
                    </button>
                  ))}
                </div>

                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {affectedFiles.length ? (
                    affectedFiles.map((file) => (
                      <div
                        key={`${file.type}-${file.path}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              file.type === "direct"
                                ? "bg-blue-400"
                                : "bg-orange-400"
                            }`}
                          />
                          <span className="truncate text-xs text-slate-300">
                            {file.path}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2 py-1 text-xs ${
                            file.type === "direct"
                              ? "bg-blue-500/10 text-blue-400"
                              : "bg-orange-500/10 text-orange-400"
                          }`}
                        >
                          {file.type}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="py-8 text-center text-xs text-slate-500">
                      No matching files found.
                    </p>
                  )}
                </div>
              </div>
            </Section>

            <Section title="Impact Details">
              <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
                {["summary", "changed", "direct", "indirect"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-lg px-3 py-2 text-xs capitalize transition ${
                      activeTab === tab
                        ? "bg-violet-600/20 text-violet-300"
                        : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {tab === "changed"
                      ? "Changed Files"
                      : tab === "direct"
                        ? "Direct Impact"
                        : tab === "indirect"
                          ? "Indirect Impact"
                          : "Summary"}
                  </button>
                ))}
              </div>

              <div className="pt-4">
                {activeTab === "summary" && (
                  <>
                    <div className="rounded-lg border border-violet-500/20 bg-violet-500/10 p-4">
                      <p className="text-sm font-semibold text-violet-300">
                        Impact Summary
                      </p>
                      <p className="mt-2 text-xs leading-6 text-slate-300">
                        {analyzedChangedFiles.length} changed files have
                        resulted in {totalAffected} affected files, including
                        {` ${directImpact.length} direct and ${indirectImpact.length} indirect impacts.`}
                      </p>
                    </div>

                    <h3 className="mb-4 mt-5 text-sm font-semibold">
                      Impact Distribution
                    </h3>

                    {[
                      {
                        name: "Direct Impact",
                        value: directImpact.length,
                        color: "bg-blue-500",
                      },
                      {
                        name: "Indirect Impact",
                        value: indirectImpact.length,
                        color: "bg-orange-500",
                      },
                    ].map((item) => (
                      <div key={item.name} className="mb-4">
                        <div className="mb-2 flex justify-between text-xs">
                          <span className="text-slate-400">{item.name}</span>
                          <span>{item.value}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{
                              width: `${
                                totalAffected
                                  ? (item.value / totalAffected) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {activeTab === "changed" && (
                  <div className="max-h-80 space-y-2 overflow-y-auto">
                    {analyzedChangedFiles.map((file) => (
                      <div
                        key={file}
                        className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300"
                      >
                        {file}
                      </div>
                    ))}
                  </div>
                )}

                {(activeTab === "direct" || activeTab === "indirect") && (
                  <div className="max-h-80 space-y-2 overflow-y-auto">
                    {(activeTab === "direct"
                      ? directImpact
                      : indirectImpact
                    ).map((file) => (
                      <div
                        key={file}
                        className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300"
                      >
                        {file}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

export default ChangeImpactAnalyzer;
