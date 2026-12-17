import { useContext } from "react";
import RepositoryContext from "./repositoryContext";

function useRepositoryContext() {
  const context = useContext(RepositoryContext);

  if (!context) {
    throw new Error(
      "useRepositoryContext must be used inside RepositoryProvider."
    );
  }

  return context;
}

export { useRepositoryContext };