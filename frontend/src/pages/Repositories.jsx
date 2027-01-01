
import { useNavigate } from "react-router-dom";
import RepositoryStats from "../modules/repository-manager/components/RepositoryStats";
import RepositoryList from "../modules/repository-manager/components/RepositoryList";
import { useRepositoryContext } from "../modules/repository-manager/context/useRepositoryContext";

function Repositories() {
  const navigate = useNavigate();

  const {
    repositories,
    removeRepository,
    selectedRepositoryId,
    selectedRepository,
    selectRepository,
    recentChanges,
  } = useRepositoryContext();

  // Show only the latest activity for each file
  const latestChanges = recentChanges
    .filter(
      (change) =>
        change.repositoryName === selectedRepository?.identifier,
    )
    .filter(
      (change, index, array) =>
        array.findIndex(
          (item) => item.filePath === change.filePath,
        ) === index,
    )
    .slice(0, 5);

  const getEventDetails = (event) => {
    if (event === "add") {
      return {
        label: "Added",
        color: "text-emerald-400 bg-emerald-500/10",
      };
    }

    if (event === "unlink") {
      return {
        label: "Deleted",
        color: "text-red-400 bg-red-500/10",
      };
    }

    return {
      label: "Modified",
      color: "text-amber-400 bg-amber-500/10",
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Repositories
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Select the active repository or manage your saved repositories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/analyzer")}
          className="w-fit rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          + Add / Analyze Repository
        </button>
      </div>

      <RepositoryStats repositories={repositories} />

      {/* Recent Activity */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Recent Activity
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Latest file changes in your selected repository.
            </p>
          </div>

          <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-slate-300">
            {latestChanges.length} files
          </span>
        </div>

        {!selectedRepository ? (
          <p className="py-6 text-center text-sm text-slate-400">
            Select a repository to view its activity.
          </p>
        ) : latestChanges.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-slate-300">
              No recent activity
            </p>
            <p className="mt-1 text-xs text-slate-500">
              File changes will appear here when detected.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {latestChanges.map((change) => {
              const details = getEventDetails(change.event);

              return (
                <div
                  key={change.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {change.filePath.split("/").pop()}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {change.filePath}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {change.timestamp}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-lg px-3 py-1 text-xs font-medium ${details.color}`}
                  >
                    {details.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <RepositoryList
        repositories={repositories}
        selectedRepositoryId={selectedRepositoryId}
        onSelect={selectRepository}
        onRemove={removeRepository}
        onViewDetails={(repositoryId) =>
          navigate(`/repositories/${repositoryId}`)
        }
      />
    </div>
  );
}

export default Repositories;


