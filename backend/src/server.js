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
      if (!["add", "change", "unlink"].includes(data.event)) return;
      if (data.event === "unlink") {
        io.emit("repository:file-analysis", {
          success: true,
          event: "unlink",
          repositoryName: data.repositoryName,
          filePath: data.filePath,
        });
        return;
      }
      // Current sample repository
      const relativePath = path.normalize(data.filePath || "");

      if (
        !data.repositoryName ||
        !relativePath ||
        path.isAbsolute(relativePath) ||
        relativePath.split(/[\\/]/).includes("..")
      ) {
        return;
      }

      let content;

      if (typeof data.content === "string") {
        content = data.content;
      } else {
        const repositoryRoot = path.resolve("sample-project");
        const absolutePath = path.resolve(repositoryRoot, relativePath);

        if (!absolutePath.startsWith(repositoryRoot + path.sep)) return;

        content = await fs.readFile(absolutePath, "utf-8");
      }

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
        repositoryName: data.repositoryName,
        filePath: relativePath,
        content,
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
