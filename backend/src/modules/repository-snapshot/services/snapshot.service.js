import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

const snapshotDirectory = path.resolve(
  currentDirectory,
  "../../../../storage/snapshots",
);

async function createRepositorySnapshot(analysisResult) {
  const { rootPath, files, sourceFiles, repositoryName } = analysisResult;
  if (!Array.isArray(files)) {
    throw new Error("Invalid repository analysis result.");
  }

  const isBrowserSelection = Array.isArray(sourceFiles);

  if (!rootPath && !isBrowserSelection) {
    throw new Error("Repository source is missing.");
  }

  const absoluteRootPath = rootPath ? path.resolve(rootPath) : null;

  const repositoryIdentity = absoluteRootPath
    ? absoluteRootPath
    : `browser:${repositoryName}`;

  const repositoryId = createHash("sha256")
    .update(repositoryIdentity)
    .digest("hex")
    .slice(0, 16);
  const snapshotFile = path.join(
    snapshotDirectory,
    `repository-${repositoryId}.json`,
  );

  let previousSnapshot = null;

  try {
    const previousData = await readFile(snapshotFile, "utf-8");
    previousSnapshot = JSON.parse(previousData);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  const snapshotFiles = {};

  const sourceFilesMap = new Map(
    (sourceFiles || []).map((sourceFile) => [
      sourceFile.path.replaceAll("\\", "/"),
      sourceFile.content,
    ]),
  );

  for (const file of files) {
    let normalizedPath;
    let content;

    if (absoluteRootPath) {
      const absoluteFilePath = path.resolve(absoluteRootPath, file.file);

      const relativePath = path.relative(absoluteRootPath, absoluteFilePath);

      if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
        throw new Error(`File outside repository: ${file.file}`);
      }

      normalizedPath = relativePath.split(path.sep).join("/");
      content = await readFile(absoluteFilePath);
    } else {
      normalizedPath = file.file.replaceAll("\\", "/");
      content = sourceFilesMap.get(normalizedPath);

      if (typeof content !== "string") continue;
    }

    const fileHash = createHash("sha256").update(content).digest("hex");

    snapshotFiles[normalizedPath] = {
      hash: fileHash,
      language: file.language,
    };
  }

  const currentSnapshot = {
    repositoryId,
    repositoryName,
    rootPath: absoluteRootPath,
    totalFiles: Object.keys(snapshotFiles).length,
    createdAt: new Date().toISOString(),
    files: snapshotFiles,
  };

  await mkdir(snapshotDirectory, { recursive: true });

  await writeFile(
    snapshotFile,
    JSON.stringify(currentSnapshot, null, 2),
    "utf-8",
  );

  return {
    previousSnapshot,
    currentSnapshot,
  };
}

export { createRepositorySnapshot };
