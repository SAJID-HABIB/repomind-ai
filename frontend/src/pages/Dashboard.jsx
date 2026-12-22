
import ProjectStatistics from "../components/dashboard/ProjectStatistics";
import RecentProjects from "../components/dashboard/RecentProjects";
import { useRepositoryContext } from "../modules/repository-manager/context/useRepositoryContext";

function Dashboard({ totalFiles }) {
  const { selectedRepository } = useRepositoryContext();

  return (
    <div className="space-y-8">

      {/* Dashboard Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Repository Intelligence
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor repository changes and understand their impact.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-sm font-medium text-emerald-400">
            Monitoring Overview
          </span>
        </div>
      </section>

      {/* Active Repository */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <p className="text-sm text-slate-400">Active Repository</p>

        <h2 className="mt-2 text-lg font-semibold text-white">
          {selectedRepository?.name || "No repository selected"}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          {selectedRepository
            ? "Repository selected for analysis"
            : "Connect or select a repository to get started."}
        </p>
      </section>

      {/* Repository Statistics */}
      <ProjectStatistics totalFiles={totalFiles} />

      {/* Recent Projects */}
      <RecentProjects />
    </div>
  );
}

export default Dashboard;
