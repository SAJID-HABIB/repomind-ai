function RepositoryCard({ repository, onRemove, onViewDetails }) {
  const isLocal = repository.source === "local";

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 transition hover:border-slate-700">
      {/* Repository Information */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white">
            {repository.name}
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            {isLocal ? "Local Repository" : "GitHub Repository"}
          </p>
        </div>

        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
          {repository.status}
        </span>
      </div>

      {/* Repository Statistics */}
      <div className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-500">Total Files</p>
          <p className="mt-1 font-semibold text-white">
            {repository.totalFiles}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Last Analyzed</p>
          <p className="mt-1 text-sm text-white">
            {repository.lastAnalyzed || "Not analyzed yet"}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 flex justify-between border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={() => onViewDetails(repository.id)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          View Details
        </button>

        <button
          type="button"
          onClick={() => onRemove(repository.id)}
          className="rounded-lg px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
        >
          Remove
        </button>
      </div>
    </div>
  );
}

export default RepositoryCard;
