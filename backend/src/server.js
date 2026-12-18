import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./app.js";
import fs from "node:fs/promises";
import path from "node:path";
import { analyzeSelectedFiles } from "./modules/analyzer/analyzer.service.js";

const PORT = process.env.PORT || 6002;
const httpServer = createServer(app);

// Create Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Listen for client connections
io.on("connection", (socket) => {
  console.log("Agent connected:", socket.id);

  // Receive repository file events
  socket.on("repository:file-event", async (data) => {
  try {
    console.log("Repository File Event:", data);

    // Only analyze added or modified files
    if (!["add", "change"].includes(data.event)) {
      return;
    }

    // Current sample repository
    const repositoryRoot = path.resolve("sample-project");

    const absolutePath = path.resolve(data.filePath);
    const relativePath = path.relative(repositoryRoot, absolutePath);

    // Prevent paths outside the repository
    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      console.log("File is outside the repository.");
      return;
    }

    // Read updated file content
    const content = await fs.readFile(absolutePath, "utf-8");

    // Reuse existing analyzer
    const result = await analyzeSelectedFiles([
      {
        path: relativePath,
        content,
      },
    ]);

    console.log("Real-time File Analysis:", result);

    io.emit("repository:file-analysis", {
      success: true,
      event: data.event,
      repositoryName: path.basename(repositoryRoot),
  filePath: relativePath,
      data: result,
    });
  } catch (error) {
    console.error("Real-time Analysis Error:", error.message);

    io.emit("repository:file-analysis", {
      success: false,
      message: error.message,
    });
  }
});
  socket.on("disconnect", () => {
    console.log("Agent disconnected:", socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`RepoMind AI server running at http://localhost:${PORT}`);
});
