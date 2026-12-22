
import { useRepositoryContext } from "../../modules/repository-manager/context/useRepositoryContext";

function RecentProjects() {
  const { repositories } = useRepositoryContext();

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Recent Projects
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Your recently analyzed repositories.
          </p>
        </div>

        <span className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400">
          {repositories.length} Projects
        </span>
      </div>

      {repositories.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center">
          <h3 className="font-medium text-white">
            No repositories yet
          </h3>

          <p className="mt-2 max-w-md text-sm text-slate-400">
            Add your first repository to explore your codebase.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {repositories.map((repository) => (
            <div
              key={repository.id}
              className="rounded-xl border border-slate-800 bg-slate-950 p-5"
            >
              <h3 className="font-semibold text-white">
                {repository.name || repository.identifier}
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Source: {repository.source || "Unknown"}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Files Analyzed:{" "}
                {repository.totalFiles ??
                  repository.analysisResult?.totalFiles ??
                  0}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Status: {repository.status || "Not analyzed"}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default RecentProjects;
