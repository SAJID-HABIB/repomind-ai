import path from "node:path";
import { resolveLocalDependency } from "./dependency.service.js";
import { resolveClassInheritance } from "./classInheritance.service.js";
import {
  buildDependencyGraph,
  detectCircularDependencies,
} from "./dependencyGraph.service.js";
import {
  supportedExtensions,
  ignoredDirectories,
} from "../constants/analyzer.constants.js";
import { analyzeJavaScriptSource } from "../parsers/javascript.parser.js";

async function analyzeSelectedFiles(selectedFiles) {
  if (!Array.isArray(selectedFiles) || selectedFiles.length === 0) {
    throw new Error("No files were provided for analysis.");
  }
  const MAX_FILES = 500;
  const MAX_FILE_SIZE = 1024 * 1024;
  const MAX_TOTAL_SIZE = 8 * 1024 * 1024;

  if (selectedFiles.length > MAX_FILES) {
    throw new Error("Maximum 500 source files are allowed.");
  }

  let totalSize = 0;

  for (const file of selectedFiles) {
    if (typeof file?.content !== "string") {
      continue;
    }

    const fileSize = Buffer.byteLength(file.content, "utf8");

    if (fileSize > MAX_FILE_SIZE) {
      throw new Error(
        `File exceeds the 1 MB limit: ${file.path || "Unknown file"}`,
      );
    }

    totalSize += fileSize;

    if (totalSize > MAX_TOTAL_SIZE) {
      throw new Error("Selected source files exceed the 8 MB limit.");
    }
  }
  const files = [];
  const languageCounts = {};
  for (const selectedFile of selectedFiles) {
    const relativePath = selectedFile.path;
    const sourceCode = selectedFile.content;
    if (typeof relativePath !== "string" || typeof sourceCode !== "string") {
      continue;
    }
    const normalizedPath = relativePath.replaceAll("\\", "/");
    const pathParts = normalizedPath.split("/");
    if (
      pathParts.some(
        (part) =>
          part === ".." ||
          part === "node_modules" ||
          part === ".git" ||
          part === "dist" ||
          part === "build" ||
          part === "coverage" ||
          part === ".next" ||
          part === ".venv" ||
          part === "venv" ||
          part === "__pycache__",
      )
    ) {
      continue;
    }
    const extension = path.extname(normalizedPath).toLowerCase();
    const language = supportedExtensions[extension];
    if (!language) {
      continue;
    }
    const fileResult = {
      file: normalizedPath,
      extension,
      language,
    };
    const javascriptExtensions = [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"];
    if (javascriptExtensions.includes(extension)) {
      try {
        const structure = analyzeJavaScriptSource(sourceCode, extension);
        Object.assign(fileResult, structure);
      } catch (error) {
        fileResult.analysisError = error.message;
      }
    }
    files.push(fileResult);
    languageCounts[language] = (languageCounts[language] || 0) + 1;
  }
  if (files.length === 0) {
    throw new Error("No supported files were found for analysis.");
  }
  const filePaths = new Set(files.map((file) => file.file));

for (const file of files) {
  file.dependencies = [];

  if (!Array.isArray(file.imports)) {
    continue;
  }

  for (const importSource of file.imports) {
    const dependency = resolveLocalDependency(
      file.file,
      importSource,
      filePaths,
    );

    if (dependency && !file.dependencies.includes(dependency)) {
      file.dependencies.push(dependency);
    }
  }
}
  resolveClassInheritance(files);
  const { nodes, edges } = buildDependencyGraph(files);

  const circularDependencies = detectCircularDependencies(nodes, edges);
  return {
    totalFiles: files.length,
    languageCounts,
    files,
    sourceFiles: selectedFiles,
    circularDependencies,
  };
}

export { analyzeSelectedFiles };
