import { buildImportExportMap } from "./src/modules/api-flow/services/importExport.resolver.js";

import { resolveImportedAxiosInstances } from "./src/modules/api-flow/services/axiosInstance.resolver.js";

import { extractFrontendRequests } from "./src/modules/api-flow/parsers/frontendRequest.parser.js";

// Step 1: Test repository files
const selectedFiles = [
  {
    path: "src/config.js",
    content: `
      export const API_URL = "http://localhost:5000/api";
    `,
  },
  {
    path: "src/api.js",
    content: `
      import axios from "axios";
      import { API_URL } from "./config.js";

      export const api = axios.create({
        baseURL: API_URL,
      });
    `,
  },
  {
    path: "src/services/index.js",
    content: `
      export { api } from "../api.js";
    `,
  },
  {
  path: "src/services/api.js",
  content: `
    export { api } from "./index.js";
  `,
},
  {
    path: "src/components/User.js",
    content: `
      import * as apiModule from "../services/api.js";

      apiModule.api.get("/users");
    `,
  },
];
// Step 2: Build import-export map
const importExportMap = buildImportExportMap(selectedFiles);
console.log("\n========== IMPORT EXPORT MAP ==========\n");

console.dir(importExportMap, { depth: null });

// Step 3: Resolve imported Axios instances
const result = resolveImportedAxiosInstances(selectedFiles, importExportMap);

console.log("\n========== NAMED AXIOS INSTANCES ==========\n");

console.dir(result, { depth: null });

// Step 4: Find User.js
const userFile = selectedFiles.find(
  (file) => file.path === "src/components/User.js",
);

// Step 5: Extract frontend requests
const requests = extractFrontendRequests(
  userFile.content,
  userFile.path,
  ".js",
  result,
);

console.log("\n========== FRONTEND REQUESTS ==========\n");

console.dir(requests, { depth: null });
