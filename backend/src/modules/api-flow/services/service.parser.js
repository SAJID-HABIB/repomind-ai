import { parse } from "@babel/parser";

function extractServiceDetails(sourceCode, filePath, extension) {
  const plugins = [];

  if ([".ts", ".tsx"].includes(extension)) {
    plugins.push("typescript");
  }

  if ([".jsx", ".tsx"].includes(extension)) {
    plugins.push("jsx");
  }

  const ast = parse(sourceCode, {
    sourceType: "unambiguous",
    plugins,
  });
  const serviceDetails = [];
  const databaseMethods = [
    "find",
    "findOne",
    "findById",
    "create",
    "insertMany",
    "updateOne",
    "updateMany",
    "findOneAndUpdate",
    "findByIdAndUpdate",
    "deleteOne",
    "deleteMany",
    "findOneAndDelete",
    "findByIdAndDelete",
    "countDocuments",
    "aggregate",
  ];
  const modelIdentifiers = new Set();
  const visited = new WeakSet();
  let currentFunction = null;
  let currentClass = null;
  function visit(node) {
    if (!node || typeof node !== "object") {
      return;
    }
    if (visited.has(node)) {
      return;
    }
    visited.add(node);
    if (
      node.type === "ImportDeclaration" &&
      /(^|\/)models?(\/|$)|\.model\.[a-z0-9]+$/i.test(node.source.value)
    ) {
      node.specifiers.forEach((specifier) => {
        if (specifier.local?.name) {
          modelIdentifiers.add(specifier.local.name);
        }
      });
    }
    let previousFunction = currentFunction;
    let enteredFunction = false;
    const previousClass = currentClass;
    let enteredClass = false;

    if (node.type === "ClassDeclaration") {
      currentClass = node.id?.name || null;
      enteredClass = true;
    }
    if (node.type === "FunctionDeclaration" && !currentFunction) {
      currentFunction = {
        className: currentClass,
        functionName: node.id?.name,
        sourceFile: filePath,
        line: node.loc?.start.line,
        databaseCalls: [],
      };
      serviceDetails.push(currentFunction);
      enteredFunction = true;
    }
    if (
      node.type === "VariableDeclarator" &&
      ["ArrowFunctionExpression", "FunctionExpression"].includes(
        node.init?.type,
      ) &&
      !currentFunction
    ) {
      currentFunction = {
        className: currentClass,
        functionName: node.id?.name,
        sourceFile: filePath,
        line: node.init?.loc?.start.line,
        databaseCalls: [],
      };
      serviceDetails.push(currentFunction);
      enteredFunction = true;
    }
    if (
      ["ClassMethod", "ClassPrivateMethod"].includes(node.type) &&
      !currentFunction
    ) {
      currentFunction = {
        className: currentClass,
        functionName: node.key?.name,
        sourceFile: filePath,
        line: node.loc?.start.line,
        databaseCalls: [],
      };

      serviceDetails.push(currentFunction);
      enteredFunction = true;
    }
    if (node.type === "ObjectMethod" && !currentFunction) {
      currentFunction = {
        className: currentClass,
        functionName: node.key?.name,
        sourceFile: filePath,
        line: node.loc?.start.line,
        databaseCalls: [],
      };

      serviceDetails.push(currentFunction);
      enteredFunction = true;
    }

    if (
      node.type === "ObjectProperty" &&
      ["ArrowFunctionExpression", "FunctionExpression"].includes(
        node.value?.type,
      ) &&
      !currentFunction
    ) {
      currentFunction = {
        className: currentClass,
        functionName: node.key?.name,
        sourceFile: filePath,
        line: node.loc?.start.line,
        databaseCalls: [],
      };

      serviceDetails.push(currentFunction);
      enteredFunction = true;
    }
    if (
      node.type === "CallExpression" &&
      node.callee.type === "MemberExpression" &&
      node.callee.object.type === "Identifier" &&
      node.callee.property.type === "Identifier" &&
      databaseMethods.includes(node.callee.property.name) &&
      modelIdentifiers.has(node.callee.object.name) &&
      currentFunction
    ) {
      currentFunction.databaseCalls.push({
        model: node.callee.object.name,
        method: node.callee.property.name,
        line: node.loc?.start.line,
      });
    }
    for (const key of Object.keys(node)) {
      if (
        key === "loc" ||
        key === "start" ||
        key === "end" ||
        key === "extra" ||
        key.includes("Comments")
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
      } else if (value && typeof value.type === "string") {
        visit(value);
      }
    }
    if (enteredFunction) {
      currentFunction = previousFunction;
    }
    if (enteredClass) currentClass = previousClass;
  }
  visit(ast.program);
  return serviceDetails;
}

export { extractServiceDetails };
