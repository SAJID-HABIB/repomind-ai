import { io } from "socket.io-client";
import { useEffect, useRef, useState } from "react";
import RepositoryContext from "./repositoryContext";
import useRepositories from "../hooks/useRepositories";

const SELECTED_REPOSITORY_KEY = "repomind-selected-repository-id";

function RepositoryProvider({ children }) {
  const repositoryStore = useRepositories();
  const { repositories, removeRepository: removeStoredRepository } =
    repositoryStore;
  const repositoriesRef = useRef(repositories);
  const [recentChanges, setRecentChanges] = useState([]);

  useEffect(() => {
    repositoriesRef.current = repositories;
  }, [repositories]);

  const [storedSelectedRepositoryId, setStoredSelectedRepositoryId] = useState(
    () => localStorage.getItem(SELECTED_REPOSITORY_KEY),
  );

  const selectedRepository =
    repositories.find(
      (repository) => repository.id === storedSelectedRepositoryId,
    ) || null;

  useEffect(() => {
    const socket = io("http://localhost:6002");

    socket.on("connect", () => {
      console.log("Frontend connected to RepoMind AI backend:", socket.id);
    });

    socket.on("repository:file-analysis", (payload) => {
      console.log("Real-time analysis received:", payload);

      if (!payload.success) {
        console.error("Real-time analysis failed:", payload.message);
        return;
      }
      setRecentChanges((previousChanges) =>
        [
          {
            id: `${Date.now()}-${payload.filePath}`,
            repositoryName: payload.repositoryName,
            filePath: payload.filePath,
            timestamp: new Date().toLocaleTimeString(),
          },
          ...previousChanges,
        ].slice(0, 10),
      );

      const repository = repositoriesRef.current.find(
        (repo) =>
          repo.source === "local" && repo.identifier === payload.repositoryName,
      );

      if (!repository) {
        console.log("Matching repository not found:", payload.repositoryName);
        return;
      }

      const updatedFile = payload.data?.files?.[0];

      if (!updatedFile) return;

      const existingFiles = repository.analysisResult?.files || [];

      const fileIndex = existingFiles.findIndex(
        (file) => file.file === payload.filePath,
      );

      let updatedFiles;

      if (fileIndex === -1) {
        updatedFiles = [...existingFiles, updatedFile];
      } else {
        updatedFiles = [...existingFiles];
        updatedFiles[fileIndex] = updatedFile;
      }

      const languageCounts = {};

      updatedFiles.forEach((file) => {
        languageCounts[file.language] =
          (languageCounts[file.language] || 0) + 1;
      });

      const totalFiles = updatedFiles.length;

      repositoryStore.updateRepository(repository.id, {
        status: "analyzed",
        totalFiles,
        lastAnalyzed: new Date().toLocaleString(),
        analysisResult: {
          ...repository.analysisResult,
          totalFiles,
          files: updatedFiles,
          languageCounts,
        },
      });
    });

    socket.on("connect_error", (error) => {
      console.error("Frontend connection error:", error.message);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (storedSelectedRepositoryId && !selectedRepository) {
      localStorage.removeItem(SELECTED_REPOSITORY_KEY);
    }
  }, [storedSelectedRepositoryId, selectedRepository]);

  const selectRepository = (repositoryId) => {
    const exists = repositories.some(
      (repository) => repository.id === repositoryId,
    );

    if (!exists) return;

    setStoredSelectedRepositoryId(repositoryId);
    localStorage.setItem(SELECTED_REPOSITORY_KEY, repositoryId);
  };

  const clearSelectedRepository = () => {
    setStoredSelectedRepositoryId(null);
    localStorage.removeItem(SELECTED_REPOSITORY_KEY);
  };

  const removeRepository = (repositoryId) => {
    removeStoredRepository(repositoryId);

    if (repositoryId === storedSelectedRepositoryId) {
      clearSelectedRepository();
    }
  };

  const value = {
    ...repositoryStore,
    recentChanges,
    removeRepository,
    selectedRepositoryId: selectedRepository?.id || null,
    selectedRepository,
    selectRepository,
    clearSelectedRepository,
  };

  return (
    <RepositoryContext.Provider value={value}>
      {children}
    </RepositoryContext.Provider>
  );
}
export { RepositoryProvider };
