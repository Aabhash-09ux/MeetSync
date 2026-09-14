import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "socket.io";

import { attachClerk } from "./middleware/auth.js";
import meetingRoutes from "./routes/meetings.js";
import userRoutes from "./routes/users.js";
import adminRoutes from "./routes/admin.js";
import { registerSocketHandlers } from "./socket/index.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.use(cors({ origin: CLIENT_URL, credentials: true }));

// The Clerk webhook route needs the RAW request body for signature
// verification, so it must be registered before express.json().
app.use("/api/users/webhook", express.raw({ type: "application/json" }));
app.use(express.json());

app.use(attachClerk);

app.get("/api/health", (req, res) => res.json({ ok: true, service: "meetsync-backend" }));

app.use("/api/meetings", meetingRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

// Centralized error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

const io = new Server(server, {
  cors: { origin: CLIENT_URL, credentials: true },
});
registerSocketHandlers(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 MeetSync backend listening on http://localhost:${PORT}`);
});
