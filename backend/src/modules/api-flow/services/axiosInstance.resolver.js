import { parse } from "@babel/parser";
import {
  extractEnvironmentVariables,
  extractVariableDependencies,
  resolveVariableDependency,
  getMemberExpressionPath,
} from "../parsers/environment.parser.js";
function findImportedVariable(variableName, filePath, importExportMap) {
  const currentFile = importExportMap.find(
    (file) => file.filePath === filePath,
  );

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
  if (value.type === "TemplateLiteral") {
    let result = "";

    for (let index = 0; index < value.quasis.length; index++) {
      result +=
        value.quasis[index].value.cooked ?? value.quasis[index].value.raw;

      if (index < value.expressions.length) {
        const expressionValue = resolveBaseURL(
          value.expressions[index],
          environmentVariables,
          dependencies,
          importExportMap,
          filePath,
        );

        result += expressionValue ?? "";
      }
    }

    return result;
  }
  // String concatenation
  if (value.type === "BinaryExpression" && value.operator === "+") {
    const left = resolveBaseURL(
      value.left,
      environmentVariables,
      dependencies,
      importExportMap,
      filePath,
    );

    const right = resolveBaseURL(
      value.right,
      environmentVariables,
      dependencies,
      importExportMap,
      filePath,
    );

    if (left !== null && right !== null) {
      return left + right;
    }

    return null;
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
function getAxiosImportNames(filePath, importExportMap) {
  const fileRecord = importExportMap.find(
    (record) => record.filePath === filePath,
  );

  if (!fileRecord) return new Set();

  return new Set(
    fileRecord.imports
      .filter((item) => item.source === "axios")
      .flatMap((item) =>
        item.specifiers
          .filter(
            (specifier) =>
              specifier.type === "default" ||
              specifier.type === "namespace" ||
              (specifier.type === "named" && specifier.imported === "default"),
          )
          .map((specifier) => specifier.local),
      ),
  );
}
function extractAxiosInstances(
  sourceCode,
  filePath,
  environmentVariables = {},
  dependencies = [],
  importExportMap = [],
) {
  console.log("VITE_API_BASE_URL:", environmentVariables.VITE_API_BASE_URL);

  console.log(
    "AVAILABLE ENV VARIABLE NAMES:",
    Object.keys(environmentVariables),
  );
  const axiosImportNames = getAxiosImportNames(filePath, importExportMap);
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
      axiosImportNames.has(node.init.callee.object.name) &&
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

function findExportedAxiosInstance(
  filePath,
  exportName,
  selectedFiles,
  importExportMap,
  environmentVariables,
  dependencies,
  visited = new Set(),
) {
  const key = `${filePath}:${exportName}`;

  if (visited.has(key)) return null;

  visited.add(key);

  const fileRecord = importExportMap.find((item) => item.filePath === filePath);

  if (!fileRecord) return null;

  const matchingExport = fileRecord.exports.find(
    (item) => item.type === "named" && item.exported === exportName,
  );

  if (!matchingExport) return null;

  // Follow re-export to its original file
  if (matchingExport.source && matchingExport.resolvedPath) {
    return findExportedAxiosInstance(
      matchingExport.resolvedPath,
      matchingExport.local,
      selectedFiles,
      importExportMap,
      environmentVariables,
      dependencies,
      visited,
    );
  }

  // Find Axios instance in the original file
  const sourceFile = selectedFiles.find((item) => item.path === filePath);

  if (!sourceFile) return null;

  const instances = extractAxiosInstances(
    sourceFile.content,
    filePath,
    environmentVariables,
    dependencies,
    importExportMap,
  );

  return (
    instances.find(
      (instance) => instance.instanceName === matchingExport.local,
    ) || null
  );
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

          for (const exported of sourceFileRecord.exports) {
            if (exported.type !== "named") continue;

            const instance = findExportedAxiosInstance(
              resolvedExport.filePath,
              exported.exported,
              selectedFiles,
              importExportMap,
              environmentVariables,
              dependencies,
            );

            if (!instance) continue;

            importedInstances.push({
              instanceName: `${specifier.local}.${exported.exported}`,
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
