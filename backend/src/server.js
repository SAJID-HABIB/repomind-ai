import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./app.js";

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
  socket.on("repository:file-event", (data) => {
    console.log("Repository File Event:", data);
  });

  socket.on("disconnect", () => {
    console.log("Agent disconnected:", socket.id);
  });
});

app.listen(PORT, () => {
  console.log(`RepoMind AI server running at http://localhost:${PORT}`);
});
