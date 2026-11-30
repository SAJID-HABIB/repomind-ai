import { parse } from "@babel/parser";

function isSensitiveKey(key) {
  return /(SECRET|PASSWORD|TOKEN|API_KEY|PRIVATE_KEY|CREDENTIAL)/i.test(key);
}

function extractStaticValue(node) {
  if (node?.type === "StringLiteral") {
    return node.value;
  }

  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0].value.cooked;
  }

  return null;
}

function extractEnvironmentVariables(selectedFiles) {
  const environmentVariables = {};

  for (const file of selectedFiles) {
    const lines = file.content.split("\n");

    // Detect KEY=VALUE configuration from file content
    for (const line of lines) {
      const trimmedLine = line.trim();

      if (!trimmedLine || trimmedLine.startsWith("#")) {
        continue;
      }

      const match = trimmedLine.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);

      if (!match) continue;

      const [, key, rawValue] = match;

      if (isSensitiveKey(key)) continue;

      if (!/(API|BASE|BACKEND|SERVER|URL|HOST|ORIGIN)/i.test(key)) {
        continue;
      }

      environmentVariables[key] = rawValue.trim().replace(/^["']|["']$/g, "");
    }

    // Detect static URL configuration in JS/TS files
    try {
      const ast = parse(file.content, {
        sourceType: "unambiguous",
        plugins: ["jsx", "typescript"],
      });

      function visit(node) {
        if (!node || typeof node !== "object") return;

        if (
          node.type === "VariableDeclarator" &&
          node.id?.type === "Identifier"
        ) {
          const key = node.id.name;
          const value = extractStaticValue(node.init);

          if (
            value !== null &&
            !isSensitiveKey(key) &&
            /(API|BASE|BACKEND|SERVER|URL|HOST|ORIGIN)/i.test(key)
          ) {
            environmentVariables[key] = value;
          }
        }

        for (const value of Object.values(node)) {
          if (Array.isArray(value)) {
            value.forEach(visit);
          } else if (value && typeof value === "object") {
            visit(value);
          }
        }
      }

      visit(ast.program);
    } catch {
      // Non-JavaScript configuration files may not be valid JS.
    }
  }

  return environmentVariables;
}

function getMemberExpressionPath(node) {
  if (!node) return null;

  if (node.type === "Identifier") {
    return node.name;
  }

  if (node.type === "MetaProperty") {
    return `${node.meta.name}.${node.property.name}`;
  }

  if (
    node.type === "MemberExpression" ||
    node.type === "OptionalMemberExpression"
  ) {
    const objectPath = getMemberExpressionPath(node.object);

    const propertyName = node.computed
      ? node.property.value
      : node.property.name;

    if (!objectPath || !propertyName) return null;

    return `${objectPath}.${propertyName}`;
  }

  return null;
}

function extractEnvironmentReferences(selectedFiles) {
  const references = [];

  for (const file of selectedFiles) {
    try {
      const ast = parse(file.content, {
        sourceType: "unambiguous",
        plugins: ["jsx", "typescript"],
      });

      function visit(node) {
        if (!node || typeof node !== "object") return;

        if (
          node.type === "MemberExpression" ||
          node.type === "OptionalMemberExpression"
        ) {
          const referencePath = getMemberExpressionPath(node);

          if (
            referencePath?.startsWith("import.meta.env.") ||
            referencePath?.startsWith("process.env.")
          ) {
            references.push({
              reference: referencePath,
              variableName: referencePath.split(".").pop(),
              sourceFile: file.path,
              line: node.loc?.start.line ?? null,
            });
          }
        }

        for (const value of Object.values(node)) {
          if (Array.isArray(value)) {
            value.forEach(visit);
          } else if (value && typeof value === "object") {
            visit(value);
          }
        }
      }

      visit(ast.program);
    } catch {
      // Ignore files that cannot be parsed as JavaScript/TypeScript.
    }
  }

  return references;
}

function resolveEnvironmentReferences(references, environmentVariables) {
  return references.map((item) => {
    const value = environmentVariables[item.variableName] ?? null;

    return {
      ...item,
      resolved: value !== null,
      value,
    };
  });
}

function extractVariableDependencies(selectedFiles) {
  const dependencies = [];

  for (const file of selectedFiles) {
    try {
      const ast = parse(file.content, {
        sourceType: "unambiguous",
        plugins: ["jsx", "typescript"],
      });

      function visit(node) {
        if (!node || typeof node !== "object") return;

        if (
          node.type === "VariableDeclarator" &&
          node.id?.type === "Identifier"
        ) {
          const variableName = node.id.name;
          const init = node.init;
          if (
            init?.type === "StringLiteral" ||
            (init?.type === "TemplateLiteral" && init.expressions.length === 0)
          ) {
            dependencies.push({
              variableName,
              dependencyType: "static",
              value: extractStaticValue(init),
              sourceFile: file.path,
              line: node.loc?.start.line ?? null,
            });
          }
          if (init?.type === "Identifier") {
            dependencies.push({
              variableName,
              dependencyType: "variable",
              dependencyName: init.name,
              sourceFile: file.path,
              line: node.loc?.start.line ?? null,
            });
          }

          if (
            init?.type === "MemberExpression" ||
            init?.type === "OptionalMemberExpression"
          ) {
            const reference = getMemberExpressionPath(init);

            if (
              reference?.startsWith("import.meta.env.") ||
              reference?.startsWith("process.env.")
            ) {
              dependencies.push({
                variableName,
                dependencyType: "environment",
                dependencyName: reference.split(".").pop(),
                reference,
                sourceFile: file.path,
                line: node.loc?.start.line ?? null,
              });
            }
          }
        }

        for (const value of Object.values(node)) {
          if (Array.isArray(value)) {
            value.forEach(visit);
          } else if (value && typeof value === "object") {
            visit(value);
          }
        }
      }

      visit(ast.program);
    } catch {
      // Ignore files that cannot be parsed.
    }
  }

  return dependencies;
}

function resolveVariableDependency(
  variableName,
  dependencies,
  environmentVariables,
  visited = new Set(),
) {
  // Prevent circular dependencies
  if (visited.has(variableName)) {
    return null;
  }

  visited.add(variableName);

  const dependency = dependencies.find(
    (item) => item.variableName === variableName,
  );

  if (!dependency) {
    return null;
  }
  // Resolve static string value
  if (dependency.dependencyType === "static") {
    return dependency.value;
  }
  // Resolve environment variable
  if (dependency.dependencyType === "environment") {
    return environmentVariables[dependency.dependencyName] ?? null;
  }

  // Resolve another variable
  if (dependency.dependencyType === "variable") {
    return resolveVariableDependency(
      dependency.dependencyName,
      dependencies,
      environmentVariables,
      visited,
    );
  }

  return null;
}

export {
  extractEnvironmentVariables,
  extractEnvironmentReferences,
  resolveEnvironmentReferences,
  extractVariableDependencies,
  resolveVariableDependency,
  getMemberExpressionPath,
};
