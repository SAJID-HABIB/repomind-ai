import { parse } from "@babel/parser";
import {
  extractEnvironmentVariables,
  extractVariableDependencies,
  resolveVariableDependency,
  getMemberExpressionPath,
} from "../parsers/environment.parser.js";
function findImportedVariable(variableName, filePath, importExportMap) {
  const currentFile = importExportMap.find((file) => file.filePath === filePath);

  if (!currentFile) return null;

  const importedVariable = currentFile.imports
    ?.flatMap((item) => item.specifiers || [])
    .find((specifier) => specifier.local === variableName);

  if (!importedVariable?.resolvedExport) return null;

  return importedVariable.resolvedExport;
}
function resolveBaseURL(
  value,
  environmentVariables,
  dependencies,
  importExportMap,
  filePath,
) {
  if (!value) return null;

  // Direct string
  if (value.type === "StringLiteral") {
    return value.value;
  }

  // Environment reference
  if (
    value.type === "MemberExpression" ||
    value.type === "OptionalMemberExpression"
  ) {
    const reference = getMemberExpressionPath(value);

    if (
      reference?.startsWith("import.meta.env.") ||
      reference?.startsWith("process.env.")
    ) {
      const variableName = reference.split(".").pop();

      return environmentVariables[variableName] ?? null;
    }
  }

  // Imported variable
  if (value.type === "Identifier") {
    const importedVariable = findImportedVariable(
      value.name,
      filePath,
      importExportMap,
    );

    if (importedVariable) {
      const dependency = dependencies.find(
        (item) =>
          item.variableName === importedVariable.local &&
          item.sourceFile === importedVariable.filePath,
      );

      if (dependency?.dependencyType === "static") {
        return dependency.value;
      }
    }

    // Same-file variable fallback
    return resolveVariableDependency(
      value.name,
      dependencies,
      environmentVariables,
    );
  }

  return null;
}
function extractAxiosInstances(
  sourceCode,
  filePath,
  environmentVariables = {},
  dependencies = [],
   importExportMap = [],
) {
  const ast = parse(sourceCode, {
    sourceType: "unambiguous",
    plugins: ["jsx", "typescript"],
  });
  const instances = [];
  function visit(node) {
    if (!node || typeof node !== "object") {
      return;
    }
    if (
      node.type === "VariableDeclarator" &&
      node.id?.type === "Identifier" &&
      node.init?.type === "CallExpression" &&
      node.init.callee?.type === "MemberExpression" &&
      node.init.callee.object?.type === "Identifier" &&
      node.init.callee.object.name === "axios" &&
      node.init.callee.property?.name === "create"
    ) {
      const config = node.init.arguments[0];
      let baseURL = null;
      if (config?.type === "ObjectExpression") {
        const baseURLProperty = config.properties.find(
          (property) =>
            property.type === "ObjectProperty" &&
            property.key.name === "baseURL",
        );
        if (baseURLProperty) {
          baseURL = resolveBaseURL(
            baseURLProperty.value,
            environmentVariables,
            dependencies,
            importExportMap,
            filePath,
          );
        }
      }
      instances.push({
        instanceName: node.id.name,
        baseURL,
        sourceFile: filePath,
      });
    }
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (Array.isArray(value)) {
        value.forEach(visit);
      } else if (value && typeof value === "object") {
        visit(value);
      }
    }
  }
  visit(ast.program);
  return instances;
}

function resolveImportedAxiosInstances(selectedFiles, importExportMap) {
  const importedInstances = [];
  const environmentVariables = extractEnvironmentVariables(selectedFiles);

  const dependencies = extractVariableDependencies(selectedFiles);
  for (const file of importExportMap) {
    for (const imported of file.imports) {
      console.log("Current file:", file.filePath);
      console.log("Imported module:", imported.source);
      console.log("Resolved path:", imported.resolvedPath);

      for (const specifier of imported.specifiers) {
        const resolvedExport = specifier.resolvedExport;
        if (resolvedExport?.type === "namespace") {
          const sourceFileRecord = importExportMap.find(
            (item) => item.filePath === resolvedExport.filePath,
          );

          if (!sourceFileRecord) continue;

          const axiosInstances = extractAxiosInstances(
            selectedFiles.find((item) => item.path === resolvedExport.filePath)
              ?.content || "",
            resolvedExport.filePath,
            environmentVariables,
            dependencies,
            importExportMap,
          );

          for (const instance of axiosInstances) {
            const matchingExport = sourceFileRecord.exports.find(
              (item) =>
                item.type === "named" && item.local === instance.instanceName,
            );

            if (!matchingExport) continue;

            importedInstances.push({
              instanceName: `${specifier.local}.${matchingExport.exported}`,
              originalInstanceName: instance.instanceName,
              baseURL: instance.baseURL,
              sourceFile: instance.sourceFile,
              importedIn: file.filePath,
            });
          }

          continue;
        }

        if (!resolvedExport) continue;
        const exportName =
          resolvedExport.type === "namespace" ? null : resolvedExport.local;
        const axiosInstance = extractAxiosInstances(
          selectedFiles.find((item) => item.path === resolvedExport.filePath)
            ?.content || "",
          resolvedExport.filePath,
          environmentVariables,
          dependencies,
          importExportMap,
        );
        const matchingInstance = axiosInstance.find(
          (instance) =>
            exportName === null || instance.instanceName === exportName,
        );

        if (!matchingInstance) continue;
        importedInstances.push({
          instanceName: specifier.local,
          originalInstanceName: matchingInstance.instanceName,
          baseURL: matchingInstance.baseURL,
          sourceFile: matchingInstance.sourceFile,
          importedIn: file.filePath,
        });
      }
    }
  }

  return importedInstances;
}

export { extractAxiosInstances, resolveImportedAxiosInstances };
