import { parse, parseExpression } from "@babel/parser";
function extractUrl(
  argument,
  sourceCode,
  visited = new Set(),
  importedConstants = [],
  filePath = "",
) {
  if (!argument) {
    return null;
  }

  if (argument.type === "StringLiteral") {
    return argument.value;
  }

  if (argument.type === "TemplateLiteral") {
    let url = "";

    argument.quasis.forEach((quasi, index) => {
      url += quasi.value.cooked ?? quasi.value.raw;

      if (index < argument.expressions.length) {
        // Ignore a dynamic base URL, but preserve dynamic path parameters.
        const isBaseUrl = /^https?:\/\/[^/]+\/?$/.test(url) || url === "";

        if (!isBaseUrl && url.includes("/")) {
          url += ":param";
        }
      }
    });

    return url.trim() || null;
  }

  if (argument.type === "BinaryExpression" && argument.operator === "+") {
    const left = extractUrl(
      argument.left,
      sourceCode,
      visited,
      importedConstants,
      filePath,
    );

    const right = extractUrl(
      argument.right,
      sourceCode,
      visited,
      importedConstants,
      filePath,
    );

    if (left !== null && right !== null) {
      return left + right;
    }

    return null;
  }

  if (argument.type === "Identifier") {
    const variableName = argument.name;

    if (visited.has(variableName)) {
      return null;
    }

    visited.add(variableName);

    // Resolve imported constants first.
    const importedConstant = importedConstants.find(
      (item) => item.importedIn === filePath && item.localName === variableName,
    );

    if (importedConstant) {
      return importedConstant.value;
    }

    // Resolve locally declared constants.
    const variableRegex = new RegExp(
      `\\b(?:const|let|var)\\s+${variableName}\\s*=\\s*([^;\\n]+)`,
    );

    const match = sourceCode.match(variableRegex);

    if (match) {
      const variableValue = match[1].trim();

      try {
        const variableExpression = parseExpression(variableValue);

        return extractUrl(
          variableExpression,
          sourceCode,
          visited,
          importedConstants,
          filePath,
        );
      } catch {
        return null;
      }
    }

    return null;
  }

  return null;
}

function extractFrontendRequests(
  sourceCode,
  filePath,
  extension,
  importedAxiosInstances = [],
  importedConstants = [],
) {
  // Normalize file path
  const normalizedFilePath = filePath.replace(/\\/g, "/").toLowerCase();

  // Ignore backend implementation files
  if (/(^|\/)(backend|server)\/src\//.test(normalizedFilePath)) {
    return [];
  }

  const plugins = [];

  if ([".ts", ".tsx"].includes(extension)) {
    plugins.push("typescript");
  }

  if ([".jsx", ".tsx"].includes(extension)) {
    plugins.push("jsx");
  }

  let ast;

  try {
    ast = parse(sourceCode, {
      sourceType: "unambiguous",
      plugins,
    });
  } catch (error) {
    const location = error.loc
      ? ` at line ${error.loc.line}, column ${error.loc.column}`
      : "";

    throw new Error(
      `Failed to parse ${filePath}${location}: ${error.message}`,
      { cause: error },
    );
  }

  // Keep all your remaining existing code here.

  const requests = [];
  const axiosInstances = new Map();

  function collectAxiosInstances(node) {
    if (
      node.type === "VariableDeclarator" &&
      node.id.type === "Identifier" &&
      node.init?.type === "CallExpression" &&
      node.init.callee.type === "MemberExpression" &&
      node.init.callee.object.type === "Identifier" &&
      node.init.callee.object.name === "axios" &&
      node.init.callee.property.name === "create"
    ) {
      const config = node.init.arguments[0];

      let baseURL = null;

      if (config?.type === "ObjectExpression") {
        const baseURLProperty = config.properties.find(
          (property) =>
            property.type === "ObjectProperty" &&
            (property.key.name === "baseURL" ||
              property.key.value === "baseURL"),
        );

        if (baseURLProperty?.value?.type === "StringLiteral") {
          baseURL = baseURLProperty.value.value;
        }
      }

      axiosInstances.set(node.id.name, {
        instanceName: node.id.name,
        baseURL,
      });
    }

    for (const key of Object.keys(node)) {
      if (
        [
          "loc",
          "start",
          "end",
          "extra",
          "comments",
          "leadingComments",
          "trailingComments",
          "innerComments",
        ].includes(key)
      ) {
        continue;
      }

      const value = node[key];

      if (Array.isArray(value)) {
        value.forEach((child) => {
          if (child && typeof child.type === "string") {
            collectAxiosInstances(child);
          }
        });
      } else if (
        value &&
        typeof value === "object" &&
        typeof value.type === "string"
      ) {
        collectAxiosInstances(value);
      }
    }
  }

  collectAxiosInstances(ast.program);
  const importedInstanceMap = new Map();

  for (const instance of importedAxiosInstances) {
    if (instance.importedIn === filePath) {
      importedInstanceMap.set(instance.instanceName, instance);
    }
  }
  const apiImports = ast.program.body
    .filter(
      (node) =>
        node.type === "ImportDeclaration" &&
        (node.source.value.includes("services/api") ||
          node.source.value.includes("api.js") ||
          node.source.value.includes("api")),
    )
    .map((node) => ({
      source: node.source.value,
      imports: node.specifiers.map((specifier) => ({
        local: specifier.local.name,
        imported:
          specifier.type === "ImportSpecifier"
            ? specifier.imported.name
            : "default",
      })),
    }));

  const visited = new WeakSet();
  function visit(node) {
    if (!node || typeof node !== "object") {
      return;
    }
    if (visited.has(node)) {
      return;
    }
    visited.add(node);
    if (
      node.type === "CallExpression" &&
      node.callee.type === "Identifier" &&
      node.callee.name === "fetch"
    ) {
      const fetchOptions = node.arguments[1];

      const methodProperty =
        fetchOptions?.type === "ObjectExpression"
          ? fetchOptions.properties.find(
              (property) =>
                property.type === "ObjectProperty" &&
                property.key.name === "method",
            )
          : null;

      const method =
        methodProperty?.value?.type === "StringLiteral"
          ? methodProperty.value.value.toUpperCase()
          : "GET";

      requests.push({
        method,
        url: (() => {
          return extractUrl(
            node.arguments[0],
            sourceCode,
            new Set(),
            importedConstants,
            filePath,
          );
        })(),
        requestType: "fetch",
        sourceFile: filePath,
        line: node.loc?.start.line,
      });
    }
    if (
      node.type === "CallExpression" &&
      node.callee?.type === "MemberExpression"
    ) {
      function getObjectName(object) {
        if (object.type === "Identifier") {
          return object.name;
        }

        if (object.type === "MemberExpression") {
          const parentName = getObjectName(object.object);

          const propertyName = object.computed
            ? object.property.value
            : object.property.name;

          return parentName ? `${parentName}.${propertyName}` : null;
        }

        return null;
      }

      const objectName = getObjectName(node.callee.object);

      const methodName = node.callee.computed
        ? node.callee.property?.value
        : node.callee.property?.name;

      const supportedMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];

      if (objectName && supportedMethods.includes(methodName?.toUpperCase())) {
        const method = methodName.toUpperCase();

        const isAxios =
          objectName === "axios" ||
          axiosInstances.has(objectName) ||
          importedInstanceMap.has(objectName);

        if (isAxios) {
          const requestUrl = extractUrl(
            node.arguments[0],
            sourceCode,
            new Set(),
            importedConstants,
            filePath,
          );
          const axiosInstance =
            axiosInstances.get(objectName) ||
            importedInstanceMap.get(objectName);
          const baseURL = axiosInstance?.baseURL;

          let finalUrl = requestUrl;

          if (baseURL && !/^https?:\/\//i.test(requestUrl || "")) {
            finalUrl = `${baseURL.replace(/\/+$/, "")}/${requestUrl.replace(/^\/+/, "")}`;
          }

          requests.push({
            method,
            url: finalUrl,
            requestType: "axios",
            sourceFile: filePath,
            line: node.loc?.start.line,
          });
        }
      }
    }
    for (const key of Object.keys(node)) {
      // Skip Babel metadata
      if (
        [
          "loc",
          "start",
          "end",
          "extra",
          "comments",
          "leadingComments",
          "trailingComments",
          "innerComments",
        ].includes(key)
      ) {
        continue;
      }

      const value = node[key];

      if (Array.isArray(value)) {
        value.forEach((child) => {
          if (child && typeof child.type === "string") {
            visit(child);
          }
        });
      } else if (
        value &&
        typeof value === "object" &&
        typeof value.type === "string"
      ) {
        visit(value);
      }
    }
  }
  visit(ast.program);
  return requests;
}

export { extractFrontendRequests };
