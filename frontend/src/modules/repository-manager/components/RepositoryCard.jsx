function RepositoryCard({
  repository,
  isSelected,
  onSelect,
  onRemove,
  onViewDetails,
}) {
  const isLocal = repository.source === "local";

  return (
    <div className={`rounded-xl border bg-slate-900 p-5 transition ${
      isSelected ? "border-blue-500 shadow-lg shadow-blue-950/20" : "border-slate-800 hover:border-slate-700"
    }`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="break-all text-lg font-semibold text-white">{repository.name}</h3>
          <p className="mt-1 text-sm text-slate-400">
            {isLocal ? "Local Repository" : "GitHub Repository"}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
          {repository.status}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-500">Total Files</p>
          <p className="mt-1 font-semibold text-white">{repository.totalFiles}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Last Analyzed</p>
          <p className="mt-1 text-sm text-white">{repository.lastAnalyzed || "Not analyzed yet"}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelect(repository.id)}
            disabled={isSelected}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-default disabled:bg-emerald-600/20 disabled:text-emerald-300"
          >
            {isSelected ? "Selected" : "Select Repository"}
          </button>
          <button
            type="button"
            onClick={() => onViewDetails(repository.id)}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-white transition hover:bg-slate-800"
          >
            View Details
          </button>
        </div>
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
