import { normalizePath } from "./importExport.resolver.js";
function createExecutionFlow(
  route,
  controllerCalls = [],
  serviceDetails = [],
  middlewareDetails = [],
  controllerDeclarations = [],
  importExportMap = [],
) {
  const handlers = route.handlers || [];
  const routeFileRecord = importExportMap.find(
    (record) =>
      normalizePath(record.filePath) === normalizePath(route.sourceFile),
  );
  const middlewares = middlewareDetails.filter((middleware) => {
    if (!handlers.slice(0, -1).includes(middleware.name)) {
      return false;
    }

    const importedMiddleware = routeFileRecord?.imports
      .flatMap((item) =>
        item.specifiers.map((specifier) => ({
          ...specifier,
          resolvedPath: item.resolvedPath,
        })),
      )
      .find((specifier) => specifier.local === middleware.name);

    const middlewarePath =
      importedMiddleware?.resolvedExport?.filePath ||
      importedMiddleware?.resolvedPath ||
      null;

    return (
      middlewarePath === null ||
      normalizePath(middleware.sourceFile) === normalizePath(middlewarePath)
    );
  });
  const controller = handlers.at(-1) || null;
  const controllerImport = route.controllerImports?.find(
    (item) => item.name === controller,
  );

  const importedController = routeFileRecord?.imports
    .flatMap((item) =>
      item.specifiers.map((specifier) => ({
        ...specifier,
        resolvedPath: item.resolvedPath,
      })),
    )
    .find(
      (specifier) =>
        specifier.local ===
        (controllerImport?.object || controllerImport?.name),
    );

  const importedControllerPath =
    importedController?.resolvedExport?.filePath ||
    importedController?.resolvedPath ||
    null;

  const matchedController = controllerDeclarations.find(
    (item) =>
      item.name === controller &&
      (importedControllerPath === null ||
        normalizePath(item.sourceFile) ===
          normalizePath(importedControllerPath)),
  );

  const controllerFound = Boolean(matchedController);
  const matchedControllerCalls = controllerCalls.filter(
    (call) =>
      call.controllerName === controller &&
      matchedController &&
      call.controllerSourceFile &&
      normalizePath(call.controllerSourceFile) ===
        normalizePath(matchedController.sourceFile),
  );

  const controllerServices = matchControllerServices(
    matchedControllerCalls,
    serviceDetails,
    importExportMap,
  );

  return {
    route: {
      method: route.method,
      path: route.path,
      sourceFile: route.sourceFile,
      line: route.line,
    },
    handlers: handlers.slice(0, -1),
    controller,
    controllerFound,
    controllerSourceFile: matchedController?.sourceFile || null,
    controllerLine: matchedController?.line ?? null,
    services: controllerServices,
    middlewares,
  };
}

function matchControllerServices(
  controllerCalls,
  serviceDetails,
  importExportMap = [],
) {
  return controllerCalls.map((controllerCall) => {
    const controllerFileRecord = importExportMap.find(
      (record) =>
        normalizePath(record.filePath) ===
        normalizePath(controllerCall.controllerSourceFile),
    );

    const importedService = controllerFileRecord?.imports
      .flatMap((item) =>
        item.specifiers.map((specifier) => ({
          ...specifier,
          resolvedPath: item.resolvedPath,
        })),
      )
      .find(
        (specifier) =>
          specifier.local === (controllerCall.object || controllerCall.method),
      );

    const servicePath =
      importedService?.resolvedExport?.filePath ||
      importedService?.resolvedPath ||
      null;

    const matchedService = serviceDetails.find(
      (service) =>
        service.functionName ===
          (controllerCall.importedName &&
          controllerCall.importedName !== "default"
            ? controllerCall.importedName
            : controllerCall.method) &&
        servicePath &&
        normalizePath(service.sourceFile) === normalizePath(servicePath),
    );

    return {
      ...controllerCall,
      service: matchedService || null,
      databaseCalls: matchedService?.databaseCalls || [],
    };
  });
}

export { createExecutionFlow, matchControllerServices };
