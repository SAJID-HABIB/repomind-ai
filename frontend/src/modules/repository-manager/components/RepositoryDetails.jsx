
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import useRepositories from "../hooks/useRepositories";

import FileAnalysisResults from "../../analyzer/components/FileAnalysisResults";
import DependencyGraph from "../../analyzer/components/DependencyGraph";

function RepositoryDetails() {
  const { repositoryId } = useParams();
  const navigate = useNavigate();

  const { repositories } = useRepositories();

  // Find the selected repository
  const repository = repositories.find(
    (item) => item.id === repositoryId
  );

  // State for file search and pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedFile, setExpandedFile] = useState(null);

  // Handle repository not found
  if (!repository) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate("/repositories")}
          className="mb-5 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white hover:bg-slate-700"
        >
          ← Back to Repositories
        </button>

        <h1 className="text-xl font-bold text-white">
          Repository Not Found
        </h1>

        <p className="mt-2 text-slate-400">
          The requested repository does not exist.
        </p>
      </div>
    );
  }

  // Get saved analysis data
  const analysisResult = repository.analysisResult;

  const files = analysisResult?.files || [];

  const dependencyGraph = analysisResult?.dependencyGraph;

  // Search files by name or path
  const filteredFiles = files.filter((file) =>
    file.file?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination
  const filesPerPage = 5;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredFiles.length / filesPerPage)
  );

  const startIndex = (currentPage - 1) * filesPerPage;

  const currentFiles = filteredFiles.slice(
    startIndex,
    startIndex + filesPerPage
  );

  // Repository statistics
  const totalFunctions = files.reduce(
    (total, file) => total + (file.functions?.length || 0),
    0
  );

  const totalClasses = files.reduce(
    (total, file) => total + (file.classes?.length || 0),
    0
  );

  const totalLanguages = Object.keys(
    analysisResult?.languageCounts || {}
  ).length;

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Back Button */}
      <button
        onClick={() => navigate("/repositories")}
        className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-white transition hover:bg-slate-700"
      >
        ← Back to Repositories
      </button>

      {/* Repository Header */}
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

          <div>
            <h1 className="break-all text-2xl font-bold text-white">
              {repository.name}
            </h1>

            <p className="mt-2 break-all text-sm text-slate-400">
              {repository.identifier}
            </p>
          </div>

          <span className="w-fit rounded-full bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400">
            {repository.status}
          </span>

        </div>

        <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-700 pt-4 text-sm text-slate-400">

          <p>
            Source:{" "}
            <span className="font-medium text-white">
              {repository.source}
            </span>
          </p>

          <p>
            Last Analyzed:{" "}
            <span className="text-white">
              {repository.lastAnalyzed || "Not available"}
            </span>
          </p>

        </div>
      </div>

      {/* Repository Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Total Files</p>
          <h2 className="mt-2 text-3xl font-bold text-cyan-400">
            {files.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Functions</p>
          <h2 className="mt-2 text-3xl font-bold text-purple-400">
            {totalFunctions}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Classes</p>
          <h2 className="mt-2 text-3xl font-bold text-pink-400">
            {totalClasses}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Languages</p>
          <h2 className="mt-2 text-3xl font-bold text-emerald-400">
            {totalLanguages}
          </h2>
        </div>

      </div>

      {/* File Analysis */}
      {analysisResult ? (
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
      ) : (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="font-semibold text-white">
            No Analysis Available
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            This repository has not been analyzed yet.
          </p>
        </div>
      )}

      {/* Dependency Graph */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            Repository Dependency Graph
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Visualize relationships between repository files.
          </p>
        </div>

        {dependencyGraph?.nodes?.length > 0 ? (
          <DependencyGraph
            nodes={dependencyGraph.nodes}
            edges={dependencyGraph.edges || []}
            files={files}
          />
        ) : (
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h3 className="font-semibold text-white">
              No Dependency Graph Available
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              No file dependencies were found for this repository.
            </p>
          </div>
        )}
      </section>

    </div>
  );
}

export default RepositoryDetails;
