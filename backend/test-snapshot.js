
import { analyzeRepository } from "./src/modules/analyzer/analyzer.service.js";
import { createRepositorySnapshot } from "./src/modules/repository-snapshot/services/snapshot.service.js";

const repositoryPath = "../backend/sample-project";

async function testSnapshot() {
  try {
    console.log("Starting repository analysis...");

    const analysisResult = await analyzeRepository(repositoryPath);

    console.log("Repository analyzed:", analysisResult.totalFiles);

    const firstResult = await createRepositorySnapshot(analysisResult);

    console.log("First snapshot created.");
    console.log("Previous snapshot:", firstResult.previousSnapshot ? "Found" : "Not found");
    console.log("Current snapshot files:", firstResult.currentSnapshot.totalFiles);

    const secondResult = await createRepositorySnapshot(analysisResult);

    console.log("\nSecond snapshot created.");
    console.log("Previous snapshot:", secondResult.previousSnapshot ? "Found" : "Not found");
    console.log("Current snapshot files:", secondResult.currentSnapshot.totalFiles);

  } catch (error) {
    console.error("Snapshot test failed:", error.message);
  }
}

testSnapshot();
