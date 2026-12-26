import { extractFrontendRequests } from "../parsers/frontendRequest.parser.js";
import { extractBackendRoutes } from "../parsers/backendRoutes.parser.js";
import { extractControllerCalls } from "../parsers/controller.parser.js";
import { extractServiceDetails } from "./service.parser.js";

import { matchEndpoints } from "./endpointMatcher.service.js";
import { createExecutionFlow } from "./executionTracer.service.js";
import { extractMiddlewareDetails } from "../parsers/middleware.parser.js";
import { extractMountRoutes } from "../parsers/mountRoutes.parser.js";
import {
  buildImportExportMap,
  resolveImportedConstants,
} from "./importExport.resolver.js";
import { resolveImportedAxiosInstances } from "./axiosInstance.resolver.js";

async function analyzeApiFlow(selectedFiles) {
  const importExportMap = buildImportExportMap(selectedFiles);
  const importedConstants = resolveImportedConstants(
  selectedFiles,
  importExportMap,
);

  const importedAxiosInstances = resolveImportedAxiosInstances(
    selectedFiles,
    importExportMap,
  );
  const frontendRequests = [];
  const backendRoutes = [];
  const mountRoutes = [];
  const importedRouters = [];
  const controllerCalls = [];
  const serviceDetails = [];
  const middlewareDetails = [];
  const controllerDeclarations = [];
  // Step 1: Process all selected files
  // Step 1: Process supported source files
  for (const file of selectedFiles) {
    const extension = "." + file.path.split(".").pop().toLowerCase();

    const isSupportedSourceFile = [".js", ".jsx", ".ts", ".tsx"].includes(
      extension,
    );

    // Skip non-JavaScript/TypeScript files
    if (!isSupportedSourceFile) continue;

    const mountResult = extractMountRoutes(file.content, file.path, extension);

    mountRoutes.push(...mountResult.mountRoutes);
    importedRouters.push(...mountResult.importedRouters);

    // Frontend request detection
    try {
      const requests = extractFrontendRequests(
        file.content,
        file.path,
        extension,
        importedAxiosInstances,
        importedConstants,
      );

      frontendRequests.push(...requests);
    } catch (error) {
      console.warn(`Frontend parsing skipped: ${file.path}`, error.message);
    }

    // Backend route detection
    try {
      const routes = extractBackendRoutes(file.content, file.path, extension);

      backendRoutes.push(...routes);
    } catch (error) {
      console.warn(`Backend parsing skipped: ${file.path}`, error.message);
    }

    const controllerResult = extractControllerCalls(
      file.content,
      file.path,
      extension,
    );

    controllerCalls.push(...controllerResult.serviceCalls);
    controllerDeclarations.push(...controllerResult.controllers);

    const services = extractServiceDetails(file.content, file.path, extension);

    const middlewares = extractMiddlewareDetails(
      file.content,
      file.path,
      extension,
    );

    middlewareDetails.push(...middlewares);
    serviceDetails.push(...services);
  }

  // Step 2: Match frontend requests with backend routes
  const mountedBackendRoutes = [];
  const mountedRouteSources = new Set();

  for (const mount of mountRoutes) {
    const importedRouter = importedRouters.find(
      (item) => item.routerName === mount.routerName,
    );

    if (!importedRouter) continue;

    const mountedRoutes = backendRoutes.filter(
      (route) => route.sourceFile === importedRouter.resolvedPath,
    );

    mountedRoutes.forEach((route) => {
      mountedRouteSources.add(route.sourceFile);

      const originalPath = route.originalPath ?? route.path;

      const mountedPath = `${mount.prefix}/${originalPath}`
        .replace(/\/+/g, "/")
        .replace(/\/$/, "");

      mountedBackendRoutes.push({
        ...route,
        originalPath,
        path: mountedPath,
      });
    });
  }

  const unmountedRoutes = backendRoutes.filter(
    (route) => !mountedRouteSources.has(route.sourceFile),
  );

  const finalBackendRoutes = [...mountedBackendRoutes, ...unmountedRoutes];

  // Match frontend requests with final backend routes
  const matchedEndpoints = matchEndpoints(frontendRequests, finalBackendRoutes);
console.log("FRONTEND REQUESTS:", frontendRequests);
console.log("BACKEND ROUTES:", finalBackendRoutes);
console.log("MOUNT ROUTES:", mountRoutes);
  // Step 3: Create execution flows
  const executionFlows = matchedEndpoints.map((match) => {
    if (!match.matched) {
      return {
        frontendRequest: match.frontendRequest,
        matched: false,
        executionFlow: null,
      };
    }

    const executionFlow = match.matchedRoutes.map((route) => {
      return createExecutionFlow(
        route,
        controllerCalls,
        serviceDetails,
        middlewareDetails,
        controllerDeclarations,
        importExportMap,
      );
    });

    return {
      frontendRequest: match.frontendRequest,
      matched: true,
      executionFlow,
    };
  });

  // Step 4: Return final result
  return {
    totalRequests: frontendRequests.length,
    totalRoutes: backendRoutes.length,
    totalMatched: matchedEndpoints.filter((match) => match.matched).length,
    executionFlows,
    serviceDetails,
  };
}

export { analyzeApiFlow };
