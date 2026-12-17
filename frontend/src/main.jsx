import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { RepositoryProvider } from "./modules/repository-manager/context/RepositoryContext";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <RepositoryProvider>
        <App />
      </RepositoryProvider>
    </BrowserRouter>
  </StrictMode>,
);
