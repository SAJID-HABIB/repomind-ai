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
    selectRepository,
  } = useRepositoryContext();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Repositories</h1>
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

      <RepositoryList
        repositories={repositories}
        selectedRepositoryId={selectedRepositoryId}
        onSelect={selectRepository}
        onRemove={removeRepository}
        onViewDetails={(repositoryId) => navigate(`/repositories/${repositoryId}`)}
      />
    </div>
  );
}

export default Repositories;
