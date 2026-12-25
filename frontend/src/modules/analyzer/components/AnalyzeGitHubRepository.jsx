import { useState } from "react";
function AnalyzeGitHubRepository({
  handleScanGitHubRepository,
  isScanning,
  scanError,
}) {
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const handleSubmit = (event) => {
    event.preventDefault();
    handleScanGitHubRepository(repositoryUrl);
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-white">
        Analyze GitHub Repository
      </h2>

      <p className="mt-2 text-sm text-slate-400">
        Enter a public GitHub repository URL to analyze its source code.
      </p>

      <form onSubmit={handleSubmit} className="mt-5">
        <label
          htmlFor="github-repository-url"
          className="mb-2 block text-sm font-medium text-slate-300"
        >
          GitHub Repository URL
        </label>

        <input
          id="github-repository-url"
          type="url"
          value={repositoryUrl}
          onChange={(event) => setRepositoryUrl(event.target.value)}
          placeholder="https://github.com/username/repository"
          required
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
        />

        <button
          type="submit"
          disabled={isScanning || !repositoryUrl.trim()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.06c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.23-1.62-1.23-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.59 1.21 3.22.92.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.24-5.1 5.51.4.35.75 1.03.75 2.08V22c0 .29.2.63.77.52A11.1 11.1 0 0 0 12 .9Z" />
          </svg>

          {isScanning ? "Scanning Repository..." : "Scan GitHub Repository"}
        </button>
      </form>

      {scanError && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {scanError}
        </p>
      )}
    </section>
  );
}

export default AnalyzeGitHubRepository;
