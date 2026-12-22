import API_URL from "../../../config/api";
async function analyzeSelectedFiles(filesWithContent, repositoryName) {
  console.log("Final Request URL:", `${API_URL}/api/analyzer`);
  const response = await fetch(`${API_URL}/api/analyzer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      selectedFiles: filesWithContent,
      repositoryName,
    }),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Project analysis failed.");
  }
  return result;
}
async function analyzeGitHubRepository(repositoryUrl) {
  const response = await fetch(`${API_URL}/api/analyzer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      repositoryUrl,
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "GitHub repository analysis failed.");
  }

  return result;
}

export default analyzeSelectedFiles;
export { analyzeGitHubRepository };
