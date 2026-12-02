import { parse, parseExpression } from "@babel/parser";
function extractUrl(argument, sourceCode, visited = new Set()) {
  if (!argument) {
    return null;
  }

  console.log("URL ARGUMENT:", {
    type: argument.type,
    name: argument.name,
    value: argument.value,
  });

  if (argument.type === "StringLiteral") {
    return argument.value;
  }

  if (argument.type === "TemplateLiteral") {
    const parts = [];

    argument.quasis.forEach((quasi, index) => {
      parts.push(quasi.value.cooked ?? quasi.value.raw);

      if (index < argument.expressions.length) {
        const expression = argument.expressions[index];

        parts.push(
          "${" + sourceCode.slice(expression.start, expression.end) + "}",
        );
      }
    });

    return parts.join("");
  }

  if (argument.type === "BinaryExpression" && argument.operator === "+") {
    const left = extractUrl(argument.left, sourceCode, visited);
    const right = extractUrl(argument.right, sourceCode, visited);

    if (left !== null && right !== null) {
      return left + right;
    }

    return null;
  }

  if (argument.type === "Identifier") {
    const variableName = argument.name;

    console.log("Resolving URL variable:", variableName);

    if (visited.has(variableName)) {
      return null;
    }

    visited.add(variableName);

    const variableRegex = new RegExp(
      `\\b(?:const|let|var)\\s+${variableName}\\s*=\\s*([^;\\n]+)`,
    );

    const match = sourceCode.match(variableRegex);

    console.log("Variable declaration found:", match?.[1]);

    if (match) {
      const variableValue = match[1].trim();

      const variableAst = parse(variableValue, {
        sourceType: "unambiguous",
      });
      console.log("VARIABLE VALUE RAW:", JSON.stringify(variableValue));

      console.log("PARSED AST BODY:", variableAst.program?.body);

      console.log("FIRST BODY NODE:", variableAst.program?.body?.[0]);

      const variableExpression = parseExpression(variableValue);

      console.log("VARIABLE EXPRESSION:", variableExpression);

      const resolvedUrl = extractUrl(variableExpression, sourceCode, visited);

      console.log("FINAL RESOLVED URL:", resolvedUrl);

      return resolvedUrl;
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
) {
  console.log("FRONTEND REQUEST PARSER RUNNING:", filePath);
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

    console.log("AXIOS INSTANCE MATCHED:", {
      currentFile: filePath,
      instance,
    });
  }
}
 console.log("CURRENT FILE PATH:", filePath);

console.log(
  "ALL IMPORTED AXIOS INSTANCES:",
  importedAxiosInstances.map((instance) => ({
    instanceName: instance.instanceName,
    importedIn: instance.importedIn,
    sourceFile: instance.sourceFile,
  })),
);

console.log(
  "MATCHED AXIOS INSTANCES:",
  [...importedInstanceMap.entries()],
);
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

  if (apiImports.length > 0) {
    console.log("API IMPORTS:", filePath, JSON.stringify(apiImports, null, 2));
  }

  // console.log("DETECTED AXIOS INSTANCES:", [...axiosInstances]);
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
          console.log("FETCH SOURCE FILE:", filePath);
          console.log("FETCH ARGUMENT:", node.arguments[0]);
          return extractUrl(node.arguments[0], sourceCode);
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
          const requestUrl = extractUrl(node.arguments[0], sourceCode);
console.log("AXIOS REQUEST DEBUG:", {
  filePath,
  method,
  argumentType: node.arguments[0]?.type,
  requestUrl,
});
          const axiosInstance =
            axiosInstances.get(objectName) ||
            importedInstanceMap.get(objectName);
          const baseURL = axiosInstance?.baseURL;

          let finalUrl = requestUrl;

          if (baseURL && requestUrl && !/^https?:\/\//i.test(requestUrl)) {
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
