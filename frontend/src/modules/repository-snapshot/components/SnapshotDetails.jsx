
import { useState } from "react";

function SnapshotDetails({ snapshot }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  if (!snapshot) return null;

  const filesPerPage = 8;

  const snapshotDate = snapshot.createdAt
    ? new Date(snapshot.createdAt).toLocaleString()
    : "Not available";

  const savedFiles = Object.entries(snapshot.files || {});

  const languageCounts = savedFiles.reduce((counts, [, file]) => {
    const language = file.language || "Unknown";
    counts[language] = (counts[language] || 0) + 1;
    return counts;
  }, {});

  const filteredFiles = savedFiles.filter(([filePath]) =>
    filePath.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredFiles.length / filesPerPage);

  const startIndex = (currentPage - 1) * filesPerPage;

  const currentFiles = filteredFiles.slice(
    startIndex,
    startIndex + filesPerPage
  );

  const handleSearch = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Repository Snapshot
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Saved repository information and file inventory
          </p>
        </div>

        <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
          Snapshot Saved
        </span>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <p className="text-xs uppercase tracking-wider text-slate-500">
          Repository Name
        </p>
        <h3 className="mt-2 text-base font-semibold text-white">
          {snapshot.repositoryName || "Selected Repository"}
        </h3>
        <p className="mt-2 break-all text-sm text-slate-400">
          {snapshot.rootPath || "Browser-selected folder"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs text-slate-500">Total Files</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {snapshot.totalFiles ?? savedFiles.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs text-slate-500">Languages</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {Object.keys(languageCounts).length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <p className="text-xs text-slate-500">Created At</p>
          <p className="mt-2 text-sm font-semibold text-white">
            {snapshotDate}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <h3 className="mb-4 text-sm font-semibold text-white">
          Language Distribution
        </h3>

        <div className="flex flex-wrap gap-2">
          {Object.entries(languageCounts).map(([language, count]) => (
            <span
              key={language}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300"
            >
              {language}: <span className="font-semibold text-white">{count}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <div className="space-y-3 border-b border-slate-800 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Saved File Inventory
            </h3>
            <span className="text-xs text-slate-400">
              {filteredFiles.length} of {savedFiles.length} files
            </span>
          </div>

          <input
            type="text"
            value={searchTerm}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search files by name or path..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
          />
        </div>

        <div className="divide-y divide-slate-800">
          {currentFiles.map(([filePath, file]) => (
            <div
              key={filePath}
              className="flex flex-wrap items-center justify-between gap-2 p-3"
            >
              <p className="break-all text-sm text-slate-300">
                {filePath}
              </p>
              <span className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-400">
                {file.language || "Unknown"}
              </span>
            </div>
          ))}

          {filteredFiles.length === 0 && (
            <p className="p-5 text-center text-sm text-slate-500">
              No matching files found.
            </p>
          )}
        </div>

        {totalPages > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 p-4">
            <p className="text-xs text-slate-400">
              Showing {startIndex + 1}–{Math.min(startIndex + filesPerPage, filteredFiles.length)}
              {" "}of {filteredFiles.length}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs text-slate-300">
                {currentPage} / {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default SnapshotDetails;
