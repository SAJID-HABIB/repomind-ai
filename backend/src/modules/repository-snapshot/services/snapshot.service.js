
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
  const { rootPath, files } = analysisResult;

  if (!rootPath || !Array.isArray(files)) {
    throw new Error("Invalid repository analysis result.");
  }

  const absoluteRootPath = path.resolve(rootPath);

  const repositoryId = createHash("sha256")
    .update(absoluteRootPath)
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

  for (const file of files) {
    const absoluteFilePath = path.resolve(absoluteRootPath, file.file);

    const relativePath = path.relative(
      absoluteRootPath,
      absoluteFilePath,
    );

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      throw new Error(`File outside repository: ${file.file}`);
    }

    const content = await readFile(absoluteFilePath);

    const fileHash = createHash("sha256")
      .update(content)
      .digest("hex");

    const normalizedPath = relativePath.split(path.sep).join("/");

    snapshotFiles[normalizedPath] = {
      hash: fileHash,
      language: file.language,
    };
  }

  const currentSnapshot = {
    repositoryId,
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
