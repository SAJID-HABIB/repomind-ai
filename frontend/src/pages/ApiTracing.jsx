import { useRepositoryContext } from "../modules/repository-manager/context/useRepositoryContext.js";
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  Server,
  Database,
} from "lucide-react";
import { Fragment, useState } from "react";
import { analyzeApiFlow } from "../modules/api-flow/api/apiFlow.api.js";

function ApiTracing({ sourceFiles = [] }) {
  const { selectedRepository, updateRepository } = useRepositoryContext();

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const analysisResult = selectedRepository?.apiFlowResult || null;
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [expandedRequest, setExpandedRequest] = useState(null);

  const handleAnalyzeApiFlow = async () => {
    if (!selectedRepository) {
      setAnalysisError("Please select a repository first.");
      return;
    }

    if (sourceFiles.length === 0) {
      setAnalysisError(
        "Select a repository from Repository Manager. If it was added before source contents were saved, scan it again from Analyzer.",
      );
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError("");

    try {
      const result = await analyzeApiFlow(sourceFiles);

      updateRepository(selectedRepository.id, {
        apiFlowResult: result.data,
      });
    } catch (error) {
      setAnalysisError(error.message || "API Flow analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const unmatchedRequests =
    analysisResult?.executionFlows?.filter((flow) => !flow.matched) || [];
  const apiRequests = analysisResult?.executionFlows || [];
  const filteredRequests = apiRequests.filter((flow) => {
    const request = flow.frontendRequest;

    const matchesSearch =
      (request.url || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (request.sourceFile || "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

    const matchesMethod =
      methodFilter === "ALL" || request.method === methodFilter;

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "MATCHED" && flow.matched) ||
      (statusFilter === "UNMATCHED" && !flow.matched);

    return matchesSearch && matchesMethod && matchesStatus;
  });

  // API Requests Pagination Logic
  const requestsPerPage = 5;

  const totalPages = Math.ceil(filteredRequests.length / requestsPerPage);

  const startIndex = (currentPage - 1) * requestsPerPage;

  const currentRequests = filteredRequests.slice(
    startIndex,
    startIndex + requestsPerPage,
  );

  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, "...", totalPages];
    }

    if (currentPage >= totalPages - 2) {
      return [1, "...", totalPages - 2, totalPages - 1, totalPages];
    }

    return [
      1,
      "...",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "...",
      totalPages,
    ];
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">API Tracing</h1>

        <p className="mt-2 text-sm text-slate-400">
          Monitor and understand API request flows across your codebase.
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Analyze API Flow
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Analyze frontend requests and their backend execution flow.
            </p>
          </div>

          <button
            onClick={handleAnalyzeApiFlow}
            disabled={isAnalyzing}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAnalyzing ? "Analyzing..." : "Analyze API Flow"}
          </button>
        </div>

        {analysisResult && (
          <>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {/* Total Requests */}
              <div className="group relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/15 to-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-blue-400/50">
                <div className="absolute -right-6 -top-6 opacity-10">
                  <Activity size={120} />
                </div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Total Requests
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-white">
                      {analysisResult.totalRequests || 0}
                    </h3>

                    <p className="mt-2 text-xs text-blue-400">
                      Frontend API calls
                    </p>
                  </div>

                  <div className="rounded-xl bg-blue-500/20 p-3 text-blue-400">
                    <Activity size={25} />
                  </div>
                </div>

                <svg
                  className="absolute bottom-0 left-0 h-16 w-full opacity-30"
                  viewBox="0 0 400 80"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0 50 C80 10 120 90 200 45 S320 10 400 50 V80 H0Z"
                    fill="currentColor"
                    className="text-blue-500"
                  />
                </svg>
              </div>

              {/* Matched Requests */}
              <div className="group relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/15 to-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-emerald-400/50">
                <div className="absolute -right-6 -top-6 opacity-10">
                  <CheckCircle2 size={120} />
                </div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Matched Requests
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-white">
                      {analysisResult.totalMatched || 0}
                    </h3>

                    <p className="mt-2 text-xs text-emerald-400">
                      Backend routes found
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-500/20 p-3 text-emerald-400">
                    <CheckCircle2 size={25} />
                  </div>
                </div>

                <svg
                  className="absolute bottom-0 left-0 h-16 w-full opacity-30"
                  viewBox="0 0 400 80"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0 50 C80 10 120 90 200 45 S320 10 400 50 V80 H0Z"
                    fill="currentColor"
                    className="text-emerald-500"
                  />
                </svg>
              </div>

              {/* Unmatched Requests */}
              <div className="group relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-500/15 to-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-red-400/50">
                <div className="absolute -right-6 -top-6 opacity-10">
                  <AlertCircle size={120} />
                </div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Unmatched Requests
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-white">
                      {unmatchedRequests.length}
                    </h3>

                    <p className="mt-2 text-xs text-red-400">
                      Routes not found
                    </p>
                  </div>

                  <div className="rounded-xl bg-red-500/20 p-3 text-red-400">
                    <AlertCircle size={25} />
                  </div>
                </div>

                <svg
                  className="absolute bottom-0 left-0 h-16 w-full opacity-30"
                  viewBox="0 0 400 80"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0 50 C80 10 120 90 200 45 S320 10 400 50 V80 H0Z"
                    fill="currentColor"
                    className="text-red-500"
                  />
                </svg>
              </div>

              {/* Backend Routes */}
              <div className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/15 to-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-purple-400/50">
                <div className="absolute -right-6 -top-6 opacity-10">
                  <Server size={120} />
                </div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Backend Routes
                    </p>

                    <h3 className="mt-3 text-3xl font-bold text-white">
                      {analysisResult.totalRoutes || 0}
                    </h3>

                    <p className="mt-2 text-xs text-purple-400">
                      Detected endpoints
                    </p>
                  </div>

                  <div className="rounded-xl bg-purple-500/20 p-3 text-purple-400">
                    <Server size={25} />
                  </div>
                </div>

                <svg
                  className="absolute bottom-0 left-0 h-16 w-full opacity-30"
                  viewBox="0 0 400 80"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0 50 C80 10 120 90 200 45 S320 10 400 50 V80 H0Z"
                    fill="currentColor"
                    className="text-purple-500"
                  />
                </svg>
              </div>
            </div>

            {/* API Requests Overview */}
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
              <div className="border-b border-slate-800 p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-white">
                      API Requests Overview
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Explore frontend API requests and their backend status.
                    </p>
                  </div>

                  <span className="w-fit rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
                    {filteredRequests.length} Requests
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Search endpoint or source file..."
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 md:col-span-1"
                  />

                  <select
                    value={methodFilter}
                    onChange={(event) => setMethodFilter(event.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-blue-500"
                  >
                    <option value="ALL">All Methods</option>
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-300 outline-none focus:border-blue-500"
                  >
                    <option value="ALL">All Status</option>
                    <option value="MATCHED">Matched</option>
                    <option value="UNMATCHED">Unmatched</option>
                  </select>
                </div>
              </div>

              <div className="w-full min-w-0 overflow-x-hidden rounded-lg">
                <table className="w-full text-left text-sm">
                  <thead className="hidden bg-slate-800/70 text-left text-xs uppercase tracking-wider md:table-header-group">
                    <tr>
                      {/* Method */}
                      <th className="px-5 py-4 font-bold text-blue-400">
                        Method
                      </th>

                      {/* Endpoint */}
                      <th className="px-5 py-4 font-bold text-purple-400">
                        Endpoint
                      </th>

                      {/* Source File */}
                      <th className="px-5 py-4 font-bold text-cyan-400">
                        Source File
                      </th>

                      {/* Status */}
                      <th className="px-5 py-4 font-bold text-emerald-400">
                        Status
                      </th>

                      {/* Action */}
                      <th className="px-5 py-4 text-right font-bold text-amber-400">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="block divide-y divide-slate-800/80 border-t border-slate-800 md:table-row-group">
                    {filteredRequests.length > 0 ? (
                      currentRequests.map((flow, index) => (
                        <Fragment key={index}>
                          <tr className="block border-b border-slate-800 p-3 transition duration-200 hover:bg-slate-800/60 md:table-row md:border-0 md:p-0">
                            <td className="block px-2 py-3 md:table-cell md:whitespace-nowrap md:px-5 md:py-4">
                              {/* Mobile Label */}
                              <p className="mb-2 text-xs font-semibold uppercase text-blue-400 md:hidden">
                                Method
                              </p>

                              <span
                                className={`inline-flex min-w-20 items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-bold tracking-wide ${
                                  flow.frontendRequest.method === "GET"
                                    ? "bg-blue-500/10 text-blue-400"
                                    : flow.frontendRequest.method === "POST"
                                      ? "bg-emerald-500/10 text-emerald-400"
                                      : flow.frontendRequest.method === "DELETE"
                                        ? "bg-red-500/10 text-red-400"
                                        : "bg-purple-500/10 text-purple-400"
                                }`}
                              >
                                {flow.frontendRequest.method}
                              </span>
                            </td>

                            <td className="block px-2 py-3 font-medium text-white md:table-cell md:min-w-48 md:px-5 md:py-4">
                              {/* Mobile Label */}
                              <p className="mb-2 text-xs font-semibold uppercase text-purple-400 md:hidden">
                                Endpoint
                              </p>

                              <p className="break-all text-sm leading-relaxed">
                                {flow.frontendRequest.url}
                              </p>
                            </td>

                            <td className="block px-2 py-3 text-slate-400 md:table-cell md:min-w-48 md:px-5 md:py-4">
                              {/* Mobile Label */}
                              <p className="mb-2 text-xs font-semibold uppercase text-cyan-400 md:hidden">
                                Source File
                              </p>

                              <p className="break-all text-sm leading-relaxed">
                                {flow.frontendRequest.sourceFile || "Unknown"}
                              </p>
                            </td>

                            <td className="block px-2 py-3 md:table-cell md:whitespace-nowrap md:px-5 md:py-4">
                              <p className="mb-2 text-xs font-semibold uppercase text-emerald-400 md:hidden">
                                Status
                              </p>

                              {flow.matched ? (
                                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                                  ● Matched
                                </span>
                              ) : (
                                <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-medium text-red-400">
                                  ● Unmatched
                                </span>
                              )}
                            </td>

                            {/* Details Button */}
                            <td className="block px-2 py-3 text-left md:table-cell md:px-5 md:py-4 md:text-right">
                              <p className="mb-2 text-xs font-semibold uppercase text-amber-400 md:hidden">
                                Action
                              </p>

                              <button
                                onClick={() => {
                                  console.log(
                                    "Database Calls:",
                                    flow.executionFlow?.map((execution) =>
                                      execution.services?.map((service) => ({
                                        serviceName: service.method,
                                        databaseCalls: service.databaseCalls,
                                      })),
                                    ),
                                  );
                                  setExpandedRequest(
                                    expandedRequest === index ? null : index,
                                  );
                                }}
                                className="min-w-[110px] whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:text-blue-400"
                              >
                                {expandedRequest === index
                                  ? "Hide Details"
                                  : "View Details"}
                              </button>
                            </td>
                          </tr>
                          {expandedRequest === index && (
                            <tr className="block w-full md:table-row">
                              <td
                                colSpan="5"
                                className="block w-full px-2 py-3 md:table-cell md:px-5 md:py-5"
                              >
                                <div className="min-w-0 rounded-xl border border-slate-700 bg-slate-800/50 p-3 sm:p-5">
                                  {/* Details Header */}
                                  <div className="flex flex-col gap-3 border-b border-slate-700 pb-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <Activity
                                          size={20}
                                          className="shrink-0 text-blue-400"
                                        />

                                        <h3 className="text-base font-bold text-white sm:text-lg">
                                          API Execution Details
                                        </h3>
                                      </div>

                                      <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                                        Complete request information and
                                        execution overview.
                                      </p>
                                    </div>

                                    {flow.matched ? (
                                      <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400">
                                        <CheckCircle2 size={14} />
                                        Backend Route Matched
                                      </span>
                                    ) : (
                                      <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400">
                                        <AlertCircle size={14} />
                                        Route Not Matched
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {/* HTTP Method */}
                                    <div className="group min-w-0 rounded-xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-slate-900 p-4 transition duration-300 hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 sm:p-5">
                                      <div className="flex items-center justify-between gap-3">
                                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                                          HTTP Method
                                        </p>

                                        <Activity
                                          size={18}
                                          className="shrink-0 text-blue-400"
                                        />
                                      </div>

                                      <p className="mt-3 break-words text-xl font-bold text-blue-400 sm:text-2xl">
                                        {flow.frontendRequest.method}
                                      </p>

                                      <p className="mt-1 text-xs text-slate-500">
                                        Request operation type
                                      </p>
                                    </div>

                                    {/* API Endpoint */}
                                    <div className="group min-w-0 rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-slate-900 p-4 transition duration-300 hover:border-purple-500/40 hover:shadow-lg hover:shadow-purple-500/5 sm:p-5">
                                      <div className="flex items-center justify-between gap-3">
                                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                                          API Endpoint
                                        </p>

                                        <Server
                                          size={18}
                                          className="shrink-0 text-purple-400"
                                        />
                                      </div>

                                      <p className="mt-3 break-all text-sm font-semibold leading-relaxed text-purple-300">
                                        {flow.frontendRequest.url}
                                      </p>

                                      <p className="mt-2 text-xs text-slate-500">
                                        Requested API URL
                                      </p>
                                    </div>

                                    {/* Frontend Source */}
                                    <div className="group min-w-0 rounded-xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-slate-900 p-4 transition duration-300 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/5 sm:p-5">
                                      <div className="flex items-center justify-between gap-3">
                                        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                                          Frontend Source
                                        </p>

                                        <Activity
                                          size={18}
                                          className="shrink-0 text-emerald-400"
                                        />
                                      </div>

                                      <p className="mt-3 break-all text-sm font-semibold leading-relaxed text-emerald-300">
                                        {flow.frontendRequest.sourceFile ||
                                          "Unknown"}
                                      </p>

                                      <p className="mt-2 text-xs text-slate-500">
                                        Origin of API request
                                      </p>
                                    </div>
                                  </div>
                                  {/* Backend Execution Flow Heading */}
                                  <div className="mt-8 border-t border-slate-700 pt-6">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <Activity
                                        size={18}
                                        className="text-blue-400"
                                      />

                                      <h4 className="text-base font-bold text-white">
                                        Backend Execution Flow
                                      </h4>
                                    </div>

                                    <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                                      Visual representation of the API request
                                      execution.
                                    </p>
                                  </div>
                                  {/* Execution Flow Visualizaftion */}
                                  <div className="mt-6 w-full min-w-0 rounded-xl border border-slate-700/80 bg-slate-900/60 p-2 sm:p-6">
                                    {/* Flow Header */}
                                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                      <div>
                                        <p className="text-sm font-semibold text-white">
                                          Request Lifecycle
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                          Step-by-step request processing
                                        </p>
                                      </div>

                                      <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
                                        Execution Pipeline
                                      </span>
                                    </div>
                                    {/* Execution Stages */}
                                    <div className="relative grid w-full min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
                                      {/* Frontend Request */}
                                      <div className="relative w-full min-w-0 rounded-xl border border-blue-500/20 bg-slate-800/70 p-3 transition duration-300 hover:border-blue-500/40 sm:p-5">
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                                            <Activity size={20} />
                                          </div>

                                          <div className="flex min-w-0 flex-1 items-start gap-3">
                                            <div className="min-w-0 flex-1">
                                              <p className="text-xs font-medium text-blue-400">
                                                STEP 01
                                              </p>

                                              <h5 className="break-words text-sm font-semibold leading-snug text-white sm:text-base">
                                                Frontend Request
                                              </h5>

                                              <span
                                                className={`mt-2 inline-flex w-fit max-w-full items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
                                                  flow.frontendRequest
                                                    ? "bg-green-500/10 text-green-400"
                                                    : "bg-red-500/10 text-red-400"
                                                }`}
                                              >
                                                {flow.frontendRequest
                                                  ? "✓ Detected"
                                                  : "✕ Not Found"}
                                              </span>
                                            </div>

                                            <CheckCircle2
                                              size={18}
                                              className="mt-1 shrink-0 text-emerald-400"
                                            />
                                          </div>
                                        </div>

                                        <div className="mt-4 space-y-2 border-t border-slate-700 pt-4">
                                          <div>
                                            <p className="text-xs text-slate-500">
                                              HTTP Method
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-blue-400">
                                              {flow.frontendRequest.method}
                                            </p>
                                          </div>

                                          <div>
                                            <p className="text-xs text-slate-500">
                                              Request URL
                                            </p>
                                            <p className="mt-1 break-all text-sm text-slate-300">
                                              {flow.frontendRequest.url}
                                            </p>
                                          </div>
                                        </div>
                                        <p className="mt-2 text-xs text-slate-500">
                                          Line Number
                                        </p>

                                        <p className="mt-1 text-xs text-slate-300">
                                          {flow.frontendRequest.line ?? "N/A"}
                                        </p>
                                      </div>

                                      {/* Backend Route */}
                                      <div className="relative w-full min-w-0 rounded-xl border border-emerald-500/20 bg-slate-800/70 p-3 transition duration-300 hover:border-emerald-500/40 sm:p-5">
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                                            <Server size={20} />
                                          </div>

                                          <div className="min-w-0">
                                            <p className="text-xs font-medium text-emerald-400">
                                              STEP 02
                                            </p>
                                            <h5 className="font-semibold text-white">
                                              Backend Route
                                            </h5>
                                          </div>

                                          {flow.matched ? (
                                            <CheckCircle2
                                              size={18}
                                              className="ml-auto shrink-0 text-emerald-400"
                                            />
                                          ) : (
                                            <AlertCircle
                                              size={18}
                                              className="ml-auto shrink-0 text-red-400"
                                            />
                                          )}
                                        </div>

                                        <div className="mt-4 space-y-3 border-t border-slate-700 pt-4">
                                          {flow.executionFlow?.map(
                                            (execution, index) => (
                                              <div key={index}>
                                                <p className="text-xs text-slate-500">
                                                  Backend Endpoint
                                                </p>

                                                <p className="mt-1 break-all text-sm font-semibold text-emerald-400">
                                                  {execution.route?.method}{" "}
                                                  {execution.route?.path}
                                                </p>

                                                <p className="mt-2 text-xs text-slate-500">
                                                  Route Source
                                                </p>

                                                <p className="mt-1 min-w-0 break-words text-xs leading-relaxed text-slate-300">
                                                  {execution.route?.sourceFile}
                                                </p>
                                                <p className="mt-2 text-xs text-slate-500">
                                                  Line Number
                                                </p>

                                                <p className="mt-1 text-xs text-slate-300">
                                                  {execution.route?.line ??
                                                    "N/A"}
                                                </p>
                                                <p className="mt-2 text-xs text-slate-500">
                                                  Route Details (Debug)
                                                </p>

                                                <pre className="mt-1 overflow-x-auto text-xs text-slate-300">
                                                  {JSON.stringify(
                                                    execution.route,
                                                    null,
                                                    2,
                                                  )}
                                                </pre>
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      </div>
                                      {/* Middleware Stage */}
                                      <div className="relative w-full min-w-0 rounded-xl border border-amber-500/20 bg-slate-800/70 p-3 transition duration-300 hover:border-amber-500/40 sm:p-5">
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                                            <Activity size={20} />
                                          </div>

                                          <div className="min-w-0">
                                            <p className="text-xs font-medium text-amber-400">
                                              STEP 03
                                            </p>

                                            <h5 className="font-semibold text-white">
                                              Middleware
                                            </h5>
                                          </div>
                                        </div>

                                        <div className="mt-4 space-y-3 border-t border-slate-700 pt-4">
                                          {flow.executionFlow?.map(
                                            (execution, index) => (
                                              <div key={index}>
                                                <p className="text-xs text-slate-500">
                                                  Route {index + 1} Middleware
                                                </p>

                                                {execution.middlewares?.length >
                                                0 ? (
                                                  <div className="mt-2 flex flex-wrap gap-2">
                                                    {execution.middlewares.map(
                                                      (
                                                        middleware,
                                                        middlewareIndex,
                                                      ) => (
                                                        <span
                                                          key={middlewareIndex}
                                                          className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-400"
                                                        >
                                                          {typeof middleware ===
                                                          "string"
                                                            ? middleware
                                                            : middleware.name ||
                                                              middleware.middleware ||
                                                              "Middleware"}
                                                          {typeof middleware ===
                                                            "object" && (
                                                            <p className="mt-1 text-xs text-slate-500">
                                                              Line:{" "}
                                                              {middleware.line ??
                                                                "N/A"}
                                                            </p>
                                                          )}
                                                          {typeof middleware ===
                                                            "object" && (
                                                            <p className="mt-1 break-all text-xs text-slate-500">
                                                              Source:{" "}
                                                              {middleware.sourceFile ||
                                                                "N/A"}
                                                            </p>
                                                          )}
                                                        </span>
                                                      ),
                                                    )}
                                                  </div>
                                                ) : (
                                                  <p className="mt-2 text-xs text-slate-500">
                                                    No middleware registered for
                                                    this route.
                                                  </p>
                                                )}
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      </div>
                                      {/* Controller Stage */}
                                      <div className="relative w-full min-w-0 rounded-xl border border-purple-500/20 bg-slate-800/70 p-3 transition duration-300 hover:border-purple-500/40 sm:p-5">
                                        {/* Card Header */}
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                                            <Activity size={20} />
                                          </div>

                                          <div className="min-w-0">
                                            <p className="text-xs font-medium text-purple-400">
                                              STEP 04
                                            </p>

                                            <h5 className="font-semibold text-white">
                                              Controller
                                            </h5>
                                          </div>
                                        </div>

                                        {/* Controller Details */}
                                        <div className="mt-4 space-y-3 border-t border-slate-700 pt-4">
                                          {flow.executionFlow?.map(
                                            (execution, index) => (
                                              <div key={index}>
                                                <p className="text-xs text-slate-500">
                                                  Route {index + 1} Controller
                                                </p>

                                                <div className="mt-2 flex items-center gap-2">
                                                  <p className="break-all text-sm font-semibold text-purple-400">
                                                    {execution.controller ||
                                                      "Unknown"}
                                                  </p>

                                                  {execution.controllerFound ? (
                                                    <CheckCircle2
                                                      size={15}
                                                      className="shrink-0 text-emerald-400"
                                                    />
                                                  ) : (
                                                    <AlertCircle
                                                      size={15}
                                                      className="shrink-0 text-red-400"
                                                    />
                                                  )}
                                                </div>

                                                <p className="mt-2 text-xs text-slate-500">
                                                  Controller Source
                                                </p>

                                                <p className="mt-1 break-all text-xs text-slate-300">
                                                  {execution.controllerSourceFile ||
                                                    "Source unavailable"}
                                                </p>
                                                <p className="mt-2 text-xs text-slate-500">
                                                  Line Number
                                                </p>

                                                <p className="mt-1 text-xs text-slate-300">
                                                  {execution.controllerLine ??
                                                    "N/A"}
                                                </p>
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      </div>
                                      {/* Services Stage */}
                                      <div className="relative w-full min-w-0 rounded-xl border border-cyan-500/20 bg-slate-800/70 p-3 transition duration-300 hover:border-cyan-500/40 sm:p-5">
                                        {/* Card Header */}
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                                            <Server size={20} />
                                          </div>

                                          <div className="min-w-0">
                                            <p className="text-xs font-medium text-cyan-400">
                                              STEP 05
                                            </p>

                                            <h5 className="font-semibold text-white">
                                              Services
                                            </h5>
                                          </div>
                                        </div>

                                        {/* Service Details */}
                                        <div className="mt-4 space-y-4 border-t border-slate-700 pt-4">
                                          {flow.executionFlow?.map(
                                            (execution, index) => (
                                              <div key={index}>
                                                <p className="text-xs text-slate-500">
                                                  Route {index + 1} Service
                                                </p>

                                                {execution.services?.length >
                                                0 ? (
                                                  execution.services.map(
                                                    (service, serviceIndex) => (
                                                      <div
                                                        key={serviceIndex}
                                                        className="mt-2 rounded-lg border border-slate-700 bg-slate-900/50 p-3"
                                                      >
                                                        <p className="break-all text-sm font-semibold text-cyan-400">
                                                          {service.service
                                                            ?.functionName ||
                                                            service.method ||
                                                            "Unknown Service"}
                                                        </p>

                                                        <p className="mt-2 text-xs text-slate-500">
                                                          Service Source
                                                        </p>

                                                        <p className="mt-1 break-all text-xs text-slate-300">
                                                          {service.service
                                                            ?.sourceFile ||
                                                            "Source unavailable"}
                                                        </p>

                                                        <p className="mt-2 text-xs text-slate-500">
                                                          Line Number
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-300">
                                                          {service.service
                                                            ?.line ?? "N/A"}
                                                        </p>
                                                      </div>
                                                    ),
                                                  )
                                                ) : (
                                                  <p className="mt-2 text-xs text-slate-500">
                                                    No service found for this
                                                    route.
                                                  </p>
                                                )}
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      </div>

                                      {/* Database Calls Stage */}
                                      <div className="relative w-full min-w-0 rounded-xl border border-orange-500/20 bg-slate-800/70 p-3 transition duration-300 hover:border-orange-500/40 sm:p-5">
                                        {/* Card Header */}
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                                            <Database size={20} />
                                          </div>

                                          <div>
                                            <p className="text-xs font-medium text-orange-400">
                                              STEP 06
                                            </p>

                                            <h5 className="font-semibold text-white">
                                              Database Calls
                                            </h5>
                                          </div>
                                        </div>

                                        {/* Database Details */}
                                        <div className="mt-4 space-y-4 border-t border-slate-700 pt-4">
                                          {flow.executionFlow?.map(
                                            (execution, executionIndex) => (
                                              <div key={executionIndex}>
                                                <p className="text-xs text-slate-500">
                                                  Route {executionIndex + 1}{" "}
                                                  Database Operations
                                                </p>

                                                {execution.services?.length >
                                                0 ? (
                                                  <>
                                                    {execution.services.map(
                                                      (
                                                        service,
                                                        serviceIndex,
                                                      ) => (
                                                        <div
                                                          key={serviceIndex}
                                                          className="mt-3"
                                                        >
                                                          {service.databaseCalls
                                                            ?.length > 0 ? (
                                                            service.databaseCalls.map(
                                                              (
                                                                databaseCall,
                                                                callIndex,
                                                              ) => (
                                                                <div
                                                                  key={
                                                                    callIndex
                                                                  }
                                                                  className="mt-2 rounded-lg border border-orange-500/20 bg-slate-900/50 p-3"
                                                                >
                                                                  <p className="text-sm font-semibold text-orange-400">
                                                                    {databaseCall.model ||
                                                                      "Unknown Model"}
                                                                  </p>
                                                                  <p className="mt-1 text-xs text-slate-400">
                                                                    Service
                                                                    Database
                                                                    Calls:{" "}
                                                                    {
                                                                      service
                                                                        .databaseCalls
                                                                        .length
                                                                    }
                                                                  </p>
                                                                  <p className="mt-2 text-xs text-slate-500">
                                                                    Service Name
                                                                  </p>

                                                                  <p className="mt-1 text-sm font-medium text-white">
                                                                    {service
                                                                      .service
                                                                      ?.functionName ||
                                                                      service.method ||
                                                                      "Unknown Service"}
                                                                  </p>
                                                                  <p className="mt-2 text-xs text-slate-500">
                                                                    Database
                                                                    Operation
                                                                  </p>

                                                                  <p className="mt-1 text-sm font-medium text-white">
                                                                    {databaseCall.method ||
                                                                      "Unknown"}
                                                                  </p>

                                                                  <p className="mt-2 text-xs text-slate-500">
                                                                    Source File
                                                                  </p>

                                                                  <p className="mt-1 break-all text-xs text-slate-300">
                                                                    {service
                                                                      .service
                                                                      ?.sourceFile ||
                                                                      service.sourceFile ||
                                                                      "Unknown"}
                                                                  </p>

                                                                  <p className="mt-2 text-xs text-slate-500">
                                                                    Line Number
                                                                  </p>

                                                                  <p className="mt-1 text-xs text-slate-300">
                                                                    {databaseCall.line ??
                                                                      "N/A"}
                                                                  </p>
                                                                </div>
                                                              ),
                                                            )
                                                          ) : (
                                                            <p className="mt-2 text-xs text-slate-500">
                                                              No database calls
                                                              found for this
                                                              service.
                                                            </p>
                                                          )}
                                                        </div>
                                                      ),
                                                    )}

                                                    {!execution.services.some(
                                                      (service) =>
                                                        service.databaseCalls
                                                          ?.length > 0,
                                                    ) && (
                                                      <p className="mt-2 text-xs text-slate-500">
                                                        No database operations
                                                        detected for this route.
                                                      </p>
                                                    )}
                                                  </>
                                                ) : (
                                                  <p className="mt-2 text-xs text-slate-500">
                                                    No services detected for
                                                    this route.
                                                  </p>
                                                )}
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    {/* Database Summary Card */}
                                    <div className="mt-6 rounded-xl border border-orange-500/20 bg-slate-800/70 p-5">
                                      <div className="mb-4">
                                        <h4 className="text-lg font-semibold text-white">
                                          Database Summary
                                        </h4>
                                        <p className="mt-1 text-sm text-slate-400">
                                          Overview of database activity in this
                                          execution flow.
                                        </p>
                                      </div>

                                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                        <div className="rounded-lg bg-slate-900/60 p-4">
                                          <p className="text-sm text-slate-400">
                                            Total Calls
                                          </p>
                                          <p className="mt-2 text-2xl font-bold text-orange-400">
                                            {flow.executionFlow?.reduce(
                                              (total, execution) =>
                                                total +
                                                (
                                                  execution.services || []
                                                ).reduce(
                                                  (serviceTotal, service) =>
                                                    serviceTotal +
                                                    (service.databaseCalls
                                                      ?.length || 0),
                                                  0,
                                                ),
                                              0,
                                            )}
                                          </p>
                                        </div>

                                        <div className="rounded-lg bg-slate-900/60 p-4">
                                          <p className="text-sm text-slate-400">
                                            Unique Models
                                          </p>
                                          <p className="mt-2 text-2xl font-bold text-white">
                                            {
                                              new Set(
                                                (
                                                  flow.executionFlow || []
                                                ).flatMap((execution) =>
                                                  (
                                                    execution.services || []
                                                  ).flatMap((service) =>
                                                    (
                                                      service.databaseCalls ||
                                                      []
                                                    )
                                                      .map((call) => call.model)
                                                      .filter(Boolean),
                                                  ),
                                                ),
                                              ).size
                                            }
                                          </p>
                                        </div>

                                        <div className="rounded-lg bg-slate-900/60 p-4">
                                          <p className="text-sm text-slate-400">
                                            Operations
                                          </p>
                                          <p className="mt-2 break-words text-sm font-medium text-white">
                                            {[
                                              ...new Set(
                                                (
                                                  flow.executionFlow || []
                                                ).flatMap((execution) =>
                                                  (
                                                    execution.services || []
                                                  ).flatMap((service) =>
                                                    (
                                                      service.databaseCalls ||
                                                      []
                                                    )
                                                      .map(
                                                        (call) => call.method,
                                                      )
                                                      .filter(Boolean),
                                                  ),
                                                ),
                                              ),
                                            ].join(", ") || "None"}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  {/* Matching Status */}
                                  <div className="mt-4">
                                    {flow.matched ? (
                                      <span className="text-sm font-medium text-emerald-400">
                                        ✓ Backend Route Matched
                                      </span>
                                    ) : (
                                      <span className="text-sm font-medium text-red-400">
                                        ✕ No Matching Backend Route
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="5"
                          className="px-5 py-12 text-center text-sm text-slate-500"
                        >
                          No API requests found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
                {/* Pagination Information */}
                <div className="flex flex-col gap-4 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-400">
                    Showing {filteredRequests.length === 0 ? 0 : startIndex + 1}
                    {" - "}
                    {Math.min(
                      startIndex + requestsPerPage,
                      filteredRequests.length,
                    )}
                    {" of "}
                    {filteredRequests.length} requests
                  </p>
                  {/* Pagination Controls */}
                  <div className="flex items-center gap-2">
                    {/* Backward Arrow */}
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
                      disabled={currentPage === 1}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-lg text-slate-300 transition hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-400 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      ‹
                    </button>
                    {/* Page Numbers */}
                    {getPageNumbers().map((page, index) =>
                      page === "..." ? (
                        <span
                          key={`dots-${index}`}
                          className="px-2 text-slate-500"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`h-9 min-w-9 rounded-lg border px-3 text-sm font-semibold transition ${
                            currentPage === page
                              ? "border-blue-500 bg-blue-500/20 text-blue-400"
                              : "border-slate-700 text-slate-400 hover:border-blue-500 hover:text-blue-400"
                          }`}
                        >
                          {page}
                        </button>
                      ),
                    )}

                    {/* Forward Arrow */}
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      disabled={currentPage === totalPages || totalPages === 0}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-lg text-slate-300 transition hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-400 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      ›
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {analysisError && (
        <p className="mt-4 text-sm text-red-400">{analysisError}</p>
      )}
    </div>
  );
}

export default ApiTracing;
