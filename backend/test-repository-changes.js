
import { analyzeRepository } from "./src/modules/analyzer/analyzer.service.js";

import { createRepositorySnapshot } from "./src/modules/repository-snapshot/services/snapshot.service.js";

import { detectRepositoryChanges } from "./src/modules/change-detection/services/change-detection.service.js";

const repositoryPath = "../backend/sample-project";

async function testRepositoryChanges() {
  try {
    console.log("Scanning repository...");

    const analysisResult = await analyzeRepository(repositoryPath);

    console.log("Files scanned:", analysisResult.totalFiles);

    const { previousSnapshot, currentSnapshot } =
      await createRepositorySnapshot(analysisResult);

    if (!previousSnapshot) {
      console.log("First snapshot created. No previous data to compare.");
      return;
    }

    const result = detectRepositoryChanges(
      previousSnapshot,
      currentSnapshot,
    );

    console.log("\nRepository Changes:");
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error("Error:", error.message);
  }
}

testRepositoryChanges();

