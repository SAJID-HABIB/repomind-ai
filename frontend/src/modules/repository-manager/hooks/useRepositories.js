import { useEffect, useState } from "react";

function useRepositories() {
  const [repositories, setRepositories] = useState(() => {
    const savedRepositories = localStorage.getItem("repomind-repositories");

    return savedRepositories ? JSON.parse(savedRepositories) : [];
  });
  useEffect(() => {
    localStorage.setItem("repomind-repositories", JSON.stringify(repositories));
  }, [repositories]);
  // Add a new repository
  const addRepository = (repositoryData) => {
    const newRepository = {
      id: crypto.randomUUID(),
      name: repositoryData.name,
      source: repositoryData.source,
      identifier: repositoryData.identifier,
      status: "analyzing",
      totalFiles: 0,
      lastAnalyzed: null,
      analysisResult: null,
    };

    setRepositories((previousRepositories) => [
      ...previousRepositories,
      newRepository,
    ]);

    return newRepository;
  };

  // Update an existing repository
  const updateRepository = (id, updatedData) => {
    setRepositories((previousRepositories) =>
      previousRepositories.map((repository) =>
        repository.id === id ? { ...repository, ...updatedData } : repository,
      ),
    );
  };

  // Remove a repository
  const removeRepository = (id) => {
    setRepositories((previousRepositories) =>
      previousRepositories.filter((repository) => repository.id !== id),
    );
  };

  return {
    repositories,
    addRepository,
    updateRepository,
    removeRepository,
  };
}

export default useRepositories;
