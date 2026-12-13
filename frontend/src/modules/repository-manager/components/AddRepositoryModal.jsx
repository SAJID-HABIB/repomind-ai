import { useState } from "react";
import AnalyzeLocalFolder from "../../analyzer/components/AnalyzeLocalFolder";
import AnalyzeGitHubRepository from "../../analyzer/components/AnalyzeGitHubRepository";
function AddRepositoryModal({
  onClose,
  selectedFiles = [],
  selectedFolderName,
  handleFolderChange,
  handleScanProject,
  handleScanGitHubRepository,
  isLocalScanning,
  isGitHubScanning,
  localScanError,
  githubScanError,
}) {
  const [selectedSource, setSelectedSource] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Add Repository</h2>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-400">
          Choose how you want to add your repository.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSelectedSource("local")}
            className={`rounded-xl border p-5 text-left transition ${
              selectedSource === "local"
                ? "border-blue-500 bg-blue-500/10"
                : "border-slate-700 bg-slate-950 hover:border-slate-500"
            }`}
          >
            <h3 className="font-semibold text-white">Local Folder</h3>
            <p className="mt-2 text-sm text-slate-400">
              Add a project from your computer.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedSource("github")}
            className={`rounded-xl border p-5 text-left transition ${
              selectedSource === "github"
                ? "border-blue-500 bg-blue-500/10"
                : "border-slate-700 bg-slate-950 hover:border-slate-500"
            }`}
          >
            <h3 className="font-semibold text-white">GitHub Repository</h3>
            <p className="mt-2 text-sm text-slate-400">
              Add a public GitHub repository.
            </p>
          </button>
        </div>
        {selectedSource === "local" && (
          <div className="mt-6">
            <AnalyzeLocalFolder
              selectedFiles={selectedFiles}
              selectedFolderName={selectedFolderName}
              handleFolderChange={handleFolderChange}
              handleScanProject={handleScanProject}
              isScanning={isLocalScanning}
              scanError={localScanError}
            />
          </div>
        )}

        {selectedSource === "github" && (
          <div className="mt-6">
            <AnalyzeGitHubRepository
              handleScanGitHubRepository={handleScanGitHubRepository}
              isScanning={isGitHubScanning}
              scanError={githubScanError}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default AddRepositoryModal;
