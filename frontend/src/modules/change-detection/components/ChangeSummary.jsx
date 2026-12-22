
function ChangeSummary({ summary }) {
  if (!summary) return null;

  const statistics = [
    {
      label: "Added",
      count: summary.totalAdded,
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
    },
    {
      label: "Modified",
      count: summary.totalModified,
      color: "text-amber-400",
      background: "bg-amber-500/10",
    },
    {
      label: "Deleted",
      count: summary.totalDeleted,
      color: "text-red-400",
      background: "bg-red-500/10",
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Change Detection
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Repository changes since the previous snapshot
          </p>
        </div>

        <span className="rounded-lg bg-blue-500/10 px-3 py-2 text-sm font-semibold text-blue-400">
          {summary.totalChanges} Changes
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statistics.map((item) => (
          <div
            key={item.label}
            className={`rounded-xl ${item.background} p-4`}
          >
            <p className="text-sm text-slate-400">{item.label}</p>
            <p className={`mt-2 text-3xl font-bold ${item.color}`}>
              {item.count}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default ChangeSummary;
