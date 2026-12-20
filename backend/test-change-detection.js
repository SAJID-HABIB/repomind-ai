import { detectRepositoryChanges } from "./src/modules/change-detection/services/change-detection.service.js";

const previousSnapshot = {
  files: {
    "App.jsx": { hash: "abc123" },
    "Home.jsx": { hash: "xyz789" },
    "About.jsx": { hash: "old456" },
  },
};

const currentSnapshot = {
  files: {
    "App.jsx": { hash: "new123" },
    "Home.jsx": { hash: "xyz789" },
    "Contact.jsx": { hash: "new789" },
  },
};

const result = detectRepositoryChanges(
  previousSnapshot,
  currentSnapshot,
);

console.log(JSON.stringify(result, null, 2));