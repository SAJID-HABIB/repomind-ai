function RepositoryStats({ repositories = [] }) {
  const totalRepositories = repositories.length;

  const localRepositories = repositories.filter(
    (repository) => repository.source === "local",
  ).length;

  const githubRepositories = repositories.filter(
    (repository) => repository.source === "github",
  ).length;

  const analyzingRepositories = repositories.filter(
    (repository) => repository.status === "analyzing",
  ).length;

  const stats = [
    {
      title: "Total Repositories",
      value: totalRepositories,
    },
    {
      title: "Local Repositories",
      value: localRepositories,
    },
    {
      title: "GitHub Repositories",
      value: githubRepositories,
    },
    {
      title: "Currently Analyzing",
      value: analyzingRepositories,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className="rounded-xl border border-slate-800 bg-slate-900 p-5"
        >
          <p className="text-sm text-slate-400">{stat.title}</p>

          <h2 className="mt-3 text-2xl font-bold text-white">
            {stat.value}
          </h2>
        </div>
      ))}
    </div>
  );
}

export default RepositoryStats;