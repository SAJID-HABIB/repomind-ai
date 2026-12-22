
function ChangedFilesList({ changes }) {
  if (!changes) return null;

  const categories = [
    {
      title: "Added Files",
      files: changes.added || [],
      color: "text-emerald-400",
      icon: "+",
    },
    {
      title: "Modified Files",
      files: changes.modified || [],
      color: "text-amber-400",
      icon: "~",
    },
    {
      title: "Deleted Files",
      files: changes.deleted || [],
      color: "text-red-400",
      icon: "-",
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <h2 className="mb-5 text-lg font-semibold text-white">
        Changed Files
      </h2>

      <div className="space-y-5">
        {categories.map((category) => (
          <div key={category.title}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className={`text-sm font-semibold ${category.color}`}>
                {category.title}
              </h3>

              <span className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300">
                {category.files.length}
              </span>
            </div>

            {category.files.length > 0 ? (
              <div className="space-y-2">
                {category.files.map((filePath) => (
                  <div
                    key={filePath}
                    className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-3"
                  >
                    <span className={`font-bold ${category.color}`}>
                      {category.icon}
                    </span>

                    <span className="break-all text-sm text-slate-300">
                      {filePath}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-slate-950 p-3 text-sm text-slate-500">
                No files in this category.
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default ChangedFilesList;
