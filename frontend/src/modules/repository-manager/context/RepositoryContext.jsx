import { io } from "socket.io-client";
import { useEffect, useCallback, useRef, useState } from "react";
import RepositoryContext from "./repositoryContext";
import useRepositories from "../hooks/useRepositories";
import useProjectFiles from "../../analyzer/hooks/useProjectFiles";
const SELECTED_REPOSITORY_KEY = "repomind-selected-repository-id";

function RepositoryProvider({ children }) {
  const repositoryStore = useRepositories();
  const {
    selectedFiles,
    selectedFolderName,
    handleFolderChange,
    fileChanges,
    clearFileChanges,
  } = useProjectFiles();

  const processingChangesRef = useRef(false);
  const { repositories, removeRepository: removeStoredRepository } =
    repositoryStore;
  const repositoriesRef = useRef(repositories);
  const socketRef = useRef(null);
  const [recentChanges, setRecentChanges] = useState([]);

  useEffect(() => {
    repositoriesRef.current = repositories;
  }, [repositories]);

  const [storedSelectedRepositoryId, setStoredSelectedRepositoryId] = useState(
    () => localStorage.getItem(SELECTED_REPOSITORY_KEY),
  );
  console.log("PROVIDER REPOSITORIES:", repositories);
  const selectedRepository =
    repositories.find(
      (repository) => repository.id === storedSelectedRepositoryId,
    ) || null;

  const sendRepositoryFileEvent = useCallback((data) => {
    socketRef.current?.emit("repository:file-event", data);
  }, []);
  useEffect(() => {
    const isMatchingRepository =
      selectedRepository?.source === "local" &&
      selectedFolderName &&
      selectedRepository.identifier === selectedFolderName;

    if (!isMatchingRepository) return;

    if (
      !fileChanges.added.length &&
      !fileChanges.modified.length &&
      !fileChanges.deleted.length
    ) {
      return;
    }

    if (processingChangesRef.current) return;

    processingChangesRef.current = true;

    const sendChanges = async () => {
      try {
        for (const file of fileChanges.added) {
          sendRepositoryFileEvent({
            event: "add",
            repositoryName: selectedFolderName,
            filePath: file.webkitRelativePath.split("/").slice(1).join("/"),
            content: await file.text(),
          });
        }

        for (const file of fileChanges.modified) {
          sendRepositoryFileEvent({
            event: "change",
            repositoryName: selectedFolderName,
            filePath: file.webkitRelativePath.split("/").slice(1).join("/"),
            content: await file.text(),
          });
        }

        for (const filePath of fileChanges.deleted) {
          sendRepositoryFileEvent({
            event: "unlink",
            repositoryName: selectedFolderName,
            filePath: filePath.split("/").slice(1).join("/"),
          });
        }
      } catch (error) {
        console.error("Failed to send repository changes:", error);
      } finally {
        processingChangesRef.current = false;
        clearFileChanges();
      }
    };

    sendChanges();
  }, [
    fileChanges,
    selectedRepository,
    selectedFolderName,
    sendRepositoryFileEvent,
    clearFileChanges,
  ]);
  console.log("SELECTION DEBUG:", {
    storedSelectedRepositoryId,
    selectedRepository,
    availableRepositoryIds: repositories.map((repo) => repo.id),
  });
  useEffect(() => {
    const socket = io("http://localhost:6002");
    socketRef.current = socket;
    socket.on("connect", () => {
      console.log("Frontend connected to RepoMind AI backend:", socket.id);
    });

    socket.on("repository:file-analysis", (payload) => {
      console.log("FILE ANALYSIS EVENT RECEIVED:", payload);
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
            event: payload.event,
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

      const existingFiles = repository.analysisResult?.files || [];
      const existingSourceFiles = repository.sourceFiles || [];

      let updatedFiles;
      let updatedSourceFiles;

      if (payload.event === "unlink") {
        updatedFiles = existingFiles.filter(
          (file) => file.file !== payload.filePath,
        );

        updatedSourceFiles = existingSourceFiles.filter(
          (file) => file.path !== payload.filePath,
        );
      } else {
        const updatedFile = payload.data?.files?.[0];

        if (!updatedFile) return;

        const fileIndex = existingFiles.findIndex(
          (file) => file.file === payload.filePath,
        );

        updatedFiles = [...existingFiles];

        if (fileIndex === -1) {
          updatedFiles.push(updatedFile);
        } else {
          updatedFiles[fileIndex] = updatedFile;
        }

        const sourceFileIndex = existingSourceFiles.findIndex(
          (file) => file.path === payload.filePath,
        );

        updatedSourceFiles = [...existingSourceFiles];

        const sourceFile = {
          path: payload.filePath,
          content: payload.content,
        };

        if (sourceFileIndex === -1) {
          updatedSourceFiles.push(sourceFile);
        } else {
          updatedSourceFiles[sourceFileIndex] = sourceFile;
        }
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
        sourceFiles: updatedSourceFiles,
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
    sendRepositoryFileEvent,
    selectedFiles,
    selectedFolderName,
    handleFolderChange,
  };
  return (
    <RepositoryContext.Provider value={value}>
      {children}
    </RepositoryContext.Provider>
  );
}
export { RepositoryProvider };
