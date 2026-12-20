
import { analyzeRepository } from "./src/modules/analyzer/analyzer.service.js";
import { createRepositorySnapshot } from "./src/modules/repository-snapshot/services/snapshot.service.js";
import { detectRepositoryChanges } from "./src/modules/change-detection/services/change-detection.service.js";
import { mkdir, writeFile, unlink, rm } from "node:fs/promises";
import path from "node:path";

const repositoryPath = path.resolve("change-detection-demo");

async function testRealChanges() {
  try {
    await rm(repositoryPath, { recursive: true, force: true });

await mkdir(repositoryPath, { recursive: true });

    await writeFile(path.join(repositoryPath, "App.js"), 'const name = "Sajid";');
    await writeFile(path.join(repositoryPath, "Old.js"), 'console.log("Old file");');

    const firstAnalysis = await analyzeRepository(repositoryPath);
    const first = await createRepositorySnapshot(firstAnalysis);

    console.log("First snapshot:", first.currentSnapshot.totalFiles);

    await writeFile(path.join(repositoryPath, "App.js"), 'const name = "Habib";');
    await writeFile(path.join(repositoryPath, "New.js"), 'console.log("New file");');
    await unlink(path.join(repositoryPath, "Old.js"));

    const secondAnalysis = await analyzeRepository(repositoryPath);
    const second = await createRepositorySnapshot(secondAnalysis);

    const result = detectRepositoryChanges(
      first.currentSnapshot,
      second.currentSnapshot,
    );

    console.log("\nReal repository changes:");
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error("Test failed:", error);
  }
}

testRealChanges();
