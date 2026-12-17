
import { useEffect, useState } from "react";
import RepositoryContext from "./repositoryContext";
import useRepositories from "../hooks/useRepositories";

const SELECTED_REPOSITORY_KEY = "repomind-selected-repository-id";

 function RepositoryProvider({ children }) {
  const repositoryStore = useRepositories();
  const { repositories, removeRepository: removeStoredRepository } = repositoryStore;

  const [storedSelectedRepositoryId, setStoredSelectedRepositoryId] = useState(() =>
    localStorage.getItem(SELECTED_REPOSITORY_KEY)
  );

  const selectedRepository =
    repositories.find(
      (repository) => repository.id === storedSelectedRepositoryId
    ) || null;

  useEffect(() => {
    if (storedSelectedRepositoryId && !selectedRepository) {
      localStorage.removeItem(SELECTED_REPOSITORY_KEY);
    }
  }, [storedSelectedRepositoryId, selectedRepository]);

  const selectRepository = (repositoryId) => {
    const exists = repositories.some(
      (repository) => repository.id === repositoryId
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
export  {RepositoryProvider};