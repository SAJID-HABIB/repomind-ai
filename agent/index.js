import { io } from "socket.io-client";
import chokidar from "chokidar";
import path from "node:path";

// Repository path to monitor
const repositoryPath = path.resolve(
  process.argv[2] || "../backend/sample-project"
);

console.log("RepoMind AI Agent Started");
console.log("Watching repository:", repositoryPath);

// Connect Agent to Backend
const socket = io("http://localhost:6002");

socket.on("connect", () => {
  console.log("Connected to RepoMind AI backend:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("Backend connection error:", error.message);
});

// Start watching repository files
const watcher = chokidar.watch(repositoryPath, {
  ignored: /(^|[/\\])(\.git|node_modules)([/\\]|$)/,
  persistent: true,
  ignoreInitial: true,
});

// Detect new files
watcher.on("add", (filePath) => {
  console.log("File Added:", filePath);

  socket.emit("repository:file-event", {
    event: "add",
    filePath: filePath,
  });
});

// Detect modified files
watcher.on("change", (filePath) => {
  console.log("File Changed:", filePath);

  socket.emit("repository:file-event", {
    event: "change",
    filePath: filePath,
  });
});

// Detect deleted files
watcher.on("unlink", (filePath) => {
  console.log("File Deleted:", filePath);

  socket.emit("repository:file-event", {
    event: "unlink",
    filePath: filePath,
  });
});