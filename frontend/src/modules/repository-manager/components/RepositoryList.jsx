import RepositoryCard from "./RepositoryCard";

function RepositoryList({
  repositories,
  selectedRepositoryId,
  onSelect,
  onRemove,
  onViewDetails,
}) {
  if (repositories.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
        <h3 className="text-lg font-semibold text-white">No Repositories Yet</h3>
        <p className="mt-2 text-sm text-slate-400">
          Open Analyzer to scan a local folder or a public GitHub repository.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {repositories.map((repository) => (
        <RepositoryCard
          key={repository.id}
          repository={repository}
          isSelected={repository.id === selectedRepositoryId}
          onSelect={onSelect}
          onRemove={onRemove}
          onViewDetails={onViewDetails}
        />
      ))}
    </div>
  );
}

export default RepositoryList;
