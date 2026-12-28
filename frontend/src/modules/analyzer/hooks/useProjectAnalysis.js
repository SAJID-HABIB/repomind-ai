import { useRef, useState } from "react";
import analyzeSelectedFiles, {
  analyzeGitHubRepository,
} from "../api/analyzer.api";
import filterSupportedFiles from "../utils/analyzer.utils.js";

function useProjectAnalysis({
  selectedFiles,
  selectedFolderName,
  setCurrentPage,
  setExpandedFile,
}) {
const localScanLock = useRef(false);
  const [isLocalScanning, setIsLocalScanning] = useState(false);
  const [isGitHubScanning, setIsGitHubScanning] = useState(false);
  const [localScanError, setLocalScanError] = useState("");
  const [githubScanError, setGithubScanError] = useState("");

  const handleScanProject = async () => {
    if (localScanLock.current) return;
localScanLock.current = true;
    if (selectedFiles.length === 0) {
      setLocalScanError("Please select a project folder first.");
      return;
    }

    setIsLocalScanning(true);
    setLocalScanError("");
    setCurrentPage(1);
    setExpandedFile(null);

    try {
      const filesToAnalyze = filterSupportedFiles(selectedFiles);
      const MAX_FILES = 500;
      const MAX_FILE_SIZE = 1024 * 1024;
      const MAX_TOTAL_SIZE = 8 * 1024 * 1024;

      if (filesToAnalyze.length > MAX_FILES) {
        throw new Error("Maximum 500 source files are allowed.");
      }

      const oversizedFile = filesToAnalyze.find(
        (file) => file.size > MAX_FILE_SIZE,
      );

      if (oversizedFile) {
        throw new Error(`File exceeds the 1 MB limit: ${oversizedFile.name}`);
      }

      if (filesToAnalyze.length === 0) {
        throw new Error("No supported source code files were found.");
      }

      const totalSize = filesToAnalyze.reduce(
        (total, file) => total + file.size,
        0,
      );

      if (totalSize > MAX_TOTAL_SIZE) {
        throw new Error(
          "Selected source files exceed the 8 MB limit. Please select a smaller project.",
        );
      }

      const filesWithContent = await Promise.all(
        filesToAnalyze.map(async (file) => ({
          path: file.webkitRelativePath.split("/").slice(1).join("/"),
          content: await file.text(),
        })),
      );
      const result = await analyzeSelectedFiles(
        filesWithContent,
        selectedFolderName,
      );
      return { analysisResult: result.data, sourceFiles: filesWithContent };
    } catch (error) {
      setLocalScanError(
        error.message || "Something went wrong during scanning.",
      );
    } finally {
  setIsLocalScanning(false);
  localScanLock.current = false;
}
  };

  const handleScanGitHubRepository = async (repositoryUrl) => {
    if (!repositoryUrl.trim()) {
      setGithubScanError("Please enter a GitHub repository URL.");
      return;
    }
    setIsGitHubScanning(true);
    setGithubScanError("");
    setCurrentPage(1);
    setExpandedFile(null);
    try {
      const result = await analyzeGitHubRepository(repositoryUrl.trim());
      const githubSourceFiles = result.data.sourceFiles || [];
      return { analysisResult: result.data, sourceFiles: githubSourceFiles };
    } catch (error) {
      setGithubScanError(
        error.message ||
          "Something went wrong while scanning the GitHub repository.",
      );
    } finally {
      setIsGitHubScanning(false);
    }
  };

  return {
    isLocalScanning,
    isGitHubScanning,
    localScanError,
    githubScanError,
    handleScanProject,
    handleScanGitHubRepository,
  };
}

export default useProjectAnalysis;
