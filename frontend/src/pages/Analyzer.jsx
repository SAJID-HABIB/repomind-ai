import { useState } from "react";
import SnapshotDetails from "../modules/repository-snapshot/components/SnapshotDetails";
import ChangeSummary from "../modules/change-detection/components/ChangeSummary";
import ChangedFilesList from "../modules/change-detection/components/ChangedFilesList";
import useProjectFiles from "../modules/analyzer/hooks/useProjectFiles";
import useProjectAnalysis from "../modules/analyzer/hooks/useProjectAnalysis";
import AnalyzeLocalFolder from "../modules/analyzer/components/AnalyzeLocalFolder";
import AnalyzeGitHubRepository from "../modules/analyzer/components/AnalyzeGitHubRepository";
import FileAnalysisResults from "../modules/analyzer/components/FileAnalysisResults";
import { useRepositoryContext } from "../modules/repository-manager/context/useRepositoryContext";

function Analyzer() {
  const {
    repositories,
    addRepository,
    updateRepository,
    selectedRepository,
    selectRepository,
  } = useRepositoryContext();
  const { selectedFiles, selectedFolderName, handleFolderChange } =
    useProjectFiles();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFile, setExpandedFile] = useState(null);

  const {
    isLocalScanning,
    isGitHubScanning,
    localScanError,
    githubScanError,
    handleScanProject: scanLocalProject,
    handleScanGitHubRepository: scanGitHubRepository,
  } = useProjectAnalysis({
    selectedFiles,
    selectedFolderName,
    setCurrentPage,
    setExpandedFile,
  });

  const saveRepository = (repositoryData, scanOutput) => {
    const { analysisResult, sourceFiles } = scanOutput;

const optimizedAnalysisResult = { ...analysisResult };
delete optimizedAnalysisResult.sourceFiles;

    const existingRepository = repositories.find(
      (repository) =>
        repository.source === repositoryData.source &&
        repository.identifier === repositoryData.identifier,
    );

    const repository = existingRepository || addRepository(repositoryData);

    updateRepository(repository.id, {
      status: "analyzed",
      totalFiles: analysisResult.files?.length || 0,
      lastAnalyzed: new Date().toLocaleString(),
      analysisResult: optimizedAnalysisResult,
      sourceFiles,
    });

    selectRepository(repository.id);

    return repository;
  };

  const handleScanProject = async () => {
    const identifier = selectedFolderName || "Local Repository";
    if (
      repositories.some(
        (repository) =>
          repository.source === "local" && repository.identifier === identifier,
      )
    ) {
      alert(
        "This local repository has already been added. Select it from Repository Manager to use its saved analysis.",
      );
      return;
    }

    const scanOutput = await scanLocalProject();
    if (!scanOutput) return;

    saveRepository(
      {
        name: identifier,
        source: "local",
        identifier,
      },
      scanOutput,
    );
  };

  const handleScanGitHubRepository = async (repositoryUrl) => {
    const normalizedUrl = repositoryUrl
      .trim()
      .replace(/\.git$/, "")
      .replace(/\/$/, "");
    if (
      repositories.some(
        (repository) =>
          repository.source === "github" &&
          repository.identifier === normalizedUrl,
      )
    ) {
      alert(
        "This GitHub repository has already been added. Select it from Repository Manager to use its saved analysis.",
      );
      return;
    }

    const scanOutput = await scanGitHubRepository(repositoryUrl);
    if (!scanOutput) return;

    const repositoryName = normalizedUrl.split("/").filter(Boolean).pop();
    saveRepository(
      {
        name: repositoryName,
        source: "github",
        identifier: normalizedUrl,
      },
      scanOutput,
    );
  };

  const analysisResult = selectedRepository?.analysisResult || null;
  const repositoryChanges = analysisResult?.changes;
  const repositorySnapshot = analysisResult?.snapshot;

  const files = analysisResult?.files || [];
  const filteredFiles = files.filter((file) =>
    (file.file || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const filesPerPage = 5;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredFiles.length / filesPerPage),
  );
  const startIndex = (currentPage - 1) * filesPerPage;
  const currentFiles = filteredFiles.slice(
    startIndex,
    startIndex + filesPerPage,
  );
  const circularDependencies = analysisResult?.circularDependencies || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Repository Analyzer</h1>
        <p className="mt-2 text-sm text-slate-400">
          Scan a local or GitHub repository. New scans are saved to Repository
          Manager; select a repository there to make it active across modules.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AnalyzeLocalFolder
          selectedFiles={selectedFiles}
          selectedFolderName={selectedFolderName}
          handleFolderChange={handleFolderChange}
          handleScanProject={handleScanProject}
          isScanning={isLocalScanning}
          scanError={localScanError}
        />
        <AnalyzeGitHubRepository
          handleScanGitHubRepository={handleScanGitHubRepository}
          isScanning={isGitHubScanning}
          scanError={githubScanError}
        />
      </div>

      {selectedRepository ? (
        <>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-sm text-slate-400">
              Showing saved analysis for active repository
            </p>
            <h2 className="mt-1 break-all text-lg font-semibold text-white">
              {selectedRepository.name}
            </h2>
          </div>

          {analysisResult ? (
            <>
              <FileAnalysisResults
                analysisResult={analysisResult}
                files={filteredFiles}
                currentFiles={currentFiles}
                currentPage={currentPage}
                totalPages={totalPages}
                expandedFile={expandedFile}
                setExpandedFile={setExpandedFile}
                setCurrentPage={setCurrentPage}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
              />
              {/* Change Detection */}
              {repositoryChanges && (
                <div className="space-y-5">
                  <ChangeSummary summary={repositoryChanges.summary} />

                  <ChangedFilesList changes={repositoryChanges.changes} />
                </div>
              )}

              {/* Repository Snapshot */}
              {repositorySnapshot && (
                <SnapshotDetails snapshot={repositorySnapshot} />
              )}

              {/* First Snapshot */}
              {repositoryChanges === null && (
                <section className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5">
                  <h2 className="font-semibold text-white">
                    Repository Baseline Created
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    This is the first snapshot. No previous snapshot exists to
                    compare changes against. Scan again after making repository
                    changes to detect them.
                  </p>
                </section>
              )}
              <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-white">
                      Circular Dependencies
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Cross-file circular import analysis
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${circularDependencies.length ? "bg-red-500/10 text-red-400" : "bg-emerald-500/10 text-emerald-400"}`}
                  >
                    {circularDependencies.length}{" "}
                    {circularDependencies.length === 1 ? "Cycle" : "Cycles"}{" "}
                    Found
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  {circularDependencies.length ? (
                    circularDependencies.map((cycle, index) => (
                      <div
                        key={`${cycle.join("-")}-${index}`}
                        className="rounded-lg border border-red-500/20 bg-red-500/5 p-4"
                      >
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-400">
                          Cycle {index + 1}
                        </p>
                        <p className="break-all text-sm text-slate-200">
                          {cycle.join(" → ")}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-emerald-400">
                      No circular dependencies found in this repository.
                    </p>
                  )}
                </div>
              </section>
            </>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="font-semibold text-white">
                No Analysis Available
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                This repository does not have saved analyzer results yet. Scan
                it again from above.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="font-semibold text-white">No Active Repository</h2>
          <p className="mt-2 text-sm text-slate-400">
            Your scan results are saved, but selection is manual. Open
            Repository Manager and select a repository to display its saved
            analysis here.
          </p>
        </div>
      )}
    </div>
  );
}

export default Analyzer;
