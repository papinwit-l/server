// src/index.js
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const cors = require("cors");
const socketHandler = require("./socket/socketHandler");
const { PORT } = require("./config/config");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Basic route
app.get("/", (req, res) => {
  res.json({
    message: "Cosmic Othello Server",
    version: "1.0.0",
    status: "Running",
  });
});

// Initialize socket handling
socketHandler(io);

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Cosmic Othello Server running on port ${PORT}`);
  console.log(
    `🌐 Client URL: ${process.env.CLIENT_URL || "http://localhost:3000"}`
  );
});
